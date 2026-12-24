// Iconos en pixel art hechos con código (en el juego no se usan emojis). Cada letra es un pixel y el
// punto es transparente. Se entregan al CSS como variables `--px-<nombre>`.

export interface PixelIcon {
  rows: string[];
  colors: Record<string, string>;
}

const mono = (rows: string[]): PixelIcon => ({ rows, colors: { '#': '#000' } });

const LEFT = ['....#', '...##', '..###', '.####', '#####', '.####', '..###', '...##', '....#'];

export const ICONS: Record<'fire' | 'lock' | 'swords' | 'left' | 'right', PixelIcon> = {
  fire: {
    rows: ['....R....', '...RR....', '...RRR...', '..RORR.R.', '.RROOORR.', 'RROOOORR.', 'RROYOOORR', 'RROYYOORR', 'RROYYYORR', '.RROYYOR.', '..RRRRR..'],
    colors: { R: '#e8331c', O: '#ff8a1e', Y: '#ffd23f' },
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
