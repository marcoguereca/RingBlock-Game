import { describe, expect, it } from 'vitest';
import page from '../../index.html?raw';

// Al pegar el enlace en un chat debe salir la tarjeta. Los chats piden la imagen con la dirección completa.

const SITE = 'https://mini-rumble.gema-studio.workers.dev/';
const images = Object.keys(import.meta.glob('../../public/*.{jpg,png}', { query: '?url', import: 'default', eager: true }));
const meta = (name: string) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(page)?.[1];

describe('compartir el enlace', () => {
  it('la página anuncia título, texto y tarjeta', () => {
    expect(meta('og:title')).toBe('Mini Rumble');
    expect(meta('og:url')).toBe(SITE);
    expect(meta('og:description')).toContain('saca al rival del ring');
    expect(meta('og:image')).toBe(`${SITE}tarjeta.jpg`);
    expect(meta('twitter:card')).toBe('summary_large_image');
  });

  it('las imágenes que se anuncian y se muestran sí se publican', () => {
    expect(images).toContain('../../public/tarjeta.jpg');
    expect(images).toContain('../../public/nombre.png');
    expect(page).toContain('src="./nombre.png"');
  });
});
