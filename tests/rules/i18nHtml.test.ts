import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import { en, es } from '../../src/i18n/texts';
import manifest from '../../public/manifest.webmanifest?raw';
import { PROGRESS_KEY } from '../../src/save/progress';
import { SETTINGS_KEY } from '../../src/save/settings';

// Recorre index.html con una pila de etiquetas: basta para saber qué texto queda sin clave.

const VOID = new Set(['meta', 'link', 'input', 'img', 'br', 'hr']);
const SKIP = new Set(['script', 'style', 'svg', 'kbd', 'title']);
/** Se escriben igual en los dos idiomas. */
const SAME = ['Arcade', 'Battle Royale', 'Mini Rumble', 'Idioma / Language', 'Español', 'English'];

interface El {
  tag: string;
  attrs: Record<string, string>;
}

function parse() {
  const stack: El[] = [];
  const elements: El[] = [];
  const loose: string[] = [];
  /** Elementos dentro de uno con data-i18n: se borran al traducir, así que no pueden usarse desde el código. */
  const inside: El[] = [];
  for (const token of html.replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]+>|[^<]+/g)!) {
    if (token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      stack.pop();
      continue;
    }
    if (token.startsWith('<')) {
      const tag = /^<([a-z0-9]+)/i.exec(token)![1].toLowerCase();
      const attrs = Object.fromEntries([...token.matchAll(/([a-z0-9-]+)="([^"]*)"/gi)].map((m) => [m[1], m[2]]));
      const el = { tag, attrs };
      elements.push(el);
      if (stack.some((e) => 'data-i18n' in e.attrs)) inside.push(el);
      if (!VOID.has(tag) && !token.endsWith('/>')) stack.push(el);
      continue;
    }
    const text = token.replace(/\s+/g, ' ').trim();
    if (!/\p{L}/u.test(text) || SAME.includes(text)) continue;
    if (stack.some((e) => SKIP.has(e.tag) || 'data-i18n' in e.attrs)) continue;
    loose.push(text);
  }
  return { elements, loose, inside };
}

const { elements, loose, inside } = parse();
const pairs = (el: El) => (el.attrs['data-i18n-attr'] ?? '').split(';').filter(Boolean).map((p) => p.split(':'));

describe('textos de la página', () => {
  it('todo texto visible tiene clave', () => {
    expect(loose).toEqual([]);
  });

  it('todo aria-label, title y placeholder tiene clave', () => {
    const missing = elements.flatMap((el) =>
      ['aria-label', 'title', 'placeholder']
        .filter((a) => /\p{L}/u.test(el.attrs[a] ?? '') && !SAME.includes(el.attrs[a]) && !pairs(el).some(([attr]) => attr === a))
        .map((a) => `${a}="${el.attrs[a]}"`),
    );
    expect(missing).toEqual([]);
  });

  it('las claves usadas existen', () => {
    const used = elements.flatMap((el) => [...('data-i18n' in el.attrs ? [el.attrs['data-i18n']] : []), ...pairs(el).map(([, key]) => key)]);
    expect(used.filter((k) => !(k in es))).toEqual([]);
  });

  it('traducir no borra elementos que usa el código', () => {
    expect(inside.filter((el) => el.attrs.id || el.attrs.class || !['kbd', 'b'].includes(el.tag))).toEqual([]);
  });
});

describe('nombre del juego', () => {
  it('no queda el nombre viejo', () => {
    const texts = [html, manifest, ...Object.values(es), ...Object.values(en)];
    expect(texts.filter((x) => x.includes('RingBlock'))).toEqual([]);
  });

  it('el guardado sigue en las mismas claves, para no perder avances', () => {
    expect([PROGRESS_KEY, SETTINGS_KEY]).toEqual(['ringblock.progress', 'ringblock.settings']);
  });
});
