import { CATALOG, type PartSource, type Slot } from '../data/parts';

// Qué hace cada pieza, en palabras. Las barras muestran cuánto; esto, lo que las barras no dicen.

const times = (n: number) => `×${Number(n.toFixed(2))}`;
const charge = (n: number | undefined) => (n === undefined || n === 1 ? [] : [n > 1 ? 'carga más lenta' : 'carga más rápida']);

export function describePart(source: PartSource, slot: Slot): string {
  const kit = CATALOG[source];
  let out: string[] = [];
  if (slot === 'carcasa') {
    const w = kit.chassis.weight;
    out = [w < 1 ? 'Ligera: rueda más rápido y es fácil de empujar' : w > 1 ? 'Pesada: cuesta empujarla y rueda más lento' : 'Peso medio'];
  } else if (slot === 'motores') {
    const { power, force = 1 } = kit.motors;
    out = [`Velocidad ${times(power)}`, ...(force === 1 ? [] : [`empuje ${times(force)}`]), ...charge(kit.motors.charge)];
  } else if (slot === 'llantas') {
    const { steps, grip, noSlide, wind, dash } = kit.wheels;
    if (steps) out.push(steps < 0 ? 'Ruedan más rápido' : 'Ruedan más lento');
    if (grip === 'alto') out.push('agarre alto: no resbalan, el viento no las mueve y cuesta empujarlas');
    if (grip === 'bajo') out.push('agarre bajo: es más fácil empujarlas');
    if (noSlide) out.push('no resbalan en hielo ni lluvia');
    if (wind && grip !== 'alto') out.push(wind >= 2 ? 'el viento las mueve el doble' : 'el viento las mueve más');
    out.push(...charge(kit.wheels.charge));
    if (dash) out.push('embisten 1 casilla menos');
    if (!out.length) out.push('Normales: agarre medio');
  } else if (slot === 'cuchilla') {
    const { force, chargeMaxTicks, reach } = kit.shovel;
    out = [`Empuje ${times(force)}`, chargeMaxTicks <= 20 ? 'carga muy rápida' : chargeMaxTicks <= 26 ? 'carga rápida' : chargeMaxTicks <= 31 ? 'carga lenta' : 'carga muy lenta', `embiste hasta ${reach} casillas`];
  } else {
    out = ['Pegan en 3 casillas de ancho', `cargas ${Math.round(((kit.side ?? 1) - 1) * 100)} % más lento`];
  }
  const text = out.join(' · ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
