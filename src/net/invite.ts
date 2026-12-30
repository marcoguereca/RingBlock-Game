import { PUBLIC_URL } from '../ui/share';
import { isCode } from './protocol';

// Direcciones del modo en línea. El juego también corre en itch.io: ahí la sala y el enlace siempre son
// los de la página principal.

/** En la computadora de quien programa (o en su red), el servidor es el mismo que sirve el juego. */
const LOCAL = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)$/;

export function homeUrl(page: Pick<Location, 'hostname' | 'origin'>): string {
  return LOCAL.test(page.hostname) ? `${page.origin}/` : PUBLIC_URL;
}

/** Lleva de dónde viene, como lo demás que se comparte. */
export const inviteLink = (code: string, home = PUBLIC_URL): string => `${home}?sala=${code}` + '&de=compartir';

/** El código que trae la dirección, o null si no hay uno válido. */
export function inviteCode(search: string): string | null {
  const code = new URLSearchParams(search).get('sala')?.toUpperCase();
  return isCode(code) ? code : null;
}
