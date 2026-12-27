import { beforeEach, describe, expect, it } from 'vitest';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { TEST_KEYS, testNet } from '../../server/proveedorDePrueba';
import { inAppBrowser } from '../../src/account/providers';
import { createCloud } from '../../src/account/cloud';
import { sanitizeSave, type SaveData } from '../../src/save/merge';
import { stockBuild } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { challengeFor } from '../../src/rules/challenge';
import { encodeInputs, RULES_VERSION } from '../../src/rules/replay';
import { loadReplay, saveReplay } from '../../src/save/replay';
import { winning } from './replayBot';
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
    /** La hora del aparato y del servidor (0 = la de verdad). */
    clock: 0,
    /** Veces que se mandó una jugada a los récords, y una respuesta forzada del servidor. */
    posts: 0,
    status: 0,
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
        now: () => d.clock || Date.now(),
        fetcher: async (url, init) => {
          if (!d.online) throw new TypeError('sin conexión');
          const headers = new Headers(init?.headers);
          if (d.cookie) headers.set('cookie', d.cookie);
          if (init?.method !== 'GET') headers.set('origin', keepPass ? 'https://otra.test' : SITE);
          if (init?.method === 'PUT') d.uploads++;
          if (init?.method === 'POST' && String(url) === '/api/records') {
            d.posts++;
            if (d.status) return new Response(null, { status: d.status });
          }
          const res = await handle(new Request(SITE + String(url), { method: init?.method, headers, body: init?.body as string | undefined }), env, new Date(d.clock || Date.now()));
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
    /** Toca el botón, va al proveedor y vuelve: el navegador se queda con la galleta. */
    async social(provider: 'google' | 'github', user: string) {
      const go = (path: string, cookie: string) => handle(new Request(SITE + path, { headers: { cookie } }), env, new Date(), testNet);
      const out = await go(d.cloud.providerUrl(provider), d.cookie);
      const step = out.headers.getSetCookie()[0].split(';')[0];
      const state = new URL(out.headers.get('location')!).searchParams.get('state');
      const back = await go(`/api/cuenta/${provider}/vuelta?code=${user}&state=${state}`, `${step}; ${d.cookie}`);
      const session = back.headers.getSetCookie().find((c) => c.startsWith('mr_sesion='));
      if (session) d.cookie = session.split(';')[0];
      return back.headers.get('location');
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

describe('entrar con Google o GitHub', () => {
  beforeEach(() => void Object.assign(env, TEST_KEYS));

  it('la cuenta nueva se queda con lo que ya había y aún no tiene código', async () => {
    const a = device();
    a.win(5);
    await a.cloud.start();
    expect(a.cloud.state().providers).toEqual(['google', 'github']);
    expect(await a.social('google', '101')).toBe('/?cuenta=ok');
    await a.open().start();
    expect(a.game.progress.beaten).toBe(5);
    expect(a.cloud.state()).toMatchObject({ signedIn: true, hasCode: false, linked: ['google'], code: null });
    const b = device();
    await b.social('google', '101');
    await b.cloud.start();
    expect(b.game.progress.beaten).toBe(5);
    await a.cloud.newCode();
    expect(a.cloud.state().hasCode).toBe(true);
  });

  it('en un teléfono con otra partida, la cuenta nueva no la deja en blanco ni se pierde la anterior', async () => {
    const a = device();
    a.win(6);
    await a.cloud.create();
    const mine = a.cloud.state().code!;
    await a.cloud.leave();
    await a.social('github', '7');
    await a.open().start();
    expect(a.game.progress.beaten).toBe(6);
    await a.cloud.leave();
    await a.cloud.enter(mine);
    expect(a.game.progress.beaten).toBe(6);
  });

  it('en itch.io no se ofrecen: se manda a la página principal', async () => {
    const a = device(true);
    await a.cloud.start();
    expect(a.cloud.state()).toMatchObject({ providers: [], elsewhere: true, signedIn: false });
    env = { DB: env.DB };
    await a.cloud.start();
    expect(a.cloud.state().elsewhere).toBe(false);
  });

  it('unir pide la misma dirección con la marca', () => {
    expect(device().cloud.providerUrl('github', true)).toBe('/api/cuenta/github?unir=1');
  });

  it('reconoce los navegadores de dentro de una aplicación', () => {
    expect(inAppBrowser('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0')).toBe(true);
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14) musical_ly_32 BytedanceWebview')).toBe(true);
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14) [FB_IAB/FB4A;FBAV/450.0]')).toBe(true);
    expect(inAppBrowser('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe(false);
  });
});

describe('récords: la jugada se guarda y se manda sola', () => {
  const NOW = Date.parse('2027-01-06T10:00:00Z');
  const TODAY = '2027-01-06';
  const won = winning(challengeFor(TODAY));
  const jugada = { dia: TODAY, ticks: won.ticks, reglas: RULES_VERSION, robot: stockBuild(ROBOT_ORDER[won.robot]), pintura: 'original' as const, jugadas: encodeInputs(won.steps) };
  function ready() {
    const d = device();
    d.clock = NOW;
    d.open();
    return d;
  }

  it('sin cuenta se queda en el aparato y entra al crear la cuenta', async () => {
    const d = ready();
    d.cloud.keepRecord(jugada);
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([0, 'pending']);
    await d.cloud.create();
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([1, 'sent']);
    const table = await d.cloud.records(TODAY);
    expect(table !== 'offline' && table.yo?.ticks).toBe(won.ticks);
  });

  it('si el servidor no responde se reintenta, pero no antes de un minuto', async () => {
    const d = ready();
    await d.cloud.create();
    d.cloud.keepRecord(jugada);
    d.status = 503;
    await d.cloud.tick();
    d.status = 0;
    d.clock += 10_000;
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([1, 'pending']);
    d.clock += 60_000;
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([2, 'sent']);
  });

  it('sin conexión la tabla lo dice y la jugada espera', async () => {
    const d = ready();
    await d.cloud.create();
    d.cloud.keepRecord(jugada);
    d.online = false;
    await d.cloud.tick();
    expect(await d.cloud.records(TODAY)).toBe('offline');
    expect(d.cloud.recordStatus(TODAY)).toBe('pending');
  });

  it('una rechazada no se reintenta, y una nueva la reemplaza aunque sea más lenta', async () => {
    const d = ready();
    await d.cloud.create();
    d.cloud.keepRecord({ ...jugada, ticks: 1, jugadas: 'a100' });
    await d.cloud.tick();
    d.clock += 120_000;
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([1, 'none']);
    d.cloud.keepRecord(jugada);
    await d.cloud.tick();
    expect([d.posts, d.cloud.recordStatus(TODAY)]).toEqual([2, 'sent']);
  });

  it('con reglas viejas avisa que hay que actualizar', async () => {
    const d = ready();
    await d.cloud.create();
    d.status = 409;
    d.cloud.keepRecord(jugada);
    await d.cloud.tick();
    expect(d.cloud.recordStatus(TODAY)).toBe('old');
  });

  it('el aviso es solo de la jugada de ese día y de las reglas de este juego', async () => {
    const d = ready();
    await d.cloud.create();
    d.status = 409;
    d.cloud.keepRecord(jugada);
    await d.cloud.tick();
    expect(d.cloud.recordStatus('2027-01-07')).toBe('none');
    // Ya actualizado: la jugada que se guardó con las reglas de antes no vuelve a avisar.
    const storage = { getItem: (k: string) => d.store.get(k) ?? null, setItem: (k: string, v: string) => void d.store.set(k, v) };
    saveReplay(storage, { ...loadReplay(storage)!, reglas: RULES_VERSION - 1 });
    expect(d.cloud.recordStatus(TODAY)).toBe('none');
  });

  it('la jugada de una cuenta no se manda con otra', async () => {
    const d = ready();
    await d.cloud.create();
    d.status = 503;
    d.cloud.keepRecord(jugada);
    await d.cloud.tick();
    d.status = 0;
    await d.cloud.leave();
    await d.cloud.create();
    d.clock += 120_000;
    await d.cloud.tick();
    expect(d.posts).toBe(1);
    const table = await d.cloud.records(TODAY);
    expect(table !== 'offline' && table.filas).toEqual([]);
  });

  it('del día solo queda la mejor', () => {
    const d = ready();
    for (const ticks of [200, 150, 180]) d.cloud.keepRecord({ ...jugada, ticks });
    const storage = { getItem: (k: string) => d.store.get(k) ?? null };
    expect(loadReplay(storage)?.ticks).toBe(150);
    d.cloud.keepRecord({ ...jugada, dia: '2027-01-07', ticks: 300 });
    expect(loadReplay(storage)).toMatchObject({ dia: '2027-01-07', ticks: 300 });
  });
});
