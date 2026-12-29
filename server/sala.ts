// El Durable Object de una sala: conecta `RoomCore` con Cloudflare. No guarda nada de la pelea; de una
// invitación, el robot y el apodo de quien invita hasta que empiece o pasen 10 minutos.
import { answerPings, isUpgrade, openPair, tryClose, trySend, upgraded, type RoomContext, type Socket } from './enLinea';
import { ROOM, RoomCore, type RoomKind, type SavedHost } from './salaCore';

interface Saved {
  kind: RoomKind;
  openedAt: number;
  host?: SavedHost;
}
interface Tag {
  id: string;
  who?: SavedHost;
}

const tagOf = (ws: Socket) => ws.deserializeAttachment() as Tag | null;

export class Sala {
  private core: RoomCore | null = null;
  private saved: Saved | null = null;
  private readonly sockets = new Map<string, Socket>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly ctx: RoomContext) {
    answerPings(ctx);
    void ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Saved>('sala');
      if (!saved) return;
      this.open(saved);
      // Despertó con gente esperando adentro.
      for (const ws of ctx.getWebSockets()) {
        const tag = tagOf(ws);
        if (!tag) continue;
        this.sockets.set(tag.id, ws);
        if (tag.who) this.core!.restore(tag.id, tag.who, Date.now());
      }
    });
  }

  /** POST: abre la sala (solo lo llama el servidor). WebSocket: entra una persona. */
  async fetch(request: Request): Promise<Response> {
    if (!isUpgrade(request)) {
      if (this.core) return new Response(null, { status: 409 });
      const { kind } = (await request.json()) as { kind: RoomKind };
      const saved: Saved = { kind, openedAt: Date.now() };
      await this.ctx.storage.put('sala', saved);
      // Si algo la tira a medio camino, a esta hora despierta y se borra.
      await this.ctx.storage.setAlarm(saved.openedAt + ROOM.inviteMs);
      this.open(saved);
      await this.after();
      return new Response(null, { status: 201 });
    }
    const { client, server } = openPair();
    this.ctx.acceptWebSocket(server);
    if (!this.core) {
      trySend(server, { t: 'adios', motivo: 'caducada' });
      tryClose(server);
      return upgraded(client);
    }
    const id = crypto.randomUUID();
    server.serializeAttachment({ id } satisfies Tag);
    this.sockets.set(id, server);
    return upgraded(client);
  }

  async webSocketMessage(ws: Socket, text: unknown): Promise<void> {
    const tag = tagOf(ws);
    if (!tag || !this.core) return tryClose(ws);
    this.core.receive(tag.id, typeof text === 'string' ? text : '', Date.now());
    if (!tag.who) {
      const who = this.core.whois(tag.id);
      if (who) ws.serializeAttachment({ id: tag.id, who } satisfies Tag);
    }
    await this.after();
  }

  async webSocketClose(ws: Socket): Promise<void> {
    tryClose(ws);
    const tag = tagOf(ws);
    if (!tag) return;
    this.sockets.delete(tag.id);
    this.core?.leave(tag.id, Date.now());
    await this.after();
  }

  webSocketError(ws: Socket): Promise<void> {
    return this.webSocketClose(ws);
  }

  async alarm(): Promise<void> {
    this.core?.tick(Date.now());
    await this.after();
  }

  private open(saved: Saved): void {
    this.saved = saved;
    this.core = new RoomCore(
      {
        send: (conn, m) => {
          const ws = this.sockets.get(conn);
          if (ws) trySend(ws, m);
        },
        close: (conn) => {
          const ws = this.sockets.get(conn);
          this.sockets.delete(conn);
          if (ws) tryClose(ws);
        },
        seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
        pass: () => crypto.randomUUID(),
      },
      saved.kind,
      saved.openedAt,
      saved.host,
    );
  }

  /** Después de cada cosa: el reloj solo corre si hace falta y se guarda lo de quien invita. */
  private async after(): Promise<void> {
    const { core, saved } = this;
    if (!core || !saved) return;
    if (core.done) {
      this.stopClock();
      this.core = this.saved = null;
      this.sockets.clear();
      for (const ws of this.ctx.getWebSockets()) tryClose(ws);
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
      return;
    }
    if (core.running && !this.timer) {
      this.timer = setInterval(() => {
        core.tick(Date.now());
        if (core.done) void this.after();
      }, 16);
    } else if (!core.running) this.stopClock();
    const host = core.host ?? undefined;
    if (host?.pase === saved.host?.pase && (host || saved.kind === 'busqueda')) return;
    saved.host = host;
    await this.ctx.storage.put('sala', saved);
    // Con la pelea empezada ya no se borra a los 10 minutos, pero sí algún día si algo falla.
    await this.ctx.storage.setAlarm(host ? saved.openedAt + ROOM.inviteMs : Date.now() + 2 * ROOM.inviteMs);
  }

  private stopClock(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
