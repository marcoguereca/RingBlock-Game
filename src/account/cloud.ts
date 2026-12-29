// La cuenta en este aparato: crearla, entrar con el código y tener la copia al día. El aparato manda;
// el servidor junta lo que llega con lo que tenía (save/merge.ts) y aquí solo se aplica si sobra algo.
import type { Nickname } from '../i18n/nicknames';
import { mergeSaves, sanitizeSave, type SaveData } from '../save/merge';
import { RULES_VERSION } from '../rules/replay';
import { keepReplay, loadReplay, saveReplay, type KeptReplay, type RecordTable } from '../save/replay';
import type { Provider } from './providers';

export type CloudResult = 'ok' | 'offline' | 'wait' | 'unknown';

export interface CloudState {
  signedIn: boolean;
  nickname: Nickname | null;
  /** Solo se conoce en el aparato donde se creó o se escribió. */
  code: string | null;
  savedAt: number | null;
  /** Hay algo que todavía no está en la copia. */
  pending: boolean;
  /** La cuenta ya tiene un código, aunque este aparato no lo conozca. */
  hasCode: boolean;
  /** Las formas de entrar que se pueden usar aquí y las que la cuenta ya tiene. */
  providers: Provider[];
  linked: Provider[];
  /** Google y GitHub solo están en la página principal. */
  elsewhere: boolean;
}

export interface CloudOptions {
  /** La dirección de /api/cuenta. */
  url: string;
  /** El juego está en otra página (itch.io, pruebas): el pase se guarda aquí porque no hay galleta. */
  keepPass: boolean;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  /** La partida tal como la tiene el juego ahora. */
  read(): Omit<SaveData, 'changedAt'>;
  apply(save: SaveData): void;
  /** No se cambia la partida a media pelea. */
  canApply(): boolean;
  fetcher?: typeof fetch;
  now?: () => number;
}

interface Stored {
  /** De qué cuenta es la partida de este aparato (aunque se haya cerrado la sesión). */
  owner?: string;
  signedIn?: boolean;
  pass?: string;
  code?: string;
  nickname?: Nickname;
  revision?: number;
  savedAt?: number;
  /** La última partida que quedó en la copia. */
  synced?: string;
  /** Para saber cuándo cambiaron los gustos. */
  choices?: string;
  changedAt?: number;
  conCodigo?: boolean;
  formas?: Provider[];
  unidas?: Provider[];
}

export const ACCOUNT_KEY = 'ringblock.cuenta';
/** Partidas de otra cuenta que se quitaron de este aparato. */
export const ASIDE_KEY = 'ringblock.apartadas';
/** Lo que se espera para volver a mandar una jugada que no pudo entrar. */
const RETRY_MS = 60_000;

const choicesOf = (s: Omit<SaveData, 'changedAt'>) => JSON.stringify([s.progress.builds, s.progress.paints, s.progress.saved]);
const grouped = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
const resultOf = (status: number): CloudResult => (status === 429 ? 'wait' : status === 404 || status === 401 ? 'unknown' : 'offline');

export function createCloud(o: CloudOptions) {
  const now = o.now ?? Date.now;
  const fetcher = o.fetcher ?? ((url, init) => fetch(url, init));
  const load = <T>(key: string): T => {
    try {
      return (JSON.parse(o.storage.getItem(key) ?? '{}') ?? {}) as T;
    } catch {
      return {} as T;
    }
  };
  let s = load<Stored>(ACCOUNT_KEY);
  let busy = false;
  /** Llegó algo nuevo y no se pudo aplicar todavía. */
  let waiting = false;
  let retryAt = 0;
  const recordsUrl = o.url.replace(/cuenta$/, 'records');

  const keep = (key: string, value: unknown) => {
    try {
      o.storage.setItem(key, JSON.stringify(value));
    } catch {
      // Sin espacio: sigue en memoria mientras el juego esté abierto.
    }
  };
  const persist = () => keep(ACCOUNT_KEY, s);

  /** La partida de ahora, con la fecha del último cambio de gustos. */
  function current(): SaveData {
    const read = sanitizeSave(o.read());
    const choices = choicesOf(read);
    if (choices !== (s.choices ?? choicesOf(sanitizeSave(null)))) s.changedAt = now();
    s.choices = choices;
    return { ...read, changedAt: s.changedAt ?? 0 };
  }

  function put(save: SaveData): void {
    o.apply(save);
    s.choices = choicesOf(save);
    s.changedAt = save.changedAt;
  }

  async function ask(method: string, path = '', body?: unknown, leaving = false, base = o.url): Promise<{ status: number; data: any } | null> {
    try {
      const headers: Record<string, string> = {};
      if (s.pass) headers.authorization = `Bearer ${s.pass}`;
      if (body !== undefined) headers['content-type'] = 'application/json';
      const res = await fetcher(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        keepalive: leaving,
        signal: AbortSignal.timeout(10_000),
      });
      const text = await res.text();
      return { status: res.status, data: text ? JSON.parse(text) : null };
    } catch {
      return null;
    }
  }

  const signOut = () => {
    s.signedIn = false;
    delete s.pass;
    delete s.code;
    delete s.nickname;
    delete s.conCodigo;
    delete s.unidas;
  };

  async function sync(leaving = false): Promise<CloudResult> {
    if (!s.signedIn) return 'ok';
    const sent = current();
    const res = await ask('PUT', '/partida', { base: s.revision ?? 0, partida: sent }, leaving);
    if (!res) return 'offline';
    if (res.status === 401) signOut();
    if (res.status !== 200) {
      persist();
      return resultOf(res.status);
    }
    const merged = sanitizeSave(res.data.partida);
    const same = JSON.stringify(merged) === JSON.stringify(sent);
    // La copia tiene más que este aparato: se aplica si no hay pelea ni cambió nada mientras tanto.
    const apply = !same && o.canApply() && JSON.stringify(current()) === JSON.stringify(sent);
    waiting = !same && !apply;
    if (apply) put(merged);
    if (same || apply) {
      s.revision = res.data.revision;
      s.synced = JSON.stringify(same ? sent : merged);
      s.savedAt = res.data.guardada;
    }
    persist();
    return 'ok';
  }

  /** Manda a los récords la jugada que falte. Si el servidor no puede ahora, espera un minuto. */
  async function sendRecord(leaving: boolean): Promise<void> {
    const r = loadReplay(o.storage);
    if (!s.signedIn || r?.estado !== 'pendiente' || (r.dueno && r.dueno !== s.owner) || now() < retryAt) return;
    const { dia, reglas, robot, pintura, jugadas } = r;
    const res = await ask('POST', '', { dia, reglas, robot, pintura, jugadas }, leaving, recordsUrl);
    if (res?.status === 401) {
      signOut();
      persist();
      return;
    }
    const estado = res?.status === 200 ? 'enviada' : res?.status === 409 ? 'vieja' : [400, 413, 422].includes(res?.status ?? 0) ? 'rechazada' : null;
    if (!estado) {
      retryAt = now() + RETRY_MS;
      return;
    }
    // Mientras iba en camino pudo ganarse otra más rápida: esa sigue pendiente.
    if (loadReplay(o.storage)?.jugadas === jugadas) saveReplay(o.storage, { ...r, dueno: s.owner, estado });
  }

  /** El aparato pasa a ser de esa cuenta. La partida de otra cuenta no se mezcla: se aparta. */
  function takeOver(id: string, saved: unknown, revision: number): boolean {
    if (s.owner && s.owner !== id && !saved) {
      // Cuenta recién hecha: se queda con lo que se ve, y la de antes queda apartada por si vuelve.
      keep(ASIDE_KEY, { ...load<Record<string, unknown>>(ASIDE_KEY), [s.owner]: current() });
      s.revision = revision;
      delete s.synced;
    } else if (s.owner && s.owner !== id) {
      if (!o.canApply()) return false;
      const aside = load<Record<string, unknown>>(ASIDE_KEY);
      aside[s.owner] = current();
      const server = saved ? sanitizeSave(saved) : null;
      const own = aside[id] ? sanitizeSave(aside[id]) : null;
      delete aside[id];
      keep(ASIDE_KEY, aside);
      put(own ? mergeSaves(server, own, false) : (server ?? sanitizeSave(null)));
      s.revision = revision;
      delete s.synced;
    } else if (!s.owner) s.revision = 0;
    s.owner = id;
    return true;
  }

  function adopt(data: any): Promise<CloudResult> {
    if (!takeOver(data.cuenta.id, data.partida, data.revision)) return Promise.resolve('ok');
    s.signedIn = true;
    s.nickname = data.cuenta.apodo;
    s.conCodigo = data.cuenta.conCodigo;
    s.unidas = data.cuenta.unidas;
    if (data.pase && o.keepPass) s.pass = data.pase;
    persist();
    return sync();
  }

  /** Una cosa a la vez: dos subidas juntas se pisarían. */
  async function one(work: () => Promise<CloudResult>): Promise<CloudResult> {
    if (busy) return 'wait';
    busy = true;
    try {
      return await work();
    } finally {
      busy = false;
    }
  }

  return {
    state(): CloudState {
      return {
        signedIn: !!s.signedIn,
        nickname: s.nickname ?? null,
        code: s.code ?? null,
        savedAt: s.savedAt ?? null,
        pending: !!s.signedIn && JSON.stringify(current()) !== s.synced,
        hasCode: s.conCodigo !== false,
        providers: o.keepPass ? [] : (s.formas ?? []),
        linked: s.unidas ?? [],
        elsewhere: o.keepPass && !!s.formas?.length,
      };
    },

    /** La página a la que hay que ir para entrar con Google o GitHub (`link`: unirlo a esta cuenta). */
    providerUrl: (provider: Provider, link = false) => `${o.url}/${provider}${link ? '?unir=1' : ''}`,

    /** Al abrir o volver al juego: trae lo que haya en la copia. */
    start: () =>
      one(async () => {
        const res = await ask('GET');
        if (res?.status !== 200) return res ? resultOf(res.status) : 'offline';
        s.formas = res.data.formas;
        if (res.data.cuenta) return adopt(res.data);
        if (s.signedIn) signOut();
        persist();
        return 'ok';
      }),

    /** Cuenta nueva con lo que se ve en pantalla. */
    create: () =>
      one(async () => {
        const res = await ask('POST');
        if (res?.status !== 201) return res ? resultOf(res.status) : 'offline';
        const { cuenta, codigo, pase } = res.data;
        Object.assign(s, { owner: cuenta.id, signedIn: true, nickname: cuenta.apodo, code: codigo, revision: 0, conCodigo: true, unidas: [] });
        if (o.keepPass) s.pass = pase;
        delete s.synced;
        persist();
        await sync();
        return 'ok';
      }),

    enter: (code: string) =>
      one(async () => {
        const res = await ask('POST', '/entrar', { codigo: code });
        if (res?.status !== 200) return res ? resultOf(res.status) : 'offline';
        const result = await adopt(res.data);
        if (s.signedIn) s.code = grouped(code);
        persist();
        return result;
      }),

    /** Sube lo que haya cambiado. `leaving`: la página se está cerrando. */
    tick: (leaving = false) =>
      one(async () => {
        if (!s.signedIn) return 'ok';
        await sendRecord(leaving);
        if (!s.signedIn) return 'ok';
        if (waiting ? !o.canApply() : JSON.stringify(current()) === s.synced) return 'ok';
        return sync(leaving);
      }),

    /** Se ganó el reto: la jugada queda guardada y `tick` la manda cuando haya cuenta y conexión. */
    keepRecord(replay: Omit<KeptReplay, 'dueno' | 'estado'>): void {
      keepReplay(o.storage, { ...replay, dueno: s.signedIn ? s.owner : undefined, estado: 'pendiente' });
      retryAt = 0;
    },

    /** Cómo va la jugada de ese día. */
    recordStatus(dia: string): 'none' | 'pending' | 'sent' | 'old' {
      const r = loadReplay(o.storage);
      if (r?.dia !== dia) return 'none';
      // Con el juego ya actualizado, lo que se rechazó por viejo no cuenta.
      if (r.estado === 'vieja') return r.reglas === RULES_VERSION ? 'old' : 'none';
      return r.estado === 'pendiente' ? 'pending' : r.estado === 'enviada' ? 'sent' : 'none';
    },

    /** La tabla de ese día; se puede ver sin cuenta. */
    async records(dia: string): Promise<RecordTable | 'offline'> {
      const res = await ask('GET', `?dia=${dia}`, undefined, false, recordsUrl);
      return res?.status === 200 ? (res.data as RecordTable) : 'offline';
    },

    leave: () =>
      one(async () => {
        await sync();
        const res = await ask('POST', '/salir');
        if (res?.status !== 204 && res?.status !== 401) return res ? resultOf(res.status) : 'offline';
        signOut();
        persist();
        return 'ok';
      }),

    remove: () =>
      one(async () => {
        const res = await ask('DELETE');
        if (res?.status !== 204) return res ? resultOf(res.status) : 'offline';
        s = { choices: s.choices, changedAt: s.changedAt, formas: s.formas };
        persist();
        return 'ok';
      }),

    newCode: () =>
      one(async () => {
        const res = await ask('POST', '/codigo');
        if (res?.status !== 200) return res ? resultOf(res.status) : 'offline';
        s.code = res.data.codigo;
        s.conCodigo = true;
        persist();
        return 'ok';
      }),

    newNickname: () =>
      one(async () => {
        const res = await ask('POST', '/apodo');
        if (res?.status !== 200) return res ? resultOf(res.status) : 'offline';
        s.nickname = res.data.apodo;
        persist();
        return 'ok';
      }),
  };
}

export type Cloud = ReturnType<typeof createCloud>;
