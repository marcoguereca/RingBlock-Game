import { describe, expect, it } from 'vitest';
import { fitZoom, MIN_ZOOM } from '../../src/ui/fit';

describe('ajustar ventanas a la pantalla', () => {
  it('lo que ya cabe no se toca', () => {
    expect(fitZoom(460, 240, 836, 324)).toBe(1);
  });

  it('lo alto se encoge hasta caber', () => {
    const z = fitZoom(300, 400, 643, 296);
    expect(400 * z).toBeLessThanOrEqual(296);
    expect(z).toBeGreaterThan(0.7);
  });

  it('también lo ancho', () => {
    expect(fitZoom(600, 100, 450, 700)).toBe(0.75);
  });

  it('no se hace tan chico que no se pueda leer', () => {
    expect(fitZoom(400, 2000, 600, 300)).toBe(MIN_ZOOM);
  });

  it('una ventana escondida (mide cero) se queda igual', () => {
    expect(fitZoom(0, 0, 600, 300)).toBe(1);
  });
});
