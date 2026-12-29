import { describe, expect, it } from 'vitest';
import page from '../../index.html?raw';
import { PUBLIC_URL, SHARE_URL, shareResult } from '../../src/ui/share';

// El botón «Compartir» del reto. El juego también corre dentro de itch.io y en la página de pruebas:
// desde donde sea, se manda la dirección publicada.

const no = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));

describe('compartir la marca del reto', () => {
  it('la dirección que se manda es la publicada, la misma que anuncia la página', () => {
    expect(page).toContain(`<meta property="og:url" content="${PUBLIC_URL}" />`);
  });

  it('lo compartido dice que llegó por un enlace compartido', () => {
    expect(SHARE_URL).toBe(`${PUBLIC_URL}?de=compartir`);
  });

  it('en celular abre el menú de compartir con el texto y la dirección', async () => {
    let sent: unknown;
    const result = await shareResult('Mi marca', { menu: async (data) => void (sent = data), oldCopy: () => false });
    expect(result).toBe('shared');
    expect(sent).toEqual({ text: 'Mi marca', url: SHARE_URL });
  });

  it('si la persona cierra el menú, no pasa nada más', async () => {
    const cancel = () => Promise.reject(Object.assign(new Error('no'), { name: 'AbortError' }));
    let copied = false;
    const result = await shareResult('Mi marca', { menu: cancel, oldCopy: () => (copied = true) });
    expect(result).toBe('cancelled');
    expect(copied).toBe(false);
  });

  it('en computadora copia el texto con la dirección', async () => {
    let written = '';
    const result = await shareResult('Mi marca', { clipboard: async (text) => void (written = text), oldCopy: () => false });
    expect(result).toBe('copied');
    expect(written).toBe(`Mi marca ${SHARE_URL}`);
  });

  it('si el menú o el portapapeles están bloqueados (itch.io), usa la copia de antes', async () => {
    let written = '';
    const oldCopy = (text: string) => ((written = text), true);
    expect(await shareResult('Mi marca', { menu: no, clipboard: no, oldCopy })).toBe('copied');
    expect(written).toBe(`Mi marca ${SHARE_URL}`);
  });

  it('si nada deja copiar, hay que mostrar el texto', async () => {
    expect(await shareResult('Mi marca', { clipboard: no, oldCopy: () => false })).toBe('manual');
    expect(await shareResult('Mi marca', { oldCopy: () => false })).toBe('manual');
  });
});
