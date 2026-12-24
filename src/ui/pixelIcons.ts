// Iconos en pixel art hechos con código (en el juego no se usan emojis). Cada letra es un pixel y el
// punto es transparente. Se entregan al CSS como variables `--px-<nombre>`.

export interface PixelIcon {
  rows: string[];
  colors: Record<string, string>;
}

const mono = (rows: string[]): PixelIcon => ({ rows, colors: { '#': '#000' } });

const LEFT = ['....#', '...##', '..###', '.####', '#####', '.####', '..###', '...##', '....#'];

// El fuego de la racha, con cara: encendido, apagado (dormido) y triste.
const AWAKE = [
  '.....R......', '.....RR.....', '....RRR.....', '....RORR..R.', '.R.ROOORR.R.', '.RRROOOORRR.', 'RROOOOOOOORR',
  'ROOKOOOOKOOR', 'ROOKOOOOKOOR', 'ROOOOOOOOOOR', 'ROOYKKKKYOOR', '.ROYYKKYYOR.', '.RROYYYYORR.', '...RRRRRR...',
];
const ASLEEP = AWAKE.map((row, y) => (y === 7 ? 'ROOOOOOOOOOR' : y === 8 ? 'ROKKKOOKKKOR' : y === 10 ? 'ROOYYKKYYOOR' : y === 11 ? '.ROYYYYYYOR.' : row));
const DROOPY = [
  '............', '..RR........', '...RRR......', '....RRRR....', '...RROORR...', '..RROOOOOR..', '.RROOOOOOORR',
  'ROOKOOOOKOOR', 'ROOBOOOOOOOR', 'ROOBOOOOOOOR', 'ROOOKKKKOOOR', '.ROKOOOOKOR.', '.RROOOOOORR.', '...RRRRRR...',
];

export type IconName = 'fire' | 'lock' | 'swords' | 'left' | 'right' | 'flameOn' | 'flameOff' | 'flameSad' | 'check' | 'royale' | 'shield';

export const ICONS: Record<IconName, PixelIcon> = {
  check: mono(['.......#', '......##', '.....###', '#...###.', '##.###..', '#####...', '.###....', '..#.....']),
  // Cuatro robots de colores en las esquinas de un ring.
  royale: {
    rows: ['BB.....YY', 'BB.....YY', '..WWWWW..', '..WKKKW..', '..WKKKW..', '..WKKKW..', '..WWWWW..', 'GG.....RR', 'GG.....RR'],
    colors: { B: '#2f8cff', Y: '#ffd23f', G: '#3fbf77', R: '#e8483f', W: '#d9dde6', K: '#2a2d35' },
  },
  flameOn: { rows: AWAKE, colors: { R: '#e8331c', O: '#ff8a1e', Y: '#ffd23f', K: '#3b1206' } },
  flameOff: { rows: ASLEEP, colors: { R: '#7d8088', O: '#b9bdc6', Y: '#d5d8de', K: '#3f424a' } },
  flameSad: { rows: DROOPY, colors: { R: '#54648a', O: '#93a2c2', B: '#4fc3f7', K: '#1d2338' } },
  fire: {
    rows: ['....R....', '...RR....', '...RRR...', '..RORR.R.', '.RROOORR.', 'RROOOORR.', 'RROYOOORR', 'RROYYOORR', 'RROYYYORR', '.RROYYOR.', '..RRRRR..'],
    colors: { R: '#e8331c', O: '#ff8a1e', Y: '#ffd23f' },
  },
  // Protector de racha.
  shield: {
    rows: ['BBBBBBBBB', 'BLLLBLLLB', 'BLLLBLLLB', 'BBBBBBBBB', 'BLLLBLLLB', '.BLLBLLB.', '..BLBLB..', '...BBB...', '....B....'],
    colors: { B: '#1f5fb0', L: '#59a5ff' },
  },
  lock: mono(['..###..', '.#...#.', '.#...#.', '#######', '#######', '###.###', '###.###', '#######', '#######']),
  swords: mono(['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..##.##..', '###...###', '.##...##.', '#.#...#.#']),
  left: mono(LEFT),
  right: mono(LEFT.map((r) => [...r].reverse().join(''))),
};

export function pixelSvg({ rows, colors }: PixelIcon): string {
  const rects = rows.flatMap((row, y) => [...row].map((c, x) => (colors[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>` : '')));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

export function installPixelIcons(root: HTMLElement): void {
  for (const [name, icon] of Object.entries(ICONS)) root.style.setProperty(`--px-${name}`, `url("data:image/svg+xml,${encodeURIComponent(pixelSvg(icon))}")`);
}
