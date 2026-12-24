import { beforeAll, describe, expect, it } from 'vitest';
import { verifyAccess } from '../../server/access';
import { handle, type MailboxEnv } from '../../server/buzon';
import { memoryDb } from '../../server/memoryDb';
import { saveMessage, type Db } from '../../server/mensajes';

const NOW = new Date('2026-12-24T12:00:00Z');
const TEAM = 'https://equipo.cloudflareaccess.com';
const AUD = 'abc123';
const EMAIL = 'dueno@example.com';

const b64 = (data: ArrayBuffer | string) => Buffer.from(data as ArrayBuffer).toString('base64url');
const rsa = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
let mine: CryptoKeyPair;
let other: CryptoKeyPair;
let jwks: (JsonWebKey & { kid: string })[];
const keys = async () => jwks;

async function pass(claims: object = {}, { signer = mine, header = {} } = {}): Promise<string> {
  const seconds = NOW.getTime() / 1000;
  const head = b64(JSON.stringify({ alg: 'RS256', kid: 'k1', ...header }));
  const body = b64(JSON.stringify({ iss: TEAM, aud: [AUD], email: EMAIL, nbf: seconds - 60, exp: seconds + 600, ...claims }));
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer.privateKey, Buffer.from(`${head}.${body}`));
  return `${head}.${body}.${b64(signature)}`;
}

let db: Db;
beforeAll(async () => {
  mine = (await crypto.subtle.generateKey(rsa, true, ['sign', 'verify'])) as CryptoKeyPair;
  other = (await crypto.subtle.generateKey(rsa, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwks = [{ ...(await crypto.subtle.exportKey('jwk', mine.publicKey)), kid: 'k1' }];
  db = await memoryDb();
  await saveMessage(db, { kind: 'queja', text: '<script>alert(1)</script>\n"muy" difícil & raro', lang: 'es', version: '1.11.0', touch: true }, NOW);
});

const env = (): MailboxEnv => ({ DB: db, TEAM_DOMAIN: TEAM, POLICY_AUD: AUD, CORREO: EMAIL });
const visit = async (token: string | null, e: MailboxEnv = env(), method = 'GET') =>
  handle(new Request('https://buzon.test/', { method, headers: token ? { 'cf-access-jwt-assertion': token } : {} }), e, NOW, keys);

describe('el pase de Cloudflare Access', () => {
  it('acepta el pase bueno', async () => {
    expect(await verifyAccess(await pass(), { teamDomain: TEAM, aud: AUD }, keys, NOW)).toEqual({ email: EMAIL });
  });

  it('rechaza todo lo demás', async () => {
    const good = await pass();
    const [head, , signature] = good.split('.');
    const bad: [string, string | null][] = [
      ['sin pase', null],
      ['basura', 'hola'],
      ['firmado con otra llave', await pass({}, { signer: other })],
      ['contenido cambiado', `${head}.${b64(JSON.stringify({ iss: TEAM, aud: [AUD], email: 'otro@example.com', exp: 9e9 }))}.${signature}`],
      ['vencido', await pass({ exp: NOW.getTime() / 1000 - 1 })],
      ['sin vencimiento', await pass({ exp: undefined })],
      ['todavía no vale', await pass({ nbf: NOW.getTime() / 1000 + 600 })],
      ['de otra aplicación', await pass({ aud: ['otra'] })],
      ['de otro equipo', await pass({ iss: 'https://otro.cloudflareaccess.com' })],
      ['sin firma', `${b64(JSON.stringify({ alg: 'none', kid: 'k1' }))}.${good.split('.')[1]}.`],
      ['llave desconocida', await pass({}, { header: { kid: 'k9' } })],
    ];
    for (const [name, token] of bad) expect(await verifyAccess(token, { teamDomain: TEAM, aud: AUD }, keys, NOW), name).toBeNull();
  });
});

describe('la página para leer', () => {
  it('con el pase del dueño muestra los mensajes como texto', async () => {
    const res = await visit(await pass());
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&quot;muy&quot; difícil &amp; raro');
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/<(form|button|input|a)[\s>]/);
  });

  it('no se guarda en ningún lado ni sale en buscadores', async () => {
    const res = await visit(await pass());
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(res.headers.get('content-type')).toContain('charset=utf-8');
  });

  it('sin pase válido, de otra persona o sin configurar, no enseña nada', async () => {
    const token = await pass();
    const denied = [
      await visit(null),
      await visit(await pass({ email: 'otro@example.com' })),
      await visit(token, { DB: db }),
      await visit(token, { ...env(), CORREO: undefined }),
      await visit(token, { ...env(), POLICY_AUD: undefined }),
      await handle(new Request('https://buzon.test/', { headers: { 'cf-access-jwt-assertion': token } }), env(), NOW, () => Promise.reject(new Error('sin llaves'))),
    ];
    for (const res of denied) {
      expect(res.status).toBe(403);
      expect(await res.text()).not.toContain('difícil');
    }
  });

  it('solo se puede mirar', async () => {
    for (const method of ['POST', 'DELETE', 'PUT']) expect((await visit(await pass(), env(), method)).status).toBe(405);
  });

  it('sin mensajes lo dice, y si la base falla también', async () => {
    const empty = await visit(await pass(), { ...env(), DB: await memoryDb() });
    expect(await empty.text()).toContain('Todavía no hay mensajes');
    expect((await visit(await pass(), { ...env(), DB: undefined })).status).toBe(503);
  });
});
