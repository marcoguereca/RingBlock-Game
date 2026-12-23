import type { Country, EnvironmentId } from './environments';
import { RIVALS } from './tournament';

// Música del juego: piezas originales escritas como texto y fabricadas con código (Web Audio), sin
// archivos ni licencias. Cada paso es una corchea y cada compás tiene 8.
//   'A4' nota · '-' se alarga la anterior · '.' silencio · 'C4+E4' acorde · '|' solo separa compases
//   En la percusión 'x' es golpe y '.' silencio; el patrón se repite hasta llenar la pieza.

export interface Note {
  step: number;
  /** En pasos. */
  length: number;
  /** Número MIDI (69 = La de 440 Hz). */
  midi: number;
}

export interface Line {
  steps: number;
  notes: Note[];
}

export type TrackId = 'taller' | 'japon' | 'mexico';
export type Instrument = 'flauta' | 'cuerda' | 'marimba' | 'bajo' | 'rasgueo';
export type Drum = 'bombo' | 'caja' | 'platillo' | 'madera';

export interface Track {
  /** Corcheas por minuto = bpm × 2. */
  bpm: number;
  steps: number;
  /** Volumen de la pieza (la del taller va más suave). */
  volume: number;
  lines: Partial<Record<Instrument, Line>>;
  drums: Partial<Record<Drum, string>>;
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseLine(text: string): Line {
  const tokens = text.split(/\s+/).filter((t) => t && t !== '|');
  const notes: Note[] = [];
  /** Notas que todavía se pueden alargar con '-'. */
  let held: Note[] = [];
  tokens.forEach((token, step) => {
    if (token === '-') {
      for (const n of held) n.length++;
      return;
    }
    held = [];
    if (token === '.') return;
    for (const name of token.split('+')) {
      const m = /^([A-G])(#|b)?(\d)$/.exec(name);
      if (!m) throw new Error(`Nota mal escrita: ${name}`);
      const midi = 12 * (Number(m[3]) + 1) + SEMITONES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
      const note = { step, length: 1, midi };
      notes.push(note);
      held.push(note);
    }
  });
  return { steps: tokens.length, notes };
}

export const TRACKS: Record<TrackId, Track> = {
  // Taller y menús: tranquila, en Do.
  taller: {
    bpm: 92,
    steps: 64,
    volume: 0.55,
    lines: {
      flauta: parseLine(`
        E5 - G5 - A5 G5 E5 -  | C5 - E5 - A4 - . .    | A4 C5 F5 - E5 - C5 -  | D5 - - - B4 - G4 .   |
        E5 - G5 - C6 - A5 G5  | E5 - C5 - E5 - . .    | F5 - A5 - G5 - D5 -   | C5 - - - . . . .`),
      bajo: parseLine(`
        C3 - - - G3 - - -     | A2 - - - E3 - - -     | F2 - - - C3 - - -     | G2 - - - D3 - - -    |
        C3 - - - G3 - - -     | A2 - - - E3 - - -     | F2 - - - G2 - - -     | C3 - - - - - . .`),
    },
    drums: { madera: '..x...x.' },
  },
  // Peleas en Japón: cuerda punteada en escala japonesa (La Si Do Mi Fa) y tambores.
  japon: {
    bpm: 126,
    steps: 64,
    volume: 1,
    lines: {
      cuerda: parseLine(`
        A4 . C5 E5 F5 E5 C5 .  | B4 . C5 B4 A4 - . .    | E5 . F5 E5 C5 B4 C5 .   | E5 - - . A4 B4 C5 E5 |
        A5 - F5 E5 F5 . E5 C5  | B4 C5 E5 - C5 . B4 .   | A4 C5 E5 F5 E5 C5 B4 C5 | A4 - - - . . E4 .`),
      bajo: parseLine(`
        A2 . . A2 . . E3 .  | E2 . . E2 . . B2 .  | A2 . . A2 . . E3 .  | A2 . . A2 . . E3 . |
        F2 . . F2 . . C3 .  | E2 . . E2 . . B2 .  | A2 . . A2 . . E3 .  | A2 . . A2 . E2 A2 .`),
    },
    drums: { bombo: 'x..x..x.x..x.xx.', caja: '....x.......x...', madera: 'x.x.x.x.' },
  },
  // Peleas en México: marimba alegre en Sol, bajo de "um-pa" y rasgueo a contratiempo.
  mexico: {
    bpm: 132,
    steps: 64,
    volume: 1,
    lines: {
      marimba: parseLine(`
        D5 . B4 . D5 E5 D5 B4   | A4 . A4 B4 C5 - A4 .  | C5 . A4 . F#5 E5 D5 C5 | B4 - G4 . . . D4 G4 |
        E5 . E5 . G5 E5 C5 .    | D5 . B4 . G5 - D5 .   | C5 B4 A4 B4 C5 D5 E5 F#5 | G5 - D5 . G5 . . .`),
      bajo: parseLine(`
        G2 . . . D3 . . .  | D3 . . . A2 . . .  | D3 . . . A2 . . .  | G2 . . . D3 . . . |
        C3 . . . G2 . . .  | G2 . . . D3 . . .  | D3 . . . A2 . . .  | G2 . D3 . G2 . . .`),
      rasgueo: parseLine(`
        . . B3+D4 . . . B3+D4 .  | . . A3+C4 . . . A3+C4 .  | . . A3+C4 . . . A3+C4 .  | . . B3+D4 . . . B3+D4 . |
        . . C4+E4 . . . C4+E4 .  | . . B3+D4 . . . B3+D4 .  | . . A3+C4 . . . A3+C4 .  | . . B3+D4 . . . . .`),
    },
    drums: { bombo: 'x...x...', caja: '..x...xx', platillo: 'xxxxxxxx' },
  },
};

/** La pieza de una pelea: la del país del rival que pelea en ese lugar. */
export function trackFor(environment: EnvironmentId): Country {
  return RIVALS.find((r) => r.environment === environment)?.country ?? 'japon';
}
