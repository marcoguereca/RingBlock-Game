import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Que no quede texto en español escrito en el código: todo lo que ve el jugador va en i18n/texts.ts.

const SKIP = ['src/i18n/', 'src/ui/adminPanel.ts', 'src/gallery.ts', 'src/data/music.ts'];
/** Comentarios primero, para que sus comillas no cuenten como texto. */
const TOKEN = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
/** Nombres propios: se escriben igual en los dos idiomas. */
const NAMES = ["'Colibrí'"];
const ACCENTS = /[áéíóúñ¡¿]/i;
const WORDS = /\b(Volver|Listo|Salir|Jugar|Jugador|Revancha|Guardar|Borrar|Premio|Taller|Torneo|Piezas|Pintura|Asalto|Gana|Ganaste|Rival|Menú|Computadora|Contra|Nueva|Sigue|Siguiente|Repetir|Vencido|Arma|Partida|Todos|Campeón|Armado|Escondido|Sin poner|Laterales|Cuchillas|Falta|No tiene|propia|Listo|Pronto)\b/;
/** Una frase (con espacios) que usa palabras comunes del español. */
const PHRASE = /\s.*\b(de|del|el|la|los|las|con|sin|que|para|tu|ya|es|una|al)\b|\b(de|del|el|la|los|las|con|sin|que|para|tu|ya|es|una|al)\b.*\s/;

function spanish(): string[] {
  const found: string[] = [];
  for (const entry of readdirSync('src', { recursive: true })) {
    const file = `src/${String(entry).replaceAll('\\', '/')}`;
    if (!file.endsWith('.ts') || SKIP.some((s) => file.startsWith(s))) continue;
    const code = readFileSync(file, 'utf8');
    const lines = code.split('\n');
    for (const m of code.matchAll(TOKEN)) {
      const token = m[0];
      if (token.startsWith('/') || NAMES.includes(token)) continue;
      const line = code.slice(0, m.index).split('\n').length;
      if (lines[line - 1].includes('throw new Error')) continue;
      const text = token.slice(1, -1).replace(/\$\{[^}]*\}/g, ' ');
      if (ACCENTS.test(text) || WORDS.test(text) || PHRASE.test(text)) found.push(`${file}:${line} ${token.slice(0, 80)}`);
    }
  }
  return found;
}

describe('textos en el código', () => {
  it('no queda español fuera de i18n', () => {
    expect(spanish()).toEqual([]);
  });
});
