import { describe, expect, it } from 'vitest';
import { knobOffset, stickDir } from '../../src/input/stick';

// dx y dy van en radios de la palanca: 1 = en la orilla. Hacia abajo, dy es positivo.
describe('palanca del celular (joystick)', () => {
  it('cerca del centro no mueve', () => {
    expect(stickDir(0.1, -0.1, null)).toBeNull();
    expect(stickDir(0, 0, 'up')).toBeNull();
  });

  it('toma la dirección hacia la que más se inclina', () => {
    expect(stickDir(0.9, 0.2, null)).toBe('right');
    expect(stickDir(-0.8, 0.3, null)).toBe('left');
    expect(stickDir(0.2, -0.9, null)).toBe('up');
    expect(stickDir(-0.1, 0.6, null)).toBe('down');
  });

  it('en la diagonal no brinca de una dirección a otra', () => {
    expect(stickDir(0.6, -0.65, 'right')).toBe('right');
    expect(stickDir(0.65, -0.6, 'up')).toBe('up');
    expect(stickDir(0.3, -0.8, 'right')).toBe('up');
  });

  it('la perilla sigue al dedo pero no se sale de la base', () => {
    expect(knobOffset(0.5, -0.25)).toEqual({ x: 0.5, y: -0.25 });
    const far = knobOffset(3, 4);
    expect(far.x).toBeCloseTo(0.6);
    expect(far.y).toBeCloseTo(0.8);
  });
});
