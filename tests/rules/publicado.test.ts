import { describe, expect, it } from 'vitest';
import config from '../../vite.config';
import page from '../../index.html?raw';
import { en, es } from '../../src/i18n/texts';

// Lo que recibe quien entra a jugar no lleva el nombre del autor. El repositorio sí puede llevarlo.

const NAME = /guereca|\bMarco\b/;
/** Los archivos de texto de public/ se publican tal cual. */
const published = import.meta.glob('../../public/**/*.{html,webmanifest,json,svg,txt,js,css}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('publicado sin el nombre del autor', () => {
  it('ni las páginas ni los textos lo dicen', () => {
    const files = { 'index.html': page, ...published, es: Object.values(es).join('\n'), en: Object.values(en).join('\n') };
    expect(Object.keys(published).length).toBeGreaterThanOrEqual(2);
    expect(Object.entries(files).filter(([, text]) => NAME.test(text)).map(([file]) => file)).toEqual([]);
  });

  it('no se publican los mapas del código, que traen los comentarios', () => {
    expect((config as { build?: { sourcemap?: unknown } }).build?.sourcemap ?? false).toBe(false);
  });
});

describe('aviso de privacidad', () => {
  const [spanish, english] = published['../../public/privacidad.html'].split('<hr');

  it('dice en los dos idiomas a quién se mandan los datos de uso', () => {
    expect(spanish).toContain('GameAnalytics');
    expect(english).toContain('GameAnalytics');
  });

  it('dice que puede mandar datos, qué incluyen y cuánto se guarda la dirección recortada', () => {
    for (const text of ['puede mandar datos de uso', 'Cuántas veces has entrado', 'la versión del juego', 'cuánto tarda en abrir', 'hasta 30 días'])
      expect(spanish).toContain(text);
    for (const text of ['may send usage data', 'How many times you have visited', 'the game version', 'how long it takes to open', 'up to 30 days'])
      expect(english).toContain(text);
  });

  it('ya no dice que no hay seguimiento', () => {
    expect(spanish).not.toContain('ni herramientas de seguimiento');
    expect(english).not.toContain('or tracking tools');
  });
});
