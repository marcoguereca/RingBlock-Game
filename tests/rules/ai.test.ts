import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { AI_LEVELS, type AiLevelId } from '../../src/data/ai';
import { RING_CLASICO } from '../../src/data/arenas';
import { ENVIRONMENTS } from '../../src/data/environments';
import { MODES } from '../../src/data/modes';
import { ROBOT_ORDER, ROBOTS, type RobotId } from '../../src/data/robots';
import { buildParts, stockBuild } from '../../src/data/parts';
import { rivalKnobs, RIVALS, type Rival } from '../../src/data/tournament';
import { parseArena } from '../../src/rules/arena';
import { createBout, stepBout, type BoutState } from '../../src/rules/bout';
import { boostStats, deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';

const arena = parseArena(RING_CLASICO);
const MAX_TICKS = 30 * 60 * 4; // 4 minutos como tope

interface Result {
  bout: BoutState;
  ticks: number;
  selfFalls: number[];
}

/** El robot completo de un rival, como pelea en el torneo. */
function rivalStats(r: Rival) {
  const s = deriveStats(buildParts(stockBuild(r.id, !!r.blades)));
  return r.boost ? boostStats(s) : s;
}

/** Partida completa de la computadora contra sí misma (o contra un robot quieto). */
function play(levels: (AiLevelId | 'quieto' | AiKnobs)[], robots: (RobotId | Rival)[], mode: 'arcade' | 'pro', seed: number): Result {
  const stats = robots.map((r) => (typeof r === 'string' ? deriveStats(ROBOTS[r].parts) : rivalStats(r)));
  const bout = createBout(arena, MODES[mode], stats, seed);
  const brains = levels.map((l, i) => (l === 'quieto' ? null : createBrain(i, typeof l === 'string' ? AI_LEVELS[l].knobs : l, seed * 31 + i)));
  const selfFalls = [0, 0];
  const lastPushed = [-999, -999];
  let ticks = 0;
  while (bout.phase !== 'matchOver' && ticks < MAX_TICKS) {
    const intents = brains.map((b) => (b ? think(b, bout.match) : NO_INTENT));
    for (const e of stepBout(bout, intents)) {
      if (e.type === 'push') lastPushed[e.target] = ticks;
      if (e.type === 'fall' && ticks - lastPushed[e.robot] > 20 && bout.match.arena.tiles.flat().filter(Boolean).length > 40) selfFalls[e.robot]++;
    }
    ticks++;
  }
  return { bout, ticks, selfFalls };
}

describe('computadora', () => {
  it('la misma semilla da la misma partida', () => {
    const a = play(['normal', 'dificil'], ['brick', 'titan'], 'arcade', 7);
    const b = play(['normal', 'dificil'], ['brick', 'titan'], 'arcade', 7);
    expect(a.ticks).toBe(b.ticks);
    expect(a.bout.wins).toEqual(b.bout.wins);
  });

  it('contra sí misma, todas las partidas terminan (Arcade y Clásico, todos los robots)', () => {
    let n = 0;
    for (const mode of ['arcade', 'pro'] as const) {
      for (const a of ROBOT_ORDER) {
        for (const b of ROBOT_ORDER) {
          const r = play(['normal', 'normal'], [a, b], mode, 100 + n++);
          expect(r.bout.phase, `${mode} ${a} vs ${b}`).toBe('matchOver');
        }
      }
    }
  });

  it('le gana a un robot que no se mueve', () => {
    for (const level of ['facil', 'normal', 'dificil'] as const) {
      const r = play([level, 'quieto'], ['speedy', 'speedy'], 'pro', 5);
      expect(r.bout.matchWinner, level).toBe(0);
    }
  });

  it('Difícil le gana a Fácil casi siempre, pero Fácil también puede ganar asaltos', () => {
    let hardWins = 0;
    let easyRounds = 0;
    const games = 24;
    for (let s = 0; s < games; s++) {
      const robots = [ROBOT_ORDER[s % 3], ROBOT_ORDER[(s + 1) % 3]];
      const r = play(['dificil', 'facil'], robots, s % 2 ? 'pro' : 'arcade', 500 + s);
      if (r.bout.matchWinner === 0) hardWins++;
      easyRounds += r.bout.wins[1];
    }
    expect(hardWins / games).toBeGreaterThanOrEqual(0.7);
    expect(easyRounds).toBeGreaterThan(0);
  });

  it('Difícil casi nunca se cae solo en Clásico (donde no hay tambaleo)', () => {
    let falls = 0;
    for (let s = 0; s < 10; s++) falls += play(['dificil', 'dificil'], ['speedy', 'brick'], 'pro', 900 + s).selfFalls.reduce((a, b) => a + b, 0);
    expect(falls).toBeLessThanOrEqual(2);
  });

  it('la carpeta ai/ no usa Three.js, la página, el reloj ni azar sin semilla', () => {
    const dir = join(__dirname, '../../src/ai');
    for (const file of readdirSync(dir)) {
      const code = readFileSync(join(dir, file), 'utf8');
      expect(code, file).not.toMatch(/from 'three'|document\.|window\.|Date\.now|performance\.now|Math\.random/);
    }
  });

  it('cada rival del torneo termina sus partidas y le gana a un robot quieto', () => {
    RIVALS.forEach((r, i) => {
      const res = play(['quieto', r.knobs], ['speedy', r], 'arcade', 500 + i);
      expect(res.bout.phase, r.name).toBe('matchOver');
      expect(res.bout.matchWinner, r.name).toBe(1);
    });
  });

  it('el campeón (Ryu) le gana casi siempre al primer rival (Koi)', () => {
    let wins = 0;
    const n = 12;
    for (let i = 0; i < n; i++) {
      const res = play([RIVALS[0].knobs, RIVALS[4].knobs], [RIVALS[0], RIVALS[4]], 'arcade', 700 + i);
      if (res.bout.matchWinner === 1) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(9);
  });
});

describe('dificultad del torneo', () => {
  /** De cada 100 partidas, cuántas le gana alguien que apenas aprende, con los tres robots de inicio. */
  function novice(r: Rival): number {
    const hazard = ENVIRONMENTS[r.environment].hazard;
    let won = 0;
    const seeds = 30;
    for (let s = 0; s < seeds; s++) {
      for (const id of ROBOT_ORDER) {
        const bout = createBout(arena, MODES.arcade, [deriveStats(ROBOTS[id].parts), rivalStats(r)], s * 7 + 1, hazard);
        const me = createBrain(0, AI_LEVELS.facil.knobs, s * 31 + 5);
        const foe = createBrain(1, rivalKnobs(r, 0), s * 31 + 6);
        for (let n = 0; bout.phase !== 'matchOver' && n < MAX_TICKS; n++) stepBout(bout, [think(me, bout.match), think(foe, bout.match)]);
        if (bout.matchWinner === 0) won++;
      }
    }
    return Math.round((won / (seeds * ROBOT_ORDER.length)) * 100);
  }

  it('en Japón sube de a poco: ningún rival es un muro para quien empieza', () => {
    const rates = RIVALS.filter((r) => r.country === 'japon').map(novice);
    expect(rates[1], `Tanuki: ${rates}`).toBeGreaterThanOrEqual(60);
    expect(rates[4], `Ryu: ${rates}`).toBeGreaterThanOrEqual(25);
    for (let i = 1; i < rates.length; i++) {
      expect(rates[i], `${rates}`).toBeLessThan(rates[i - 1]);
      expect(rates[i - 1] - rates[i], `${rates}`).toBeLessThanOrEqual(35);
    }
  }, 20_000);

  it('a la segunda victoria ya pelea con toda su fuerza', () => {
    for (const r of RIVALS) expect(rivalKnobs(r, 2)).toEqual(rivalKnobs({ ...r, first: undefined }, 2));
  });
});

describe('contraataque (Coyote)', () => {
  const knobs: AiKnobs = { reactionTicks: 4, aggression: 0, mistakeRate: 0, edgeCaution: 0.95, dodge: 0, chargeFill: 0.5, counter: 1 };

  /** El rival carga mirando a otro lado, a 3 casillas en la misma fila. */
  function setup(seed: number) {
    const b = createBout(arena, MODES.arcade, [deriveStats(ROBOTS.speedy.parts), deriveStats(ROBOTS.speedy.parts)], seed);
    Object.assign(b.match.robots[0], { x: 3, y: 4, facing: 'up', mode: 'charging', chargeHeld: true, charge: 1 });
    Object.assign(b.match.robots[1], { x: 6, y: 4, facing: 'left', mode: 'idle' });
    return b;
  }

  it('si el rival está cargando y no le apunta, lo embiste', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const b = setup(seed);
      const out = think(createBrain(1, knobs, seed), b.match);
      expect(out).toEqual({ move: 'left', movePressed: true, charge: true });
    }
  });

  it('si la carga le apunta, no se le mete de frente', () => {
    const b = setup(1);
    b.match.robots[0].facing = 'right';
    const out = think(createBrain(1, knobs, 1), b.match);
    expect(out.charge).toBe(false);
    expect(out.move).not.toBe('left');
  });
});
