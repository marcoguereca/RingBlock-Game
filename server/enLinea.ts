// Lo mínimo de Cloudflare que usan la fila y las salas (no hace falta instalar sus tipos).

export interface Socket {
  readonly readyState: number;
  send(text: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}

export interface RoomContext {
  acceptWebSocket(ws: Socket): void;
  getWebSockets(): Socket[];
  setWebSocketAutoResponse(pair: unknown): void;
  blockConcurrencyWhile<T>(work: () => Promise<T>): Promise<T>;
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
    deleteAll(): Promise<void>;
    setAlarm(at: number): Promise<void>;
    deleteAlarm(): Promise<void>;
  };
}

export interface Rooms {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request | string, init?: RequestInit): Promise<Response> };
}

declare const WebSocketPair: new () => Record<0 | 1, Socket>;
declare const WebSocketRequestResponsePair: new (request: string, response: string) => unknown;

/** Abre los dos extremos: el del juego va en la respuesta. */
export function openPair(): { client: Socket; server: Socket } {
  const pair = new WebSocketPair();
  return { client: pair[0], server: pair[1] };
}

export const upgraded = (client: Socket): Response => new Response(null, { status: 101, webSocket: client } as ResponseInit);

export const isUpgrade = (request: Request): boolean => request.headers.get('upgrade')?.toLowerCase() === 'websocket';

/** Mientras se espera, el juego manda «ping» y Cloudflare contesta solo, sin despertar la sala. */
export const answerPings = (ctx: RoomContext): void => ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));

/** El otro lado pudo irse sin avisar. */
export function trySend(ws: Socket, message: unknown): void {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // Ya no estaba.
  }
}

export function tryClose(ws: Socket): void {
  try {
    ws.close(1000, 'fin');
  } catch {
    // Ya estaba cerrada.
  }
}
