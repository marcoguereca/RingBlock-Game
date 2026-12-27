// Entrar con Google o con GitHub (versión 1.13). De ellos solo se usa el número de usuario, y de ese
// número solo se guarda una huella hecha con una clave: los números de GitHub son públicos y una huella
// sin clave se podría adivinar probando.
import type { Provider } from '../src/account/providers';
import type { GameEnv } from './juego';

export type { Provider };
const PROVIDERS: Provider[] = ['google', 'github'];

/** Por dónde se sale a internet. Las pruebas y el desarrollo ponen uno de mentira. */
export interface Net {
  fetch: typeof fetch;
  /** En desarrollo: a dónde mandar en lugar de la pantalla del proveedor. */
  authorize?: string;
}

const SITES = {
  google: { authorize: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token' },
  github: { authorize: 'https://github.com/login/oauth/authorize', token: 'https://github.com/login/oauth/access_token' },
};

function keys(env: GameEnv, provider: Provider): { id: string; secret: string; salt: string } | null {
  const id = provider === 'google' ? env.GOOGLE_ID : env.GITHUB_ID;
  const secret = provider === 'google' ? env.GOOGLE_SECRETO : env.GITHUB_SECRETO;
  return id && secret && env.CLAVE_HUELLAS ? { id, secret, salt: env.CLAVE_HUELLAS } : null;
}

/** Las formas de entrar que ya están configuradas. */
export const enabled = (env: GameEnv): Provider[] => PROVIDERS.filter((p) => keys(env, p));

const base64url = (data: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** La pantalla del proveedor. No se pide correo, nombre ni foto. */
export async function authorizeUrl(env: GameEnv, provider: Provider, redirect: string, state: string, verifier: string, net: Net): Promise<string> {
  const query = new URLSearchParams({
    client_id: keys(env, provider)!.id,
    redirect_uri: redirect,
    state,
    code_challenge: base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
    code_challenge_method: 'S256',
    ...(provider === 'google' ? { response_type: 'code', scope: 'openid', prompt: 'select_account' } : {}),
  });
  return `${net.authorize ?? SITES[provider].authorize}?${query}`;
}

/** Cambia el código por el número de usuario. null si el proveedor no lo da. */
export async function userId(env: GameEnv, provider: Provider, code: string, redirect: string, verifier: string, net: Net): Promise<string | null> {
  const k = keys(env, provider)!;
  const res = await net.fetch(SITES[provider].token, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: k.id, client_secret: k.secret, code, redirect_uri: redirect, code_verifier: verifier, grant_type: 'authorization_code' }).toString(),
  });
  if (!res.ok) return null;
  const token = (await res.json()) as { id_token?: string; access_token?: string };
  if (provider === 'google') {
    // Llega directo de Google por conexión cifrada, así que basta con leerlo y ver que sea para este juego.
    const part = token.id_token?.split('.')[1];
    if (!part) return null;
    const claims = JSON.parse(atob(part.replaceAll('-', '+').replaceAll('_', '/'))) as { sub?: string; aud?: string; iss?: string };
    const fromGoogle = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
    return fromGoogle && claims.aud === k.id && claims.sub ? claims.sub : null;
  }
  if (!token.access_token) return null;
  const user = await net.fetch('https://api.github.com/user', {
    headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token.access_token}`, 'user-agent': 'mini-rumble' },
  });
  if (!user.ok) return null;
  const { id } = (await user.json()) as { id?: number };
  return id ? String(id) : null;
}

export async function fingerprint(env: GameEnv, provider: Provider, id: string): Promise<string> {
  const salt = new TextEncoder().encode(env.CLAVE_HUELLAS);
  const key = await crypto.subtle.importKey('raw', salt, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${provider}:${id}`));
  return Array.from(new Uint8Array(signed), (b) => b.toString(16).padStart(2, '0')).join('');
}
