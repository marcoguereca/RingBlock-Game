import { beforeEach, describe, expect, it } from 'vitest';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { createCloud } from '../../src/account/cloud';
import { sanitizeSave, type SaveData } from '../../src/save/merge';
import { saveCombo } from '../../src/save/progress';

// El cliente de verdad contra el servidor de verdad (con la base en memoria).

const SITE = 'https://juego.test';
let env: GameEnv;
beforeEach(async () => {
  env = { DB: await memoryDb() };
});

/** Un aparato: su guardado, su galleta y lo que tiene el juego abierto. */
function device(keepPass = false) {
  const store = new Map<string, string>();
  const d = {
    game: sanitizeSave(null) as SaveData,
    cookie: '',
    online: true,
    free: true,
    uploads: 0,
    /** Algo que pasa en el juego mientras la petición va en camino. */
    during: null as null | (() => void),
    store,
    wipe() {
      store.clear();
      d.game = sanitizeSave(null);
    },
    cloud: null as unknown as ReturnType<typeof createCloud>,
    open() {
      d.cloud = createCloud({
        url: '/api/cuenta',
        keepPass,
        storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) },
        read: () => d.game,
        apply: (save) => void (d.game = save),
        canApply: () => d.free,
        fetcher: async (url, init) => {
          if (!d.online) throw new TypeError('sin conexión');
          const headers = new Headers(init?.headers);
          if (d.cookie) headers.set('cookie', d.cookie);
          if (init?.method !== 'GET') headers.set('origin', keepPass ? 'https://otra.test' : SITE);
          if (init?.method === 'PUT') d.uploads++;
          const res = await handle(new Request(SITE + String(url), { method: init?.method, headers, body: init?.body as string | undefined }), env, new Date());
          const set = res.headers.get('set-cookie');
          if (set && !keepPass) d.cookie = set.includes('Max-Age=0') ? '' : set.split(';')[0];
          d.during?.();
          d.during = null;
          return res;
        },
      });
      return d.cloud;
    },
    win(beaten: number) {
      d.game = sanitizeSave({ ...d.game, progress: { ...d.game.progress, beaten } });
    },
    combo(name: string) {
      d.game = sanitizeSave({ ...d.game, progress: saveCombo(d.game.progress, name, 'brick').progress });
    },
  };
  d.open();
  return d;
}

const combos = (d: ReturnType<typeof device>) => d.game.progress.saved.map((c) => c.name);

describe('copia de la partida', () => {
  it('crear sube lo que ya había y el código la trae en otro aparato', async () => {
    const a = device();
    a.win(3);
    a.combo('Mío');
    expect(await a.cloud.create()).toBe('ok');
    const code = a.cloud.state().code!;
    const b = device();
    expect(await b.cloud.enter(code.toLowerCase())).toBe('ok');
    expect(b.game.progress.beaten).toBe(3);
    expect(combos(b)).toEqual(['Mío']);
    expect(b.cloud.state()).toMatchObject({ signedIn: true, code });
  });

  it('sube al cambiar algo y no sube si no cambió nada', async () => {
    const a = device();
    await a.cloud.create();
    const before = a.uploads;
    await a.cloud.tick();
    expect(a.uploads).toBe(before);
    a.win(2);
    await a.cloud.tick();
    expect(a.uploads).toBe(before + 1);
    expect(a.cloud.state().savedAt).not.toBeNull();
  });

  it('a media pelea no se aplica lo que llega; después sí', async () => {
    const a = device();
    await a.cloud.create();
    const b = device();
    await b.cloud.enter(a.cloud.state().code!);
    b.win(5);
    await b.cloud.tick();
    a.free = false;
    a.combo('Nueva');
    await a.cloud.tick();
    expect(a.game.progress.beaten).toBe(0);
    a.free = true;
    await a.cloud.tick();
    expect(a.game.progress.beaten).toBe(5);
    expect(combos(a)).toEqual(['Nueva']);
  });

  it('lo que se gana mientras se sube no se pisa', async () => {
    const a = device();
    await a.cloud.create();
    a.win(1);
    a.during = () => a.win(2);
    await a.cloud.tick();
    expect(a.game.progress.beaten).toBe(2);
    await a.cloud.tick();
    const b = device();
    await b.cloud.enter(a.cloud.state().code!);
    expect(b.game.progress.beaten).toBe(2);
  });

  it('si Safari borra lo guardado, la galleta la recupera sin subir una vacía encima', async () => {
    const a = device();
    a.win(4);
    a.combo('Mío');
    await a.cloud.create();
    a.wipe();
    expect(await a.open().start()).toBe('ok');
    expect(a.game.progress.beaten).toBe(4);
    expect(combos(a)).toEqual(['Mío']);
  });

  it('en itch.io guarda el pase y al abrir trae lo nuevo', async () => {
    const a = device(true);
    await a.cloud.create();
    const b = device();
    await b.cloud.enter(a.cloud.state().code!);
    b.win(3);
    await b.cloud.tick();
    expect(a.cookie).toBe('');
    await a.open().start();
    expect(a.game.progress.beaten).toBe(3);
  });

  it('teléfono compartido: la segunda cuenta no recibe lo de la primera, ni se pierde', async () => {
    const friend = device();
    await friend.cloud.create();
    const friendCode = friend.cloud.state().code!;

    const phone = device();
    phone.win(6);
    await phone.cloud.create();
    const mine = phone.cloud.state().code!;
    await phone.cloud.leave();
    phone.win(7); // jugó sin sesión
    expect(await phone.cloud.enter(friendCode)).toBe('ok');
    expect(phone.game.progress.beaten).toBe(0);
    await phone.cloud.leave();
    await phone.cloud.enter(mine);
    expect(phone.game.progress.beaten).toBe(7);
  });

  it('crear otra cuenta guarda lo que se ve en pantalla', async () => {
    const a = device();
    a.win(6);
    await a.cloud.create();
    await a.cloud.leave();
    await a.cloud.create();
    expect(a.game.progress.beaten).toBe(6);
  });

  it('sin conexión avisa, no pierde nada y sube al volver', async () => {
    const a = device();
    a.online = false;
    expect(await a.cloud.create()).toBe('offline');
    expect(await a.cloud.enter('ROCA-AAAA-ROCA-AAAA')).toBe('offline');
    a.online = true;
    expect(await a.cloud.enter('ROCA-AAAA-ROCA-AAAA')).toBe('unknown');
    await a.cloud.create();
    a.online = false;
    a.win(2);
    expect(await a.cloud.tick()).toBe('offline');
    expect(a.cloud.state().pending).toBe(true);
    a.online = true;
    await a.cloud.tick();
    expect(a.cloud.state().pending).toBe(false);
  });

  it('salir deja la partida y ya no sube; borrar quita la cuenta', async () => {
    const a = device();
    a.win(2);
    await a.cloud.create();
    const code = a.cloud.state().code!;
    expect(await a.cloud.leave()).toBe('ok');
    expect(a.cloud.state().signedIn).toBe(false);
    expect(a.game.progress.beaten).toBe(2);
    const before = a.uploads;
    a.win(3);
    await a.cloud.tick();
    expect(a.uploads).toBe(before);
    await a.cloud.enter(code);
    expect(await a.cloud.remove()).toBe('ok');
    expect(a.game.progress.beaten).toBe(3);
    expect(await device().cloud.enter(code)).toBe('unknown');
  });

  it('cambia el código y el apodo', async () => {
    const a = device();
    await a.cloud.create();
    const { code, nickname } = a.cloud.state();
    await a.cloud.newCode();
    await a.cloud.newNickname();
    expect(a.cloud.state().code).not.toBe(code);
    expect(a.cloud.state().nickname).toHaveLength(nickname!.length);
  });
});
