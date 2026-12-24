import type { AiLevelId } from '../data/ai';
import type { Country, EnvironmentId } from '../data/environments';
import type { PaintId } from '../data/paints';
import { isOriginal, type PartSource, type RivalId, type Slot } from '../data/parts';
import { ROBOTS, type RobotId } from '../data/robots';
import type { StationId } from '../render/islandView';
import { t, type TextKey } from '.';
import { es } from './texts';

// Los nombres de lo que hay en los datos (lugares, piezas, pinturas...), en el idioma actual.
// Los nombres de rivales y de Brick, Speedy y Titan no se traducen: siguen en los datos.

/** "¡Gana Koi!". La computadora sin nombre tiene su propia frase, para no tocar las mayúsculas de un nombre. */
export function winTitle(who: string, computer: boolean): string {
  return computer ? t('hud.winsCpu') : t('hud.wins', { who });
}

/** Para claves que no siempre existen (un lugar sin peligro no tiene aviso). */
const optional = (key: string): string | undefined => (key in es ? t(key as TextKey) : undefined);

export const envName = (id: EnvironmentId) => t(`env.${id}.name`);
export const envTip = (id: EnvironmentId) => optional(`env.${id}.tip`);
export const phaseName = (id: Country) => t(`phase.${id}`);
export const rivalBlurb = (id: RivalId) => t(`rival.${id}.blurb`);
export const paintName = (id: PaintId) => t(`paint.${id}`);
export const slotName = (slot: Slot, short = false) => t(short ? `slot.${slot}.short` : `slot.${slot}`);
export const partName = (source: PartSource, slot: Slot): string | undefined =>
  isOriginal(source) ? ROBOTS[source].name : optional(`part.${source}.${slot}`);
export const robotTagline = (id: RobotId) => t(`robot.${id}.tagline`);
export const levelName = (id: AiLevelId) => t(`level.${id}`);
export const stationName = (id: StationId) => t(`station.${id}`);
