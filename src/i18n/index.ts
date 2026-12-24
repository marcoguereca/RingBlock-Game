import type { LanguageSetting } from '../save/settings';
import { en, es } from './texts';

// Idioma del juego. Se fija una vez al cargar (main.ts); cambiarlo recarga la página.
// No llamar a t() al cargar un módulo: solo dentro de funciones.

export type Lang = 'es' | 'en';
export type TextKey = keyof typeof es;

let lang: Lang = 'es';

/** Lo elegido en Configuración; en automático, español si el aparato está en español y si no, inglés. */
export function resolveLang(setting: LanguageSetting, navLang: string | undefined): Lang {
  if (setting !== 'auto') return setting;
  return navLang?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function setLang(next: Lang): void {
  lang = next;
}

export function getLang(): Lang {
  return lang;
}

/** El texto de esa clave, con sus variables puestas en una sola pasada (lo que escribe el jugador queda tal cual). */
export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  const text = (lang === 'es' ? es : en)[key];
  return text.replace(/\{(\w+)\}/g, (found, name: string) => (Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : found));
}

/** Pone los textos en los elementos marcados con data-i18n y data-i18n-attr="atributo:clave;…". */
export function applyTexts(root: ParentNode): void {
  // Los textos son propios (nunca del jugador) y algunos llevan <kbd> o <b>.
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) el.innerHTML = t(el.dataset.i18n as TextKey);
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr!.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr.trim(), t(key.trim() as TextKey));
    }
  }
}
