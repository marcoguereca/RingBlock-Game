// Mandar un mensaje de «Dudas y quejas». El juego también corre en itch.io y en la página de pruebas:
// desde donde esté publicado va a la dirección de Cloudflare; al programar, nunca.
import type { NewMessage } from '../../server/mensajes';
import { PUBLIC_URL } from '../ui/share';

export type SendResult = 'sent' | 'wait' | 'failed';

export const messagesUrl = (dev: boolean): string => `${dev ? '/' : PUBLIC_URL}api/mensajes`;

export async function sendMessage(msg: NewMessage, url: string, fetcher: typeof fetch = fetch): Promise<SendResult> {
  try {
    // Como texto simple: así el navegador no pide permiso previo entre una página y otra.
    const { status } = await fetcher(url, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify(msg),
      signal: AbortSignal.timeout(10_000),
    });
    return status === 201 ? 'sent' : status === 429 ? 'wait' : 'failed';
  } catch {
    return 'failed';
  }
}
