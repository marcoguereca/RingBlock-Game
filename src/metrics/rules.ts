// Reglas de la medición: de dónde llega la persona, dónde juega y cuándo se permite medir.

/** Lista cerrada: así en las cifras no entra texto escrito por cualquiera en la dirección. */
export const SOURCES = ['tiktok', 'instagram', 'youtube', 'facebook', 'compartir', 'itch', 'buscador', 'directo', 'otro'] as const;
export type Source = (typeof SOURCES)[number];
export const PLACES = ['web', 'instalada', 'itch'] as const;
export type Place = (typeof PLACES)[number];
export interface Arrival { source: Source; /** 'tiktok-3', o null si no hay enlace válido. */ link: string | null }

/** Lo que se acepta en ?de=; el número distingue una publicación de otra. */
const LINK = /^(tiktok|instagram|youtube|facebook|compartir)(-\d{1,3})?$/;

const SITES: [Source, string[]][] = [
  ['tiktok', ['tiktok.com']],
  ['instagram', ['instagram.com']],
  ['youtube', ['youtube.com', 'youtu.be']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me']],
  ['itch', ['itch.io', 'itch.zone']],
  ['buscador', ['bing.com', 'duckduckgo.com']],
];

/** Google cambia de dominio según el país: google.com, google.com.mx, google.es… */
const GOOGLE = /(^|\.)google\.(com|[a-z]{2}|com?\.[a-z]{2})$/;

/** De aquí se vuelve al iniciar sesión: la persona ya estaba en el juego. */
const SIGN_IN = ['accounts.google.com', 'github.com'];

const within = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

const onItch = (host: string) => within(host, 'itch.zone') || within(host, 'itch.io');

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

export function arrivalOf(search: string, referrer: string, host: string): Arrival {
  const de = new URLSearchParams(search).get('de');
  if (de !== null) {
    const match = LINK.exec(de);
    return match ? { source: match[1] as Source, link: de } : { source: 'otro', link: null };
  }
  // Dentro de itch el juego va en un iframe: la página anterior no dice nada más.
  if (onItch(host)) return { source: 'itch', link: null };
  const from = hostOf(referrer);
  // `host` puede traer el puerto (al programar).
  if (!from || from === host.replace(/:\d+$/, '') || SIGN_IN.includes(from)) return { source: 'directo', link: null };
  const site = SITES.find(([, domains]) => domains.some((domain) => within(from, domain)));
  return { source: site?.[0] ?? (GOOGLE.test(from) ? 'buscador' : 'otro'), link: null };
}

export function placeOf(host: string, standalone: boolean): Place {
  if (onItch(host)) return 'itch';
  return standalone ? 'instalada' : 'web';
}

export interface Situation { key: string; secret: string; storage: boolean; timeZone: string; optedOut: boolean }

/** Europa que no lleva el prefijo Europe/: islas, enclaves y territorios donde rige la misma ley. */
const ALSO_EUROPE = new Set([
  'Atlantic/Canary', 'Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Reykjavik', 'Atlantic/Faroe', 'Atlantic/Faeroe',
  'Arctic/Longyearbyen', 'Africa/Ceuta', 'Asia/Nicosia', 'Asia/Famagusta',
  'America/Martinique', 'America/Guadeloupe', 'America/Cayenne', 'America/Marigot',
  'Indian/Reunion', 'Indian/Mayotte',
]);

/** Sin una zona con lugar (vacía, UTC, Etc/…) no se sabe dónde está la persona: no se mide. */
const allowedZone = (zone: string) =>
  zone.includes('/') && !zone.startsWith('Etc/') && !zone.startsWith('Europe/') && !ALSO_EUROPE.has(zone);

/** Todo menos la casilla: si es false, la casilla ni se enseña. */
export function canMeasure(s: Situation): boolean {
  // Sin guardado no se puede recordar la casilla y cada visita contaría como persona nueva.
  return s.key.length === 32 && s.secret.length === 40 && s.storage && !s.optedOut && allowedZone(s.timeZone);
}
