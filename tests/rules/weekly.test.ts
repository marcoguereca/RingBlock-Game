import { describe, expect, it } from 'vitest';
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { RING_CLASICO, RING_GRANDE } from '../../src/data/arenas';
import { buildParts, stockBuild, withSides } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { SKIN_IDS, weekPieces } from '../../src/data/skins';
import { RIVALS } from '../../src/data/tournament';
import { parseArena } from '../../src/rules/arena';
import { stepBout } from '../../src/rules/bout';
import { judge } from '../../src/rules/challenge';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';
import { challengesOf, weeklyBout, type WeeklyChallenge } from '../../src/rules/weekly';
import { grantShield, moodAt, newDaily, recordChallenge, streakAt } from '../../src/save/daily';
import { grantSkin, newProgress, owns, sanitizeProgress, setPart, unlockedPaints } from '../../src/save/progress';
import { addWin, loadWeekly, newWeekly, saveWeekly, weekOf, winsOf } from '../../src/save/weekly';

const small = parseArena(RING_CLASICO);
const big = parseArena(RING_GRANDE);

describe('semana y skin', () => {
  it('cambia el lunes y cada skin dura dos semanas', () => {
    expect(SKIN_IDS).toEqual(['luchador', 'taquero', 'tiburon', 'dino', 'samurai', 'abeja']);
    expect(weekOf('2026-12-24')).toEqual({ monday: '2026-12-21', skin: 'luchador', half: 0 });
    expect(weekOf('2026-12-27')).toEqual(weekOf('2026-12-21'));
    expect(weekOf('2026-12-28')).toEqual({ monday: '2026-12-28', skin: 'luchador', half: 1 });
    expect(['2027-01-04', '2027-01-18', '2027-02-01', '2027-02-15', '2027-03-01'].map((d) => weekOf(d).skin)).toEqual(SKIN_IDS.slice(1));
    expect(weekOf('2027-03-15')).toEqual({ monday: '2027-03-15', skin: 'luchador', half: 0 });
  });

  it('una fecha anterior al estreno no rompe nada', () => {
    expect(SKIN_IDS).toContain(weekOf('2025-03-05').skin);
    expect([0, 1]).toContain(weekOf('2025-03-05').half);
  });

  it('cada semana trae tres retos, uno por pieza', () => {
    for (const skin of SKIN_IDS) {
      for (const half of [0, 1] as const) {
        expect(challengesOf(skin, half).map((c) => c.piece)).toEqual(weekPieces(half));
      }
    }
  });
});

const BOTS: AiKnobs[] = [
  { reactionTicks: 2, aggression: 0.75, mistakeRate: 0, edgeCaution: 1, dodge: 0.95, chargeFill: 0.7, counter: 0.6 },
  { reactionTicks: 3, aggression: 0.3, mistakeRate: 0.02, edgeCaution: 1, dodge: 0.9, chargeFill: 0.3, counter: 1 },
  { reactionTicks: 2, aggression: 1, mistakeRate: 0.02, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.1 },
];

function wins(c: WeeklyChallenge, robot: number, knobs: AiKnobs, attempt: number): boolean {
  const build = withSides(stockBuild(ROBOT_ORDER[robot]), c.sides);
  const bout = weeklyBout(c, c.kind === 'royale' ? big : small, deriveStats(buildParts(build)), attempt);
  const me = createBrain(0, knobs, attempt * 31 + 1);
  const foes = c.fight.rivals.map((id, i) => createBrain(i + 1, RIVALS.find((r) => r.id === id)!.knobs, attempt + i + 1));
  for (let i = 0; i < 30 * 120; i++) {
    const intents = bout.phase === 'fighting' ? [think(me, bout.match), ...foes.map((f) => think(f, bout.match))] : bout.stats.map(() => NO_INTENT);
    const verdict = judge(c.fight, stepBout(bout, intents));
    if (verdict) return verdict === 'won';
  }
  return false;
}

describe('retos de la semana', () => {
  // El del estandarte de Dino es contra Jaguar a propósito: solo da un adorno.
  it('todos se pueden ganar con el robot inicial', () => {
    const impossible: string[] = [];
    for (const skin of SKIN_IDS) {
      for (const half of [0, 1] as const) {
        for (const c of challengesOf(skin, half)) {
          if (c.piece === 'estandarte' && c.fight.rivals.includes('jaguar')) continue;
          let won = false;
          for (let n = 0; n < 90 && !won; n++) won = wins(c, n % 3, BOTS[Math.floor(n / 3) % 3], n);
          if (!won) impossible.push(`${skin} ${c.piece}`);
        }
      }
    }
    expect(impossible).toEqual([]);
  }, 600_000);
});

describe('piezas de skin', () => {
  it('no se tienen hasta ganarlas, y luego se pueden montar', () => {
    const p = newProgress();
    expect(owns(p, 'luchador', 'carcasa')).toBe(false);
    expect(setPart(p, 'brick', 'carcasa', 'luchador')).toBe(p);
    const won = grantSkin(p, 'luchador', 'carcasa');
    expect(owns(won, 'luchador', 'carcasa')).toBe(true);
    expect(setPart(won, 'brick', 'carcasa', 'luchador').builds.brick.carcasa).toBe('luchador');
    expect(grantSkin(won, 'luchador', 'carcasa')).toBe(won);
  });

  it('la pintura y el estandarte abren sus colores', () => {
    let p = newProgress();
    expect(unlockedPaints(p)).toEqual(['original']);
    p = grantSkin(grantSkin(p, 'luchador', 'pintura'), 'taquero', 'estandarte');
    expect(unlockedPaints(p)).toEqual(['original', 'luchador', 'taquero-estandarte']);
  });

  it('se guardan, y un guardado anterior queda igual', () => {
    const won = setPart(grantSkin(newProgress(), 'abeja', 'llantas'), 'brick', 'llantas', 'abeja');
    const back = sanitizeProgress(JSON.parse(JSON.stringify(won)));
    expect(back.skins.abeja).toEqual(['llantas']);
    expect(back.builds.brick.llantas).toBe('abeja');
    const old = sanitizeProgress({ beaten: 0 });
    expect(old.skins).toEqual(Object.fromEntries(SKIN_IDS.map((id) => [id, []])));
    expect(sanitizeProgress({ skins: { luchador: ['nada', 'carcasa', 'carcasa'] } }).skins.luchador).toEqual(['carcasa']);
  });
});

describe('avance de la semana', () => {
  it('cuenta victorias y se reinicia al cambiar de semana', () => {
    let w = addWin(newWeekly(), '2026-12-21', 'carcasa');
    w = addWin(w, '2026-12-21', 'carcasa');
    expect(winsOf(w, '2026-12-21', 'carcasa')).toBe(2);
    expect(winsOf(w, '2026-12-28', 'carcasa')).toBe(0);
    expect(winsOf(addWin(w, '2026-12-28', 'laterales'), '2026-12-28', 'laterales')).toBe(1);
  });

  it('se guarda, y si está dañado empieza de cero', () => {
    const memory = new Map<string, string>();
    const storage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) };
    saveWeekly(storage, addWin(newWeekly(), '2026-12-21', 'motores'));
    expect(winsOf(loadWeekly(storage), '2026-12-21', 'motores')).toBe(1);
    memory.set('ringblock.semana', '{');
    expect(loadWeekly(storage)).toEqual(newWeekly());
  });
});

describe('protector de racha', () => {
  const days = (...list: string[]) => list.reduce((d, day) => recordChallenge(d, day, 300).daily, newDaily());

  it('perdona un día saltado y se gasta', () => {
    const d = grantShield(days('2027-01-04', '2027-01-05'));
    expect(streakAt(d, '2027-01-07')).toBe(2);
    expect(moodAt(d, '2027-01-07')).toBe('off');
    const after = recordChallenge(d, '2027-01-07', 300).daily;
    expect([after.streak, after.shields]).toEqual([3, 0]);
  });

  it('cada protector cubre un día y no hay más de dos', () => {
    const d = grantShield(grantShield(grantShield(days('2027-01-04'))));
    expect(d.shields).toBe(2);
    expect(streakAt(d, '2027-01-07')).toBe(1);
    expect(streakAt(d, '2027-01-08')).toBe(0);
    const late = recordChallenge(d, '2027-01-08', 300).daily;
    expect([late.streak, late.shields]).toEqual([1, 2]);
  });
});
