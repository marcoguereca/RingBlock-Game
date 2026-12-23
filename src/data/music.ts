import type { Country, EnvironmentId } from './environments';
import { RIVALS } from './tournament';

// Música del juego: piezas originales escritas como texto y fabricadas con código (Web Audio), sin
// archivos ni licencias. Un compás son 4 tiempos; en la
// pieza tranquila cada paso es medio tiempo (8 por compás) y en las de pelea un cuarto (16).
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
export type Instrument = 'flauta' | 'bajo' | 'rasgueo' | 'marimba' | 'shamisen' | 'shinobue' | 'trompeta';
export type Drum = 'bombo' | 'caja' | 'platillo' | 'madera' | 'taiko' | 'shime' | 'ki' | 'kane';

export interface Track {
  /** Tiempos (negras) por minuto. */
  bpm: number;
  /** Pasos por tiempo. */
  perBeat: number;
  steps: number;
  /** La primera vez suena desde el principio; después se repite desde este paso. */
  loopFrom?: number;
  /** Volumen de la pieza (la del taller va más suave). */
  volume: number;
  lines: Partial<Record<Instrument, Line>>;
  drums: Partial<Record<Drum, string>>;
}

/** Cuánto dura un paso de la pieza, en segundos. */
export function stepSeconds(id: TrackId): number {
  return 60 / TRACKS[id].bpm / TRACKS[id].perBeat;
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

// --- Pelea en Japón: al estilo *aikata* del teatro kabuki (shamisen, flauta y tambores) -----------
// Original. Escala japonesa: La Si Do Mi Fa. Compases de 16 pasos.

const REST = '. . . . . . . . . . . . . . . .';
/** Entrada: el telón se abre con los palos de madera cada vez más rápidos y un golpe de shamisen. */
const OPENING = [REST, '. . . . . . . . . . . . A3 B3 C4 E4'];
const S1 = 'A3 . A3 A3 E4 . A3 . F4 E4 C4 . A3 . B3 C4';
const S2 = 'A3 . A3 A3 E4 . A3 . F4 A4 F4 E4 C4 E4 B3 .';
const S3 = 'E4 E4 . E4 F4 E4 C4 B3 A3 . C4 . E4 . F4 .';
const S4 = 'E4 . . E4 A4 . F4 . E4 F4 E4 C4 B3 C4 B3 A3';
/** Redoble de shamisen: cada nota repetida, como lluvia. */
const ROLL = 'A4 A4 A4 A4 F4 F4 F4 F4 E4 E4 E4 E4 C4 B3 C4 E4';
const F1 = 'A5 - - - - - E5 - F5 - - E5 C5 - E5 -';
const F2 = 'F5 - - - E5 - - - C5 - B4 - C5 - - -';
const F3 = 'A5 - - B5 C6 - - - B5 - A5 - F5 - E5 -';
const F4 = 'E5 - - - - - - - . . . . A4 B4 C5 E5';
const F5 = 'F5 - E5 F5 A5 - - - F5 - E5 - C5 - B4 -';
const LOW_A = 'A2 . . A2 . . A2 . E2 . . A2 . . E2 .';
const LOW_F = 'F2 . . F2 . . F2 . E2 . . E2 . . B2 .';

const JAPON_SHAMISEN = [...OPENING, S1, S2, S1, S4, S1, S2, S3, S4, S3, S3, ROLL, S4, S1, S2, S1, ROLL];
const JAPON_FLAUTA = [REST, REST, REST, REST, REST, REST, F1, F2, F3, F4, REST, REST, REST, REST, F5, F2, F3, F4];
const JAPON_BAJO = [REST, REST, ...Array.from({ length: 16 }, (_, i) => (i % 4 === 2 ? LOW_F : LOW_A))];

/** Percusión: dos compases de entrada y 16 que se repiten; cada 4 compases, un remate. */
const drumBars = (intro: [string, string], bar: string, fill: string = bar) =>
  intro.join('') + Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? fill : bar)).join('');

// --- Pelea en México: un compás por acorde (16 pasos) ----------------------------------------------

/** Cuatro notas repetidas todo el compás. */
function arpeggio(notes: string): string {
  return [notes, notes, notes, notes].join(' ');
}

/** Bajo saltón entre la nota del acorde y su quinta. */
function bass(root: string, fifth: string): string {
  const half = `${root} . . ${root} . . ${fifth} .`;
  return `${half} ${half}`;
}

/** Rasgueo a contratiempo. */
function strum(chord: string): string {
  const half = `. . ${chord} . . . ${chord} ${chord}`;
  return `${half} ${half}`;
}

export const TRACKS: Record<TrackId, Track> = {
  // Taller y menús: tranquila, en Do.
  taller: {
    bpm: 92,
    perBeat: 2,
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
  // Peleas en Japón.
  japon: {
    bpm: 152,
    perBeat: 4,
    steps: 18 * 16,
    loopFrom: 2 * 16,
    volume: 1.15,
    lines: {
      shamisen: parseLine(JAPON_SHAMISEN.join(' | ')),
      shinobue: parseLine(JAPON_FLAUTA.join(' | ')),
      bajo: parseLine(JAPON_BAJO.join(' | ')),
    },
    drums: {
      ki: drumBars(['x.......x.....x.', '....x...x.x.xxxx'], '................', '............x.x.'),
      taiko: drumBars(['x...............', 'x...........x.x.'], 'x..x..x.x..x..x.', 'x..x..x.x.x.xxxx'),
      shime: drumBars(['................', '........xxxxxxxx'], 'x.xxx.xxx.xxx.xx', 'xxxxx.xxxxxxxxxx'),
      kane: drumBars(['................', '................'], '..x...x...x...x.'),
    },
  },
  // Peleas en México: trompeta y marimba a toda velocidad, con aire de son.
  mexico: {
    bpm: 148,
    perBeat: 4,
    steps: 8 * 16,
    volume: 1.5,
    lines: {
      trompeta: parseLine(`
        E5 - . E5 A5 - - - C6 - B5 - A5 - . .     | G5 - A5 - E5 - - - . . . . A4 B4 C5 D5   |
        E5 - . E5 G#5 - - - B5 - A5 - G#5 - . .   | F5 - E5 - D5 - C5 - B4 - - - . . . .     |
        F5 - . F5 A5 - - - D6 - C6 - A5 - . .     | C6 - B5 - A5 - E5 - A5 - - - . . . .     |
        B5 - G#5 - E5 - G#5 - B5 - D6 - C6 - B5 - | A5 - - - . . E5 . A5 - - - . . . .`),
      marimba: parseLine(`
        ${arpeggio('A4 C5 E5 C5')}  | ${arpeggio('A4 C5 E5 C5')}  | ${arpeggio('G#4 B4 E5 B4')} | ${arpeggio('G#4 B4 E5 B4')} |
        ${arpeggio('A4 D5 F5 D5')}  | ${arpeggio('A4 C5 E5 C5')}  | ${arpeggio('G#4 B4 E5 B4')} | ${arpeggio('A4 C5 E5 C5')}`),
      bajo: parseLine(`
        ${bass('A2', 'E2')} | ${bass('A2', 'E2')} | ${bass('E2', 'B2')} | ${bass('E2', 'B2')} |
        ${bass('D2', 'A2')} | ${bass('A2', 'E2')} | ${bass('E2', 'B2')} | ${bass('A2', 'E2')}`),
      rasgueo: parseLine(`
        ${strum('A3+C4+E4')} | ${strum('A3+C4+E4')} | ${strum('G#3+B3+E4')} | ${strum('G#3+B3+E4')} |
        ${strum('A3+D4+F4')} | ${strum('A3+C4+E4')} | ${strum('G#3+B3+E4')} | ${strum('A3+C4+E4')}`),
    },
    drums: { bombo: 'x...x...x...x..x', caja: '....x.......x.xx', platillo: 'x.x.x.x.x.x.x.x.', madera: 'x..x..x...x.x...' },
  },
};

/** La pieza de una pelea: la del país del rival que pelea en ese lugar. */
export function trackFor(environment: EnvironmentId): Country {
  return RIVALS.find((r) => r.environment === environment)?.country ?? 'japon';
}
