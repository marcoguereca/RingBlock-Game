import { describe, expect, it } from 'vitest';
import { buildParts, CATALOG, DROPS, PART_SOURCES, RIVAL_IDS, SIDE_SOURCES, SLOTS, stockBuild } from '../../src/data/parts';
import { describePart } from '../../src/ui/partText';
import { partName } from '../../src/i18n/names';
import { ROBOTS, ROBOT_ORDER, withBlades } from '../../src/data/robots';
import { RING_CLASICO } from '../../src/data/arenas';
import { MODES } from '../../src/data/modes';
import { rivalKnobs, RIVALS } from '../../src/data/tournament';
import { parseArena } from '../../src/rules/arena';
import { blowRobots, createMatch, pushCells, step } from '../../src/rules/match';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';

const arena = parseArena(RING_CLASICO);
const stats = (id: Parameters<typeof stockBuild>[0]) => deriveStats(buildParts(stockBuild(id)));

describe('catálogo de piezas', () => {
  it('Brick, Speedy y Titan siguen iguales que antes', () => {
    for (const id of ROBOT_ORDER) {
      expect(deriveStats(buildParts(stockBuild(id)))).toEqual(deriveStats(ROBOTS[id].parts));
      expect(deriveStats(buildParts(stockBuild(id, true)))).toEqual(deriveStats(withBlades(ROBOTS[id].parts, true)));
    }
  });

  it('cada rival suelta todas sus piezas, una vez cada una, y en un orden distinto a los demás', () => {
    const orders = new Set<string>();
    for (const id of RIVAL_IDS) {
      const slots = ['carcasa', 'motores', 'llantas', 'cuchilla', ...(CATALOG[id].side ? ['laterales'] : [])];
      expect([...DROPS[id]].sort(), id).toEqual(slots.sort());
      orders.add(DROPS[id].join());
      for (const slot of DROPS[id]) expect(partName(id, slot), `${id} ${slot}`).toBeTruthy();
    }
    expect(orders.size).toBe(RIVAL_IDS.length);
  });

  it('las laterales las traen los rivales que pelean con ellas', () => {
    expect(RIVALS.map((r) => r.id)).toEqual(RIVAL_IDS);
    for (const r of RIVALS) expect(!!CATALOG[r.id].side, r.id).toBe(!!r.blades);
    expect(SIDE_SOURCES).toEqual(['estreno', 'brick', 'speedy', 'titan', 'ryu', 'colibri', 'quetzal', 'luchador', 'taquero', 'tiburon', 'dino', 'samurai', 'abeja']);
  });

  it('se pueden mezclar piezas de robots distintos', () => {
    const s = deriveStats(buildParts({ carcasa: 'tanuki', motores: 'kitsune', llantas: 'koi', cuchilla: 'saru', laterales: 'ryu' }));
    expect(s.weight).toBe(1.6);
    expect(s.moveTicks).toBe(4); // round(5 × 1.6 / 1.7) − 1
    expect(s.force).toBeCloseTo(1.3 * 0.75 * 1.3);
    expect(s.dashRange).toBe(3);
    expect(s.blades).toBe(true);
    expect(s.chargeMaxTicks).toBe(35); // 28 × 1.25
  });
});

describe('agarre', () => {
  const lento = stats('tanuki'); // orugas: agarre alto
  const rapido = stats('koi'); // remolino: agarre bajo

  it('con agarre alto cuesta más empujarlo y con bajo, menos', () => {
    const attacker = { ...stats('titan'), force: 2 };
    const same = { ...attacker, weight: 1 };
    expect(pushCells(2, same, { ...same, traction: 1.15 })).toBeLessThan(pushCells(2, same, { ...same, traction: 0.85 }));
    expect(lento.traction).toBe(1.15);
    expect(rapido.traction).toBe(0.85);
  });

  it('agarre alto y Nube no resbalan en el hielo; los demás sí', () => {
    const slides = (id: Parameters<typeof stockBuild>[0]) => {
      const m = createMatch(arena, MODES.arcade, [stats(id), stats('titan')]);
      Object.assign(m.robots[0], { x: 3, y: 3 });
      Object.assign(m.robots[1], { x: 7, y: 7 });
      m.ice = [{ x: 4, y: 3 }];
      const move = { move: 'right' as const, movePressed: true, charge: false };
      for (let i = 0; i < 40; i++) step(m, [i === 0 ? move : NO_INTENT, NO_INTENT]);
      return m.robots[0].x === 5;
    };
    expect(slides('koi')).toBe(true);
    expect(slides('speedy')).toBe(true);
    expect(slides('tanuki')).toBe(false);
    expect(slides('ryu')).toBe(false);
  });

  it('el viento no mueve el agarre alto y a las Nube las mueve el doble', () => {
    const blown = (id: Parameters<typeof stockBuild>[0]) => {
      const m = createMatch(arena, MODES.arcade, [stats(id), stats('titan')]);
      Object.assign(m.robots[0], { x: 2, y: 3 });
      Object.assign(m.robots[1], { x: 2, y: 6 });
      blowRobots(m, 'right', 1);
      return m.robots[0].x - 2;
    };
    expect(blown('tanuki')).toBe(0);
    expect(blown('speedy')).toBe(1);
    expect(blown('ryu')).toBe(2);
  });
});

describe('revanchas', () => {
  it('cada victoria anterior hace al rival más difícil, sin salirse de los límites', () => {
    for (const r of RIVALS) {
      expect(rivalKnobs(r, 0)).toEqual({ ...r.knobs, ...r.first }); // la primera vez, más suave
      const k = rivalKnobs(r, 2);
      expect(k.reactionTicks).toBeLessThanOrEqual(r.knobs.reactionTicks);
      expect(k.mistakeRate).toBeLessThan(r.knobs.mistakeRate);
      expect(k.dodge).toBeGreaterThanOrEqual(r.knobs.dodge);
      const max = rivalKnobs(r, 20);
      expect(max.reactionTicks).toBeGreaterThanOrEqual(2);
      for (const v of [max.dodge, max.aggression, max.edgeCaution]) expect(v).toBeLessThanOrEqual(1);
    }
  });
});

describe('las piezas en palabras', () => {
  it('cada pieza del catálogo se puede describir', () => {
    for (const id of PART_SOURCES)
      for (const slot of SLOTS) if (partName(id, slot)) expect(describePart(id, slot), `${id} ${slot}`).toMatch(/^[A-ZÁÉÍÓÚ].{3,}/);
  });

  it('dice lo que las barras no muestran', () => {
    expect(describePart('ryu', 'llantas')).toMatch(/viento las mueve el doble/);
    expect(describePart('tanuki', 'llantas')).toMatch(/no resbalan/);
    expect(describePart('ryu', 'laterales')).toMatch(/25 % más lento/);
  });
});
