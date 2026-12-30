// Compartir la marca del reto. El juego también corre dentro de itch.io y en la página de pruebas:
// desde donde sea, se manda la dirección publicada.

// La página de pruebas (`npm run build:pruebas`) pone la suya: así no usa las cuentas, mensajes ni salas del juego publicado.
export const PUBLIC_URL: string = import.meta.env.VITE_PUBLIC_URL || 'https://mini-rumble.gema-studio.workers.dev/';
/** Lo que se comparte lleva de dónde viene, para saber cuántos llegan por recomendación. */
export const SHARE_URL = PUBLIC_URL + '?de=compartir';

export interface ShareWays {
  /** El menú de compartir del celular, si lo hay. */
  menu?: (data: { text: string; url: string }) => Promise<void>;
  /** El portapapeles; itch.io no deja usarlo dentro de su marco. */
  clipboard?: (text: string) => Promise<void>;
  /** La copia de antes, que sí funciona dentro de un marco. */
  oldCopy: (text: string) => boolean;
}

/** 'cancelled': cerró el menú, así que no compartió. 'manual': no se pudo mandar ni copiar; hay que mostrar el texto. */
export async function shareResult(text: string, ways: ShareWays, url = SHARE_URL): Promise<'shared' | 'copied' | 'manual' | 'cancelled'> {
  if (ways.menu) {
    try {
      await ways.menu({ text, url });
      return 'shared';
    } catch (error) {
      // La persona cerró el menú. Cualquier otro fallo: se intenta copiar.
      if ((error as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const full = `${text} ${url}`;
  if (ways.clipboard) {
    try {
      await ways.clipboard(full);
      return 'copied';
    } catch {
      // Bloqueado: queda la copia de antes.
    }
  }
  return ways.oldCopy(full) ? 'copied' : 'manual';
}

export function oldCopy(doc: Document, text: string): boolean {
  const focused = doc.activeElement as HTMLElement | null;
  const area = doc.createElement('textarea');
  area.value = text;
  doc.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = doc.execCommand('copy');
  } catch {
    // El navegador ya no la tiene.
  }
  area.remove();
  focused?.focus();
  return copied;
}
