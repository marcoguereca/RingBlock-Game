import { describe, expect, it } from 'vitest';
import { resolveLang, setLang, t, type TextKey } from '../../src/i18n';
import { en, es } from '../../src/i18n/texts';
import { sanitizeSettings } from '../../src/save/settings';

describe('idiomas', () => {
  it('elige el idioma', () => {
    expect(resolveLang('auto', 'es-MX')).toBe('es');
    expect(resolveLang('auto', 'en-US')).toBe('en');
    expect(resolveLang('auto', 'fr-FR')).toBe('en');
    expect(resolveLang('auto', undefined)).toBe('en');
    expect(resolveLang('es', 'en-US')).toBe('es');
  });

  it('un guardado de la 1.4.1 queda en automático y conserva lo demás', () => {
    const s = sanitizeSettings({ masterVolume: 30, quality: 'baja' });
    expect([s.language, s.masterVolume, s.quality]).toEqual(['auto', 30, 'baja']);
    expect(sanitizeSettings({ language: 'fr' }).language).toBe('auto');
    expect(sanitizeSettings({ language: 'en' }).language).toBe('en');
  });

  it('los dos idiomas están completos y con las mismas variables', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(es) as TextKey[]) {
      expect(es[k], k).not.toBe('');
      expect(en[k], k).not.toBe('');
      expect(vars(en[k]), k).toEqual(vars(es[k]));
    }
  });

  it('cambia de idioma', () => {
    setLang('en');
    expect(t('settings.language.auto')).toBe('Automatic');
    setLang('es');
    expect(t('settings.language.auto')).toBe('Automático');
  });

  it('lo que escribe el jugador se ve tal cual', () => {
    setLang('es');
    expect(t('workshop.saved', { name: '{n}<b>$&' })).toContain('{n}<b>$&');
  });
});
