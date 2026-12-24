import { describe, expect, it } from 'vitest';
import { FACTS, factFor } from '../../src/i18n/facts';

describe('datos de minisumo', () => {
  it('hay al menos 30, en los dos idiomas y cortos', () => {
    expect(FACTS.length).toBeGreaterThanOrEqual(30);
    for (const f of FACTS) {
      for (const text of [f.es, f.en]) {
        expect(text.length).toBeGreaterThan(10);
        expect(text.length).toBeLessThanOrEqual(120);
      }
      expect(f.es).not.toBe(f.en);
    }
    expect(new Set(FACTS.map((f) => f.es)).size).toBe(FACTS.length);
  });

  it('el mismo día sale el mismo, y cada día uno distinto', () => {
    expect(factFor('2027-01-05', 'es')).toBe(factFor('2027-01-05', 'es'));
    const week = Array.from({ length: 30 }, (_, i) => factFor(`2027-03-${String(i + 1).padStart(2, '0')}`, 'en'));
    expect(new Set(week).size).toBe(30);
  });
});
