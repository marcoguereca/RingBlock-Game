// Una sala en línea: dos personas y una pelea. Sin nada de Cloudflare: los mensajes salen por `io` y
// la hora llega de fuera, para probarla sin red. `sala.ts` la conecta.
import { ENVIRONMENTS, type EnvironmentId } from '../src/data/environments';
import { TICK_RATE } from '../src/data/timing';
import { boutHash, createOnlineBout } from '../src/net/fight';
import {
  AWAY_MS, MAX_AHEAD, MAX_ONLINE_STEPS, ONLINE_VERSION, parseClient,
  type ByeReason, type EndReason, type Player, type ServerMessage, type Side,
} from '../src/net/protocol';
import { stepBout, type BoutState } from '../src/rules/bout';
import { decodeIntent, encodeInputs, encodeIntent, RULES_VERSION } from '../src/rules/replay';
import { NO_INTENT, type Intent } from '../src/rules/types';

export type RoomKind = 'busqueda' | 'invitacion';
export interface RoomIO {
  send(conn: string, m: ServerMessage): void;
  close(conn: string): void;
  seed(): number;
  pass(): string;
}
export interface SavedHost {
  player: Player;
  pase: string;
}

export const ROOM = {
  /** Lo que se espera a la otra persona que mandó la fila. */
  pairMs: 5000,
  inviteMs: 10 * 60_000,
  /** «¡Rival encontrado!» antes de la cuenta de la pelea. */
  introMs: 2500,
  /** Respiro al volver alguien. */
  resumeMs: 1000,
  /** Un celular bloqueado deja la conexión abierta sin nadie: si calla tanto, se fue. */
  silentMs: 4000,
  /** Con el resultado a la vista. */
  overMs: 30_000,
  rematchMs: 15_000,
  /** Al terminar, un corte breve no cuenta como irse. */
  graceMs: 3000,
  maxPerSecond: 60,
};

const PLACES = Object.keys(ENVIRONMENTS) as EnvironmentId[];
const SIDES: Side[] = [0, 1];

interface Seat extends SavedHost {
  conn: string | null;
  heard: number;
  goneAt: number;
  awayMs: number;
  queue: { n: number; intent: Intent }[];
  current: Intent;
  /** Todo lo que se le tomó en cuenta, para quien vuelve. */
  sent: Intent[];
  again: boolean;
}

export class RoomCore {
  private phase: 'waiting' | 'fighting' | 'paused' | 'over' | 'closed' = 'waiting';
  private seats: [Seat | null, Seat | null] = [null, null];
  private readonly rates = new Map<string, { since: number; n: number }>();
  private bout: BoutState | null = null;
  private seed = 0;
  private place: EnvironmentId = 'mar';
  private steps = 0;
  /** Hora a la que habría salido el paso 0. */
  private base = 0;
  private closeAt = 0;
  private end: Extract<ServerMessage, { t: 'fin' }> | null = null;

  constructor(
    private readonly io: RoomIO,
    private readonly kind: RoomKind,
    private readonly openedAt: number,
    host?: SavedHost,
  ) {
    if (host) this.seats[0] = this.seat(host, null, openedAt);
  }

  get running(): boolean {
    return this.phase !== 'closed' && (this.phase !== 'waiting' || this.kind === 'busqueda');
  }

  get done(): boolean {
    return this.phase === 'closed';
  }

  /** Quien invita, para esperarlo aunque salga del juego. null si no hay nada que guardar. */
  get host(): SavedHost | null {
    const s = this.seats[0];
    return this.kind === 'invitacion' && this.phase === 'waiting' && s ? { player: s.player, pase: s.pase } : null;
  }

  /** Quién es una conexión, para reconocerla si la sala se durmió esperando. */
  whois(conn: string): SavedHost | null {
    const s = this.seats.find((x) => x?.conn === conn);
    return s ? { player: s.player, pase: s.pase } : null;
  }

  /** La sala despertó: esta conexión ya había entrado. */
  restore(conn: string, who: SavedHost, now: number): void {
    const host = this.seats[0];
    if (host?.pase === who.pase) host.conn = conn;
    else this.seats[1] = this.seat(who, conn, now);
  }

  receive(conn: string, text: string, now: number): void {
    if (this.done) return;
    const rate = this.rates.get(conn);
    if (!rate || now - rate.since >= 1000) this.rates.set(conn, { since: now, n: 1 });
    else if (++rate.n > ROOM.maxPerSecond) return this.expel(conn, 'mensaje', now);
    const m = parseClient(text);
    if (!m) return this.expel(conn, 'mensaje', now);

    const side = this.sideOf(conn);
    if (m.t === 'entrar') {
      if (side === null) this.enter(conn, m, now);
      return;
    }
    if (side === null) return;
    const seat = this.seats[side]!;
    seat.heard = now;
    switch (m.t) {
      case 'aqui':
        this.io.send(conn, m);
        break;
      case 'orden':
        if (this.phase !== 'fighting') break;
        // Cada orden espera a su paso; `n` viene del juego, así que se limita.
        seat.queue.push({ n: Math.min(m.n, this.steps + MAX_AHEAD), intent: decodeIntent(m.o)! });
        if (seat.queue.length > 30) seat.queue.shift();
        break;
      case 'repetir':
        if (this.bout) this.sendStart(side, 0);
        break;
      case 'rendirse':
        if (this.phase === 'fighting' || this.phase === 'paused') this.finish((1 - side) as Side, 'rendirse', now);
        break;
      case 'revancha':
        this.askRematch(side, now);
        break;
    }
  }

  leave(conn: string, now: number): void {
    this.rates.delete(conn);
    const side = this.sideOf(conn);
    if (side === null || this.done) return;
    const seat = this.seats[side]!;
    seat.conn = null;
    seat.goneAt = now;
    const other = this.seats[1 - side];
    if (this.phase === 'waiting') {
      // El lugar de quien invita se guarda; el del amigo se libera.
      if (this.kind === 'busqueda' || side === 1) this.seats[side] = null;
      return;
    }
    if (!other?.conn) return this.shut();
    if (this.phase === 'fighting' || this.phase === 'paused') {
      this.phase = 'paused';
      this.seats.forEach((s) => this.clearOrders(s!));
      this.io.send(other.conn, { t: 'pausa', lado: side, quedanMs: seat.awayMs });
    }
  }

  tick(now: number): void {
    switch (this.phase) {
      case 'waiting':
        if (this.kind === 'busqueda' && now - this.openedAt >= ROOM.pairMs) this.shut('rival');
        else if (this.kind === 'invitacion' && now - this.openedAt >= ROOM.inviteMs) this.shut('caducada');
        break;
      case 'fighting':
        this.fight(now);
        break;
      case 'paused': {
        const side = SIDES.find((i) => !this.seats[i]!.conn)!;
        const seat = this.seats[side]!;
        this.checkSilence(now);
        if (!this.done && now - seat.goneAt >= seat.awayMs) this.finish((1 - side) as Side, 'desconexion', now);
        break;
      }
      case 'over':
        this.checkSilence(now);
        if (this.done) break;
        if (now >= this.closeAt || this.seats.some((s) => !s!.conn && now - s!.goneAt >= ROOM.graceMs)) this.shut('rival');
        break;
    }
  }

  private sideOf(conn: string): Side | null {
    return SIDES.find((i) => this.seats[i]?.conn === conn) ?? null;
  }

  private seat(who: SavedHost, conn: string | null, now: number): Seat {
    return { ...who, conn, heard: now, goneAt: now, awayMs: AWAY_MS, queue: [], current: NO_INTENT, sent: [], again: false };
  }

  private clearOrders(s: Seat): void {
    s.queue = [];
    s.current = NO_INTENT;
  }

  private enter(conn: string, m: { version: number; reglas: number; pase?: string } & Player, now: number): void {
    if (m.version !== ONLINE_VERSION || m.reglas !== RULES_VERSION) return this.expel(conn, 'version', now);
    const back = m.pase ? SIDES.find((i) => this.seats[i]?.pase === m.pase) : undefined;
    if (back !== undefined) return this.comeBack(back, conn, now);
    const free = this.phase === 'waiting' ? SIDES.find((i) => !this.seats[i]) : undefined;
    if (free === undefined) return this.expel(conn, 'llena', now);
    const player: Player = { robot: m.robot, pintura: m.pintura, apodo: m.apodo };
    const seat = (this.seats[free] = this.seat({ player, pase: this.io.pass() }, conn, now));
    this.io.send(conn, { t: 'esperando', pase: seat.pase });
    this.startIfReady(now);
  }

  private comeBack(side: Side, conn: string, now: number): void {
    const seat = this.seats[side]!;
    const old = seat.conn;
    seat.conn = conn;
    seat.heard = now;
    if (old) this.io.close(old);
    if (this.phase === 'waiting') {
      this.io.send(conn, { t: 'esperando', pase: seat.pase });
      return this.startIfReady(now);
    }
    this.clearOrders(seat);
    const away = this.phase === 'paused' && !old;
    if (away) seat.awayMs = Math.max(0, seat.awayMs - (now - seat.goneAt));
    this.sendStart(side, away ? ROOM.resumeMs : 0);
    if (this.end) this.io.send(conn, this.end);
    if (!away) return;
    this.phase = 'fighting';
    this.base = now + ROOM.resumeMs - this.msOf(this.steps);
    this.all({ t: 'sigue' });
  }

  private startIfReady(now: number): void {
    if (!this.seats.every((s) => s?.conn)) return;
    this.seed = this.io.seed();
    this.place = PLACES[this.seed % PLACES.length];
    this.steps = 0;
    this.end = null;
    for (const s of this.seats) Object.assign(s!, { queue: [], current: NO_INTENT, sent: [], again: false, awayMs: AWAY_MS, heard: now });
    this.bout = createOnlineBout({ semilla: this.seed, lugar: this.place, jugadores: this.players() });
    this.phase = 'fighting';
    this.base = now + ROOM.introMs;
    for (const side of SIDES) this.sendStart(side, ROOM.introMs);
  }

  private players(): [Player, Player] {
    return [this.seats[0]!.player, this.seats[1]!.player];
  }

  private sendStart(side: Side, enMs: number): void {
    const seat = this.seats[side]!;
    if (!seat.conn) return;
    const ordenes = this.seats.map((s) => encodeInputs(s!.sent)) as [string, string];
    this.io.send(seat.conn, { t: 'inicio', lado: side, pase: seat.pase, semilla: this.seed, lugar: this.place, jugadores: this.players(), ordenes, enMs });
  }

  private msOf(steps: number): number {
    return (steps * 1000) / TICK_RATE;
  }

  private fight(now: number): void {
    this.checkSilence(now);
    if (this.phase !== 'fighting') return;
    let due = Math.floor(((now - this.base) * TICK_RATE) / 1000) - this.steps;
    if (due > MAX_AHEAD) {
      // Demasiado atraso: se perdona y se sigue desde aquí.
      this.base += this.msOf(due - MAX_AHEAD);
      due = MAX_AHEAD;
    }
    while (due-- > 0 && this.phase === 'fighting') this.stepOnce(now);
  }

  private stepOnce(now: number): void {
    const bout = this.bout!;
    this.steps++;
    const both = this.seats.map((s) => {
      if (s!.queue.length && s!.queue[0].n <= this.steps) s!.current = s!.queue.shift()!.intent;
      s!.sent.push(s!.current);
      return s!.current;
    });
    stepBout(bout, both);
    this.all({ t: 'paso', n: this.steps, o: both.map(encodeIntent).join('') });
    if (this.steps % TICK_RATE === 0) this.all({ t: 'huella', n: this.steps, h: boutHash(bout) });
    if (bout.phase === 'matchOver') this.finish(bout.matchWinner as Side, 'pelea', now);
    else if (this.steps >= MAX_ONLINE_STEPS) this.finish(-1, 'tiempo', now);
  }

  private checkSilence(now: number): void {
    for (const s of this.seats) {
      if (!s?.conn || now - s.heard < ROOM.silentMs) continue;
      const { conn } = s;
      this.leave(conn, now);
      this.io.close(conn);
    }
  }

  private finish(winner: Side | -1, motivo: EndReason, now: number): void {
    this.phase = 'over';
    this.closeAt = now + ROOM.overMs;
    this.end = { t: 'fin', ganador: winner, motivo };
    this.all(this.end);
  }

  private askRematch(side: Side, now: number): void {
    if (this.phase !== 'over' || this.seats[side]!.again) return;
    this.seats[side]!.again = true;
    if (this.seats.every((s) => s!.again && s!.conn)) return this.startIfReady(now);
    this.closeAt = now + ROOM.rematchMs;
    this.all({ t: 'revancha', lado: side });
  }

  private all(m: ServerMessage): void {
    for (const s of this.seats) if (s?.conn) this.io.send(s.conn, m);
  }

  private expel(conn: string, motivo: ByeReason, now: number): void {
    this.io.send(conn, { t: 'adios', motivo });
    this.leave(conn, now);
    this.io.close(conn);
  }

  private shut(motivo?: ByeReason): void {
    this.phase = 'closed';
    const conns = this.seats.flatMap((s) => (s?.conn ? [s.conn] : []));
    for (const c of conns) {
      if (motivo) this.io.send(c, { t: 'adios', motivo });
      this.io.close(c);
    }
    this.seats = [null, null];
  }
}
