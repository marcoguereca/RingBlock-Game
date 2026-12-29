import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, languageReloadUrl, loadSettings, resetSettings, sanitizeSettings, saveSettings, startSettings, storedUsage } from '../../src/save/settings';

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

describe('datos de uso', () => {
  it('vienen encendidos y apagarlos se respeta', () => {
    expect(sanitizeSettings({}).usage).toBe(true);
    expect(sanitizeSettings({ usage: false }).usage).toBe(false);
  });

  it('«Valores por defecto» no vuelve a encender lo que la persona apagó', () => {
    expect(resetSettings({ ...DEFAULT_SETTINGS, usage: false, masterVolume: 10 }, false)).toEqual({ ...DEFAULT_SETTINGS, usage: false });
  });

  it('la casilla se vuelve a leer del guardado, por si cambió en otra pestaña', () => {
    const s = memoryStorage();
    saveSettings(s, { ...DEFAULT_SETTINGS, usage: false });
    expect(storedUsage(s, true)).toBe(false);
    saveSettings(s, DEFAULT_SETTINGS);
    expect(storedUsage(s, false)).toBe(true);
  });

  it.each([undefined, '{no es json', 'null', '{"version":1}', '{"version":1,"settings":{"usage":"no"}}'])('si no se puede leer, la casilla se queda como estaba: %s', (raw) => {
    const s = memoryStorage(raw === undefined ? {} : { [SETTINGS_KEY]: raw });
    expect([storedUsage(s, true), storedUsage(s, false)]).toEqual([true, false]);
  });

  it('sin guardado, o si falla, tampoco cambia', () => {
    expect(storedUsage(null, false)).toBe(false);
    expect(storedUsage({ getItem: () => { throw new Error('bloqueado'); } }, false)).toBe(false);
  });

  it('en plena pelea «Valores por defecto» deja el idioma como está', () => {
    expect(resetSettings({ ...DEFAULT_SETTINGS, language: 'en' }, true).language).toBe('en');
    expect(resetSettings({ ...DEFAULT_SETTINGS, language: 'en' }, false).language).toBe('auto');
  });
});

describe('idioma cuando el navegador no deja guardar', () => {
  const blocked = {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };

  it('guardar avisa si no se pudo', () => {
    expect(saveSettings(memoryStorage(), DEFAULT_SETTINGS)).toBe(true);
    expect(saveSettings(blocked, DEFAULT_SETTINGS)).toBe(false);
    expect(saveSettings(null, DEFAULT_SETTINGS)).toBe(false);
  });

  it('el idioma viaja en la dirección y manda al cargar', () => {
    const url = languageReloadUrl('https://juego.example/?tactil=1', 'en', false);
    expect(url).toBe('https://juego.example/?tactil=1&idioma=en');
    expect(startSettings(blocked, new URL(url).search).language).toBe('en');
  });

  it('si sí se guardó, la dirección queda limpia y manda lo guardado', () => {
    expect(languageReloadUrl('https://juego.example/?idioma=en', 'es', true)).toBe('https://juego.example/');
  });

  it('un valor raro en la dirección se ignora', () => {
    expect(startSettings(memoryStorage(), '?idioma=fr')).toEqual(DEFAULT_SETTINGS);
    expect(startSettings(memoryStorage(), '')).toEqual(DEFAULT_SETTINGS);
  });
});
