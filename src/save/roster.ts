import { CATALOG, DROPS, isOriginal, PART_SOURCES, RIVAL_IDS, SLOTS, stockBuild, type Build, type RivalId, type Slot } from '../data/parts';
import { ROBOT_ORDER, ROBOTS } from '../data/robots';
import { RIVALS } from '../data/tournament';
import type { PaintId } from '../data/paints';
import { comboOf, isUsable, partsOf, type FighterId, type Progress } from './progress';
import { rivalBlurb, robotTagline } from '../i18n/names';
import { t } from '../i18n';

export { isUsable };
export type { FighterId };

// Qué robots se pueden elegir y cómo es cada uno: Brick, Speedy y Titan, los rivales que ya
// venciste y tus combinaciones guardadas.

/**
 * match = 1 y 2 jugadores (todo rival vencido) · tour = torneo (solo rivales completos) ·
 * workshop = taller (los incompletos se ven con lo que ya tienes).
 */
export type Where = 'match' | 'tour' | 'workshop';

export function roster(p: Progress, where: Where): FighterId[] {
  const rivals = RIVAL_IDS.filter((id) => (where === 'tour' ? isUsable(p, id) : partsOf(p, id) > 0));
  return [...ROBOT_ORDER, ...rivals, ...p.saved.map((c) => `c:${c.id}` as const)];
}

/** Los robots de los dos jugadores; después de un Battle Royale quedaban tres o cuatro guardados. */
export function duelPicks(picks: readonly FighterId[], rosters: [FighterId[], FighterId[]]): [FighterId, FighterId] {
  const pick = (i: 0 | 1): FighterId => (rosters[i].includes(picks[i]) ? picks[i] : i === 0 ? 'brick' : 'titan');
  return [pick(0), pick(1)];
}

/** Casillas que ya tienes de ese robot (de un rival incompleto, solo las ganadas). */
export function ownedSlots(p: Progress, id: FighterId): Slot[] {
  if (!(RIVAL_IDS as FighterId[]).includes(id)) return [...SLOTS];
  return DROPS[id as RivalId].slice(0, partsOf(p, id as RivalId));
}

/** Con qué piezas pelea: lo armado en el taller; un rival incompleto, como venía. */
export function fighterBuild(p: Progress, id: FighterId): Build {
  const combo = comboOf(p, id);
  if (combo) return combo.build;
  const source = id as keyof typeof CATALOG;
  if (!PART_SOURCES.includes(source)) return stockBuild('brick');
  return isUsable(p, source) ? p.builds[source] : rivalStock(source as RivalId);
}

/** El rival tal como lo enfrentas en el torneo. */
export function rivalStock(id: RivalId): Build {
  return stockBuild(id, !!rivalOf(id).blades);
}

const rivalOf = (id: FighterId) => RIVALS.find((r) => r.id === id)!;

export function fighterName(p: Progress, id: FighterId): string {
  const combo = comboOf(p, id);
  if (combo) return combo.name;
  const source = id as keyof typeof CATALOG;
  return isOriginal(source) ? ROBOTS[source].name : rivalOf(id).name;
}

export function fighterTagline(p: Progress, id: FighterId): string {
  if (comboOf(p, id)) return t('fighter.yours');
  const source = id as keyof typeof CATALOG;
  const build = fighterBuild(p, id);
  if ([build.carcasa, build.motores, build.llantas, build.cuchilla].some((s) => s !== source)) return t('fighter.built');
  return isOriginal(source) ? robotTagline(source) : rivalBlurb(rivalOf(id).id);
}

/** La pintura solo se guarda en Brick, Speedy, Titan y las combinaciones. */
export function fighterPaint(p: Progress, id: FighterId): PaintId {
  return comboOf(p, id)?.paint ?? (p.paints as Record<string, PaintId>)[id] ?? 'original';
}
