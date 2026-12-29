// La fila de «Buscar rival»: nunca hay más de una persona. Al llegar la segunda se abre una sala y las
// dos reciben su código.
import { CODE_LETTERS } from '../src/net/protocol';
import { answerPings, openPair, tryClose, trySend, upgraded, type RoomContext, type Rooms, type Socket } from './enLinea';
import type { RoomKind } from './salaCore';

export function randomCode(): string {
  // 31 letras: se descarta lo que pasa de un múltiplo exacto para que todas salgan igual de seguido.
  let code = '';
  while (code.length < 10) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && code.length < 10) code += CODE_LETTERS[b % 31];
  return code;
}

export async function openRoom(rooms: Rooms, kind: RoomKind): Promise<string> {
  const code = randomCode();
  const res = await rooms.get(rooms.idFromName(code)).fetch('https://sala/', { method: 'POST', body: JSON.stringify({ kind }) });
  if (res.status !== 201) throw new Error(`sala: ${res.status}`);
  return code;
}

export class Espera {
  constructor(
    private readonly ctx: RoomContext,
    private readonly env: { SALA: Rooms },
  ) {
    answerPings(ctx);
  }

  async fetch(): Promise<Response> {
    const { client, server } = openPair();
    const [first] = this.ctx.getWebSockets().filter((ws) => ws.readyState === 1 && !ws.deserializeAttachment());
    this.ctx.acceptWebSocket(server);
    if (first) {
      // Se apartan antes de esperar a la sala: quien llegue mientras tanto empieza otra pareja.
      for (const ws of [first, server]) ws.serializeAttachment(true);
      try {
        const codigo = await openRoom(this.env.SALA, 'busqueda');
        for (const ws of [first, server]) trySend(ws, { t: 'sala', codigo });
      } finally {
        for (const ws of [first, server]) tryClose(ws);
      }
    }
    return upgraded(client);
  }

  /** Aquí no se dice nada: quien manda algo se va. */
  webSocketMessage(ws: Socket): void {
    tryClose(ws);
  }

  webSocketClose(ws: Socket): void {
    tryClose(ws);
  }

  webSocketError(ws: Socket): void {
    tryClose(ws);
  }
}
