import { describe, expect, it } from 'vitest';
import type { NewMessage } from '../../server/mensajes';
import { messagesUrl, sendMessage } from '../../src/feedback/send';
import { PUBLIC_URL } from '../../src/ui/share';

const msg: NewMessage = { kind: 'queja', text: 'Muy difícil', lang: 'es', version: '1.11.0', touch: true };
const answer = (status: number) => (async () => new Response(null, { status })) as typeof fetch;

describe('mandar el mensaje desde el juego', () => {
  it('desde lo publicado va a la dirección de Cloudflare y al programar nunca', () => {
    expect(messagesUrl(false)).toBe(`${PUBLIC_URL}api/mensajes`);
    expect(messagesUrl(true)).toBe('/api/mensajes');
  });

  it('manda el mensaje como texto, para no pedir permiso previo entre páginas', async () => {
    let sent: [string, RequestInit] | null = null;
    const fetcher = (async (url: string, init: RequestInit) => ((sent = [url, init]), new Response(null, { status: 201 }))) as typeof fetch;
    expect(await sendMessage(msg, '/api/mensajes', fetcher)).toBe('sent');
    expect(sent![0]).toBe('/api/mensajes');
    expect(sent![1].method).toBe('POST');
    expect(sent![1].headers).toEqual({ 'content-type': 'text/plain' });
    expect(JSON.parse(sent![1].body as string)).toEqual(msg);
    expect(sent![1].signal).toBeInstanceOf(AbortSignal);
  });

  it('distingue «espera un momento» de «no se pudo»', async () => {
    expect(await sendMessage(msg, '/x', answer(429))).toBe('wait');
    expect(await sendMessage(msg, '/x', answer(503))).toBe('failed');
    expect(await sendMessage(msg, '/x', answer(200))).toBe('failed');
    expect(await sendMessage(msg, '/x', (async () => Promise.reject(new TypeError('sin red'))) as typeof fetch)).toBe('failed');
  });
});
