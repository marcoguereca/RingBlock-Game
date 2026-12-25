// Vuelve a comprobar el pase de Cloudflare Access (un JWT firmado) antes de enseñar nada. Access ya
// frena en la puerta; esto cubre que alguien apague Access o lo configure mal.

export interface AccessConfig {
  /** https://<equipo>.cloudflareaccess.com */
  teamDomain: string;
  /** Etiqueta de la aplicación de Access. */
  aud: string;
}

export type Keys = () => Promise<(JsonWebKey & { kid?: string })[]>;

const bytes = (part: string) => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = (part: string) => JSON.parse(new TextDecoder().decode(bytes(part)));

/** Quién es, o null ante cualquier duda. */
export async function verifyAccess(token: string | null, config: AccessConfig, keys: Keys, now: Date): Promise<{ email: string } | null> {
  try {
    const [head, body, signature] = (token ?? '').split('.');
    const header = json(head);
    if (header.alg !== 'RS256' || !header.kid) return null;
    const jwk = (await keys()).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const signed = new TextEncoder().encode(`${head}.${body}`);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(signature), signed))) return null;
    const claims = json(body);
    const seconds = now.getTime() / 1000;
    const audiences: unknown[] = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== config.teamDomain || !audiences.includes(config.aud)) return null;
    if (typeof claims.exp !== 'number' || claims.exp <= seconds) return null;
    if (typeof claims.nbf === 'number' && claims.nbf > seconds + 30) return null;
    return typeof claims.email === 'string' ? { email: claims.email } : null;
  } catch {
    return null;
  }
}
