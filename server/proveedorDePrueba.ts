// Un Google y un GitHub de mentira, para las pruebas y el servidor de desarrollo. No se publica: el
// Worker no lo importa. El «código» que devuelven es el número de usuario.
import type { Net } from './proveedores';

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const base64 = (body: unknown) => btoa(JSON.stringify(body)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

export const TEST_KEYS = {
  GOOGLE_ID: 'id-google',
  GOOGLE_SECRETO: 'secreto-google',
  GITHUB_ID: 'id-github',
  GITHUB_SECRETO: 'secreto-github',
  CLAVE_HUELLAS: 'clave-de-prueba',
};

export const testNet: Net = {
  fetch: (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const sent = new URLSearchParams(String(init?.body ?? ''));
    if (url.includes('oauth2.googleapis.com/token')) {
      return json({ id_token: `a.${base64({ iss: 'https://accounts.google.com', aud: TEST_KEYS.GOOGLE_ID, sub: sent.get('code') })}.b` });
    }
    if (url.includes('login/oauth/access_token')) return json({ access_token: sent.get('code') });
    const token = new Headers(init?.headers).get('authorization')?.slice(7);
    return json({ id: Number(token?.replace(/\D/g, '')) || 7 });
  }) as typeof fetch,
};
