import { beforeEach, describe, expect, it } from 'vitest';
import { handle, type GameEnv } from '../../server/juego';
import { memoryDb } from '../../server/memoryDb';
import { TEST_KEYS, testNet } from '../../server/proveedorDePrueba';

const SITE = 'https://juego.test';
let env: GameEnv;
beforeEach(async () => {
  env = { DB: await memoryDb(), ...TEST_KEYS };
});

async function call(path: string, o: { cookie?: string; method?: string; origin?: string } = {}) {
  const headers: Record<string, string> = {};
  if (o.cookie) headers.cookie = o.cookie;
  if (o.origin) headers.origin = o.origin;
  const res = await handle(new Request(SITE + path, { method: o.method ?? 'GET', headers }), env, new Date('2026-12-26T10:00:00Z'), testNet);
  const text = await res.text();
  const cookies = res.headers.getSetCookie();
  return {
    status: res.status,
    data: text.startsWith('{') ? JSON.parse(text) : null,
    to: res.headers.get('location') ?? '',
    cookies,
    cookie: (name: string) => cookies.find((c) => c.startsWith(`${name}=`))?.split(';')[0] ?? '',
  };
}

/** Sale al proveedor y vuelve, como lo haría el navegador. */
async function sign(provider: 'google' | 'github', user: string, o: { session?: string; link?: boolean } = {}) {
  const start = await call(`/api/cuenta/${provider}${o.link ? '?unir=1' : ''}`, { cookie: o.session });
  const out = new URL(start.to);
  const cookie = [start.cookie('mr_paso'), o.session].filter(Boolean).join('; ');
  const back = await call(`/api/cuenta/${provider}/vuelta?code=${user}&state=${out.searchParams.get('state')}`, { cookie });
  return { out, start, back, session: back.cookie('mr_sesion') };
}
const account = (session: string) => call('/api/cuenta', { cookie: session });

describe('entrar con Google y GitHub', () => {
  it('manda a cada uno pidiendo lo mínimo, con estado y PKCE', async () => {
    const google = await sign('google', 'g1');
    expect(google.out.origin + google.out.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(google.out.searchParams.get('scope')).toBe('openid');
    expect(google.out.searchParams.get('client_id')).toBe('id-google');
    expect(google.out.searchParams.get('redirect_uri')).toBe(`${SITE}/api/cuenta/google/vuelta`);
    expect(google.out.searchParams.get('code_challenge_method')).toBe('S256');
    expect(google.start.cookies[0]).toContain('HttpOnly');
    const github = await sign('github', '12');
    expect(github.out.origin + github.out.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(github.out.searchParams.get('scope')).toBe(null);
  });

  it('crea la cuenta la primera vez y después entra a la misma', async () => {
    const first = await sign('google', 'g1');
    expect(first.back.status).toBe(302);
    expect(first.back.to).toBe('/?cuenta=ok');
    const mine = (await account(first.session)).data;
    expect(mine.cuenta.unidas).toEqual(['google']);
    expect(mine.cuenta.conCodigo).toBe(false);
    expect(mine.partida).toBe(null);
    const again = await sign('google', 'g1');
    expect((await account(again.session)).data.cuenta.id).toBe(mine.cuenta.id);
    const other = await sign('google', 'g2');
    expect((await account(other.session)).data.cuenta.id).not.toBe(mine.cuenta.id);
  });

  it('del número de usuario no queda ni rastro legible', async () => {
    await sign('github', '583231');
    const row = await env.DB!.prepare('SELECT * FROM identidades').first<Record<string, string>>();
    expect(JSON.stringify(row)).not.toContain('583231');
    expect(row!.huella).toMatch(/^[0-9a-f]{64}$/);
  });

  it('con un estado que no es el suyo no entra', async () => {
    const start = await call('/api/cuenta/google');
    const forged = await call('/api/cuenta/google/vuelta?code=g1&state=otro', { cookie: start.cookie('mr_paso') });
    expect(forged.to).toBe('/?cuenta=error');
    const bare = await call(`/api/cuenta/google/vuelta?code=g1&state=${new URL(start.to).searchParams.get('state')}`);
    expect(bare.to).toBe('/?cuenta=error');
    expect(forged.cookie('mr_sesion')).toBe('');
  });

  it('cancelar vuelve al juego con un aviso', async () => {
    const start = await call('/api/cuenta/github');
    const back = await call(`/api/cuenta/github/vuelta?error=access_denied&state=x`, { cookie: start.cookie('mr_paso') });
    expect(back.to).toBe('/?cuenta=cancelada');
  });

  it('unir agrega la forma de entrar a la misma cuenta', async () => {
    const first = await sign('google', 'g1');
    const linked = await sign('github', '12', { session: first.session, link: true });
    expect(linked.back.to).toBe('/?cuenta=unida');
    const id = (await account(first.session)).data.cuenta.id;
    const byGithub = await sign('github', '12');
    const found = (await account(byGithub.session)).data.cuenta;
    expect(found.id).toBe(id);
    expect(found.unidas.sort()).toEqual(['github', 'google']);
  });

  it('unir uno que ya guarda otra cuenta avisa y no mueve nada', async () => {
    const theirs = await sign('github', '12');
    const mine = await sign('google', 'g1');
    const res = await sign('github', '12', { session: mine.session, link: true });
    expect(res.back.to).toBe('/?cuenta=ocupada');
    expect((await account(mine.session)).data.cuenta.unidas).toEqual(['google']);
    expect((await account(theirs.session)).data.cuenta.unidas).toEqual(['github']);
  });

  it('borrar la cuenta también olvida las formas de entrar', async () => {
    const first = await sign('google', 'g1');
    const id = (await account(first.session)).data.cuenta.id;
    expect((await call('/api/cuenta', { method: 'DELETE', cookie: first.session, origin: SITE })).status).toBe(204);
    const next = await sign('google', 'g1');
    expect((await account(next.session)).data.cuenta.id).not.toBe(id);
  });

  it('solo se ofrece lo que está configurado', async () => {
    expect((await call('/api/cuenta')).data.formas).toEqual(['google', 'github']);
    delete env.GITHUB_SECRETO;
    expect((await call('/api/cuenta')).data.formas).toEqual(['google']);
    expect((await call('/api/cuenta/github')).to).toBe('/?cuenta=error');
    delete env.CLAVE_HUELLAS;
    expect((await call('/api/cuenta')).data.formas).toEqual([]);
  });
});
