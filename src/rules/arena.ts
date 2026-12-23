import type { ArenaMap } from '../data/arenas';
import type { Arena, Dir } from './types';

export function parseArena(map: ArenaMap): Arena {
  const height = map.rows.length;
  const width = Math.max(...map.rows.map((r) => r.length));
  const tiles: boolean[][] = [];
  const found: { x: number; y: number; n: number }[] = [];
  for (let y = 0; y < height; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < width; x++) {
      const c = map.rows[y][x] ?? '.';
      row.push(c !== '.');
      if (c >= '1' && c <= '4') found.push({ x, y, n: Number(c) });
    }
    tiles.push(row);
  }
  found.sort((a, b) => a.n - b.n);
  const cx = (width - 1) / 2;
  const starts = found.map(({ x, y }) => ({ x, y, facing: faceCenter(x, y, cx, (height - 1) / 2) }));
  return { id: map.id, width, height, tiles, starts };
}

function faceCenter(x: number, y: number, cx: number, cy: number): Dir {
  const dx = cx - x;
  const dy = cy - y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

export function isTile(arena: Arena, x: number, y: number): boolean {
  return y >= 0 && y < arena.height && x >= 0 && x < arena.width && arena.tiles[y][x];
}

export function tileCount(arena: Arena): number {
  return arena.tiles.reduce((n, row) => n + row.filter(Boolean).length, 0);
}
