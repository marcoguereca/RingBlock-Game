import { CATALOG, sideCharge, type PartSource, type SideSource, type Slot } from '../data/parts';
import { t } from '../i18n';

// Qué hace cada pieza, en palabras. Las barras muestran cuánto; esto, lo que las barras no dicen.

const times = (n: number) => `×${Number(n.toFixed(2))}`;
const charge = (n: number | undefined) => (n === undefined || n === 1 ? [] : [t(n > 1 ? 'desc.slowCharge' : 'desc.fastCharge')]);

export function describePart(source: SideSource, slot: Slot): string {
  const kit = CATALOG[source as PartSource]; // las de estreno solo pasan por la última rama
  let out: string[] = [];
  if (slot === 'carcasa') {
    const w = kit.chassis.weight;
    out = [t(w < 1 ? 'desc.light' : w > 1 ? 'desc.heavy' : 'desc.medium')];
  } else if (slot === 'motores') {
    const { power, force = 1 } = kit.motors;
    out = [t('desc.speed', { n: times(power) }), ...(force === 1 ? [] : [t('desc.push', { n: times(force) })]), ...charge(kit.motors.charge)];
  } else if (slot === 'llantas') {
    const { steps, grip, noSlide, wind, dash } = kit.wheels;
    if (steps) out.push(t(steps < 0 ? 'desc.rollFaster' : 'desc.rollSlower'));
    if (grip === 'alto') out.push(t('desc.gripHigh'));
    if (grip === 'bajo') out.push(t('desc.gripLow'));
    if (noSlide) out.push(t('desc.noSlide'));
    if (wind && grip !== 'alto') out.push(t(wind >= 2 ? 'desc.windDouble' : 'desc.windMore'));
    out.push(...charge(kit.wheels.charge));
    if (dash) out.push(t('desc.dashShort'));
    if (!out.length) out.push(t('desc.normalWheels'));
  } else if (slot === 'cuchilla') {
    const { force, chargeMaxTicks, reach } = kit.shovel;
    const speed = chargeMaxTicks <= 20 ? 'desc.chargeVeryFast' : chargeMaxTicks <= 26 ? 'desc.chargeFast' : chargeMaxTicks <= 31 ? 'desc.chargeSlow' : 'desc.chargeVerySlow';
    out = [t('desc.push', { n: times(force) }), t(speed), t('desc.reach', { n: reach })];
  } else {
    out = [t('desc.sideWidth'), t('desc.sideCharge', { n: Math.round(((sideCharge(source) ?? 1) - 1) * 100) })];
  }
  const text = out.join(' · ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
