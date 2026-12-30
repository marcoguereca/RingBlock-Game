import { boxMaker, prism, std } from './kit';
import { STEEL } from './nuevos/shared';
import { ARM, bladeProfile, HINGE, HingedBlades, LENGTH, lipProfile } from './parts';

/**
 * Cuchillas «Estreno», el regalo del tutorial. La hoja es del color principal del robot que las lleva;
 * el filo y la estrella son de acero claro para que se distingan en robots negros.
 */
export function starterBlades(color: number): HingedBlades {
  return new HingedBlades(HINGE, (s, g) => {
    const y0 = -HINGE.y;
    const blade = std(color, { roughness: 0.5 });
    const steel = std(STEEL, { metalness: 0.35, roughness: 0.4 });
    const box = boxMaker(g);
    const middle = s * (ARM + LENGTH / 2);
    prism(g, bladeProfile(0.11, y0), LENGTH, blade, middle);
    prism(g, lipProfile(y0), LENGTH, steel, middle);
    box(ARM + 0.14, 0.065, 0.045, blade, s * ((ARM + 0.14) / 2), -0.055, 0.175);
    // Tapas claras en las puntas y una estrella de bloques sobre la hoja.
    box(0.035, 0.12, 0.17, steel, s * (ARM + LENGTH - 0.018), y0 + 0.065, 0.285);
    box(0.17, 0.035, 0.05, steel, middle, y0 + 0.122, 0.25);
    box(0.05, 0.035, 0.15, steel, middle, y0 + 0.123, 0.25);
  });
}
