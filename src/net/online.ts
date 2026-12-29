import type { BoutEvent } from '../rules/bout';
import { TICK_RATE } from '../data/timing';
import { encodeIntent, RULES_VERSION } from '../rules/replay';
import type { Intent, MatchState } from '../rules/types';
import { OnlineFight } from './fight';
import {
  AWAY_MS, isCode, MAX_AHEAD, ONLINE_VERSION,
  type ByeReason, type ClientMessage, type EndReason, type Player, type ServerMessage, type Side, type Start,
} from './protocol';

// La conexión del juego: la fila, la sala, volver si se corta y el adelanto que mueve tu robot sin
// esperar al servidor.

const TICK_MS = 1000 / TICK_RATE;
/** Sin oír nada tanto tiempo en una pelea, la conexión está muerta aunque no avise. */
const SILENT_MS = 4000;
const RETRY_MS = 1000;
/** Fallos seguidos antes de decir que no hay conexión. */
const MAX_FAILS = 3;
const PING_MS = 25_000;
const PONG_MS = 3000;

export type OnlineState =
  /** Formado, o en la sala esperando a la pareja que mandó la fila. */
  | { s: 'buscando' }
  /** En una sala de invitación: quien invita o su amigo. */
  | { s: 'invitando'; codigo: string }
  | { s: 'encontrado'; inicio: Start }
  | { s: 'peleando' }
  /** La pelea está detenida: a `lado` le quedan esos ms para volver. */
  | { s: 'pausa'; lado: Side; quedanMs: number }
  | { s: 'fin'; ganador: Side | -1; motivo: EndReason; pide: Side | null }
  | { s: 'sin-conexion' }
  | { s: 'adios'; motivo: ByeReason };

export interface OnlineOptions {
  /** La página principal del juego, terminada en «/». */
  url: string;
  player: Player;
  onState(state: OnlineState): void;
  /** Lo que pasó en la pelea confirmada: de aquí salen sonidos y efectos. */
  onEvents(events: BoutEvent[]): void;
  socket?: (url: string) => WebSocket;
  fetcher?: typeof fetch;
}

export class Online {
  state: OnlineState = { s: 'buscando' };
  fight: OnlineFight | null = null;
  /** Ida y vuelta en ms, para el diagnóstico. */
  rtt = 0;
  private ws: WebSocket | null = null;
  private code = '';
  private pase: string | undefined;
  private want: 'fila' | 'invitacion' | null = null;
  private closed = false;
  private fails = 0;
  private heard = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private pong: ReturnType<typeof setTimeout> | undefined;
  private readonly beat: ReturnType<typeof setInterval>;
  private pinged = 0;
  /** Lo que me queda para volver en esta pelea, y desde cuándo falto (0 = aquí estoy). */
  private awayMs = AWAY_MS;
  private goneAt = 0;
  /** Mis órdenes por paso y el paso que dibujo: avanza con mi reloj, no con los mensajes. */
  private readonly own = new Map<number, Intent>();
  private target = 0;
  private drift = 0;
  private sent = '';
  /** Están llegando pasos. */
  private flowing = false;
  private asked = false;
  private steppedAt = 0;
  private startsAt = 0;
  private cache: { steps: number; target: number; fight: OnlineFight; view: MatchState } | null = null;

  constructor(private readonly o: OnlineOptions) {
    this.beat = setInterval(() => this.heartbeat(), 1000);
  }

  /** Se forma en la fila. También sirve para reintentar o buscar otro rival. */
  search(): void {
    this.reset();
    this.want = 'fila';
    this.go({ s: 'buscando' });
    this.connect();
  }

  /** Abre una sala para un amigo. null si no se pudo. */
  async invite(): Promise<string | null> {
    this.reset();
    this.want = 'invitacion';
    let code: unknown;
    try {
      const res = await (this.o.fetcher ?? fetch.bind(globalThis))(new URL('api/sala', this.o.url), { method: 'POST' });
      code = res.ok ? ((await res.json()) as { codigo?: unknown }).codigo : null;
    } catch {
      code = null;
    }
    if (this.closed) return null;
    if (!isCode(code)) {
      this.go({ s: 'sin-conexion' });
      return null;
    }
    this.enterRoom(code);
    return code;
  }

  /** Entra a la sala de una invitación o, con su pase, regresa a la pelea que dejó. */
  join(code: string, pase?: string): void {
    this.reset();
    this.want = 'invitacion';
    this.pase = pase;
    this.enterRoom(code);
  }

  /** «Reintentar» después de quedarse sin conexión. */
  again(): void {
    if (this.want === 'invitacion' && this.code) {
      this.fails = 0;
      this.go({ s: 'invitando', codigo: this.code });
      this.connect();
    } else if (this.want === 'invitacion') void this.invite();
    else this.search();
  }

  /** Una vez por paso, con lo que aprieta la persona. Solo se mandan los cambios. */
  sample(intent: Intent): void {
    if (!this.flowing || !this.fight) return;
    // El reloj se corrige de a un paso: se salta uno o repite uno.
    let advance = 1;
    if (this.drift > 1) {
      advance = 2;
      this.drift--;
    } else if (this.drift < -1) {
      advance = 0;
      this.drift++;
    }
    while (advance-- > 0) this.own.set(++this.target, intent);
    const letter = encodeIntent(intent);
    if (letter === this.sent) return;
    this.sent = letter;
    this.say({ t: 'orden', o: letter, n: this.target });
  }

  /** Hay una conexión abierta. */
  get online(): boolean {
    return this.ws?.readyState === 1;
  }

  /** La pelea como hay que dibujarla ahora. */
  view(): MatchState | null {
    const { fight, target } = this;
    if (!fight) return null;
    if (!this.flowing) return fight.bout.match;
    const c = this.cache;
    if (c?.fight === fight && c.steps === fight.steps && c.target === target) return c.view;
    const view = fight.predict(this.own, Math.min(target, fight.steps + MAX_AHEAD));
    this.cache = { fight, steps: fight.steps, target, view };
    return view;
  }

  /** Qué parte del paso va dibujada: lo adelantado sigue mi reloj; lo confirmado, los mensajes. */
  alpha(mine: number): number {
    if (!this.fight || !this.flowing) return 0;
    return this.view() === this.fight.bout.match ? Math.min(1, (performance.now() - this.steppedAt) / TICK_MS) : mine;
  }

  /** Con qué volver a esta pelea si se recarga la página; null si no hay o ya terminó. */
  get ticket(): { codigo: string; pase: string } | null {
    const going = this.fight && this.state.s !== 'fin' && this.state.s !== 'adios';
    return going && this.pase ? { codigo: this.code, pase: this.pase } : null;
  }

  /** Lo que falta para que empiece la pelea, en ms. */
  startsIn(): number {
    return this.state.s === 'encontrado' ? Math.max(0, this.startsAt - performance.now()) : 0;
  }

  surrender(): void {
    this.say({ t: 'rendirse' });
  }

  rematch(): void {
    this.say({ t: 'revancha' });
  }

  /** Se volvió al juego desde otra aplicación: la conexión pudo morir sin avisar. */
  wake(): void {
    if (this.closed || !this.want || this.state.s === 'fin' || this.state.s === 'adios') return;
    if (this.state.s === 'sin-conexion') this.again();
    else if (!this.ws) this.connect();
    else if (!this.fight) this.ping();
  }

  close(): void {
    this.reset();
    this.closed = true;
    clearInterval(this.beat);
  }

  // --- Conexión ---

  private go(state: OnlineState): void {
    this.state = state;
    this.o.onState(state);
  }

  private reset(): void {
    this.hangUp();
    this.code = '';
    this.pase = undefined;
    this.fight = null;
    this.fails = 0;
    this.goneAt = 0;
    this.want = null;
    this.stopFlow();
  }

  private stopFlow(): void {
    this.flowing = false;
    this.own.clear();
    this.target = this.drift = 0;
    this.sent = '';
  }

  /** Suelta la conexión sin que su cierre cuente como un corte. */
  private hangUp(): void {
    clearTimeout(this.retry);
    clearTimeout(this.pong);
    const ws = this.ws;
    this.ws = null;
    if (!ws) return;
    ws.onopen = ws.onmessage = ws.onclose = null;
    ws.close();
  }

  private enterRoom(code: string): void {
    this.code = code;
    if (this.want === 'invitacion') this.go({ s: 'invitando', codigo: code });
    this.connect();
  }

  private connect(): void {
    this.hangUp();
    const url = new URL(this.code ? `api/sala/${this.code}` : 'api/espera', this.o.url).href.replace(/^http/, 'ws');
    const ws = (this.ws = (this.o.socket ?? ((u: string) => new WebSocket(u)))(url));
    this.heard = this.pinged = performance.now();
    ws.onopen = () => {
      if (!this.code) return;
      this.say({ t: 'entrar', version: ONLINE_VERSION, reglas: RULES_VERSION, ...this.o.player, ...(this.pase ? { pase: this.pase } : {}) });
    };
    ws.onmessage = (e) => {
      this.heard = performance.now();
      this.fails = 0;
      if (e.data === 'pong') clearTimeout(this.pong);
      else this.receive(JSON.parse(String(e.data)) as ServerMessage);
    };
    ws.onclose = () => this.dropped();
  }

  private later(work: () => void): void {
    clearTimeout(this.retry);
    this.retry = setTimeout(work, RETRY_MS);
  }

  /** Se cortó sin que nadie se despidiera. */
  private dropped(): void {
    this.hangUp();
    if (this.fight && this.state.s === 'fin') return this.go({ s: 'adios', motivo: 'rival' });
    if (this.fight) return this.away(this.fight.side);
    if (++this.fails >= MAX_FAILS) return this.go({ s: 'sin-conexion' });
    // En la búsqueda se vuelve a la fila; una invitación tiene su sala esperando.
    if (this.want === 'fila') this.code = '';
    this.later(() => this.connect());
  }

  /** A media pelea: se intenta volver hasta que se acabe mi tiempo. */
  private away(side: Side): void {
    const now = performance.now();
    if (!this.goneAt) {
      this.goneAt = now;
      this.stopFlow();
      this.go({ s: 'pausa', lado: side, quedanMs: this.awayMs });
    }
    if (now - this.goneAt >= this.awayMs) return this.go({ s: 'fin', ganador: (1 - side) as Side, motivo: 'desconexion', pide: null });
    this.later(() => {
      this.connect();
      // Sin red, un intento puede quedarse colgado: no se espera a que falle.
      this.retry = setTimeout(() => this.dropped(), RETRY_MS * 3);
    });
  }

  private heartbeat(): void {
    const now = performance.now();
    if (!this.ws) return;
    if (this.fight) {
      // Si no he vuelto, un intento colgado no alarga mi tiempo.
      if (this.goneAt ? now - this.goneAt >= this.awayMs : now - this.heard > SILENT_MS) return this.dropped();
      this.say({ t: 'aqui', id: now });
    } else if (now - this.pinged >= PING_MS) this.ping();
  }

  private ping(): void {
    this.pinged = performance.now();
    clearTimeout(this.pong);
    this.pong = setTimeout(() => this.dropped(), PONG_MS);
    if (this.ws?.readyState === 1) this.ws.send('ping');
  }

  private say(m: ClientMessage): void {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m));
  }

  // --- Mensajes ---

  private receive(m: ServerMessage): void {
    switch (m.t) {
      case 'sala':
        this.enterRoom(m.codigo);
        break;
      case 'esperando':
        this.pase = m.pase;
        break;
      case 'inicio':
        this.begin(m);
        break;
      case 'paso':
        this.advance(m.n, m.o);
        break;
      case 'huella':
        if (this.fight && !this.asked && !this.fight.matches(m.n, m.h)) this.askAgain();
        break;
      case 'aqui': {
        const took = performance.now() - m.id;
        this.rtt = this.rtt ? this.rtt * 0.8 + took * 0.2 : took;
        break;
      }
      case 'pausa':
        this.stopFlow();
        this.go({ s: 'pausa', lado: m.lado, quedanMs: m.quedanMs });
        break;
      case 'sigue':
        break; // se nota al llegar el siguiente paso
      case 'fin':
        this.stopFlow();
        this.go({ s: 'fin', ganador: m.ganador, motivo: m.motivo, pide: null });
        break;
      case 'revancha':
        if (this.state.s === 'fin') this.go({ ...this.state, pide: m.lado });
        break;
      case 'adios':
        this.goodbye(m.motivo);
        break;
    }
  }

  private begin(start: Start): void {
    clearTimeout(this.retry);
    this.pase = start.pase;
    const known = !!this.fight;
    this.fight = new OnlineFight(start);
    this.asked = false;
    if (this.goneAt) this.awayMs = Math.max(0, this.awayMs - (performance.now() - this.goneAt));
    this.goneAt = 0;
    this.stopFlow();
    // La misma pelea otra vez: se corrigió o volví. Si la página se recargó, para este juego es nueva.
    if (known && start.ordenes[0]) return;
    this.awayMs = AWAY_MS;
    this.startsAt = performance.now() + start.enMs;
    if (this.state.s !== 'encontrado') this.go({ s: 'encontrado', inicio: start });
  }

  private advance(n: number, letters: string): void {
    const { fight } = this;
    if (!fight || this.asked) return;
    const events = fight.apply(n, letters);
    if (events === 'falta') return this.askAgain();
    this.own.delete(n);
    this.steppedAt = performance.now();
    // Qué tan lejos va mi reloj de donde debería: lo confirmado más la ida y vuelta.
    const goal = fight.steps + Math.min(MAX_AHEAD, this.rtt / TICK_MS + 2);
    this.drift = this.drift * 0.9 + (goal - this.target) * 0.1;
    if (!this.flowing || Math.abs(goal - this.target) > MAX_AHEAD) {
      this.target = Math.round(goal);
      this.drift = 0;
      this.flowing = true;
    }
    if (this.state.s === 'encontrado' || this.state.s === 'pausa') this.go({ s: 'peleando' });
    if (events.length) this.o.onEvents(events);
  }

  /** Se perdió un paso o la pelea salió distinta: se pide completa. */
  private askAgain(): void {
    this.asked = true;
    this.say({ t: 'repetir' });
  }

  private goodbye(motivo: ByeReason): void {
    this.hangUp();
    const waiting = !this.fight && this.want === 'fila';
    if (waiting && (motivo === 'rival' || motivo === 'caducada')) {
      // La pareja no llegó: de vuelta a la fila sin que se note.
      this.code = '';
      this.pase = undefined;
      return this.later(() => this.connect());
    }
    this.go({ s: 'adios', motivo });
  }
}
