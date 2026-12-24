import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import { ICONS, pixelSvg } from '../../src/ui/pixelIcons';

const sources = import.meta.glob('../../src/**/*.{ts,css}', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

describe('sin emojis', () => {
  it('ni la página ni el código los usan: los iconos son pixel art', () => {
    const found = Object.entries({ 'index.html': html, ...sources }).flatMap(([file, text]) =>
      (text.match(/\p{Extended_Pictographic}/gu) ?? []).map((c) => `${file}: ${c}`),
    );
    expect(found).toEqual([]);
  });
});

describe('iconos en pixel art', () => {
  it('cada renglón de un icono mide lo mismo', () => {
    for (const icon of Object.values(ICONS)) expect(new Set(icon.rows.map((r) => r.length)).size).toBe(1);
  });

  it('pinta un cuadro por pixel, con su color', () => {
    const svg = pixelSvg({ rows: ['R.', '.Y'], colors: { R: '#f00', Y: '#ff0' } });
    expect(svg).toContain('viewBox="0 0 2 2"');
    expect(svg.match(/<rect /g)).toHaveLength(2);
    expect(svg).toContain('x="1" y="1" width="1" height="1" fill="#ff0"');
  });
});
