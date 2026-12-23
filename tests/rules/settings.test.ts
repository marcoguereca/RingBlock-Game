import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings } from '../../src/save/settings';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('opciones guardadas', () => {
  it('sin guardado usa los valores por defecto', () => {
    expect(loadSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('guarda con versión y se lee igual', () => {
    const s = memoryStorage();
    const mine = { ...DEFAULT_SETTINGS, masterVolume: 30, quality: 'baja' as const, showFps: true };
    saveSettings(s, mine);
    expect(JSON.parse(s.data[SETTINGS_KEY]).version).toBe(1);
    expect(loadSettings(s)).toEqual(mine);
  });

  it('un guardado dañado no rompe el juego', () => {
    expect(loadSettings(memoryStorage({ [SETTINGS_KEY]: '{no es json' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('valores fuera de rango o raros se corrigen', () => {
    const s = memoryStorage({
      [SETTINGS_KEY]: JSON.stringify({ version: 1, settings: { masterVolume: 250, sfxVolume: -4, quality: 'ultra', showFps: 'sí' } }),
    });
    const r = loadSettings(s);
    expect(r.masterVolume).toBe(100);
    expect(r.sfxVolume).toBe(0);
    expect(r.quality).toBe(DEFAULT_SETTINGS.quality);
    expect(r.showFps).toBe(DEFAULT_SETTINGS.showFps);
  });
});
