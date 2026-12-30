// Opciones del jugador, guardadas en el navegador (localStorage) con número de versión.
// Si el guardado falta o está dañado, se usan los valores por defecto sin romper el juego.

export type Quality = 'alta' | 'media' | 'baja';
export type LanguageSetting = 'auto' | 'es' | 'en';

export interface Settings {
  /** 0–100 */
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  quality: Quality;
  reducedMotion: boolean;
  showFps: boolean;
  /** 'auto' = según el idioma del aparato. */
  language: LanguageSetting;
  /** Mandar datos de uso. Viene encendido. */
  usage: boolean;
}

export const SETTINGS_KEY = 'ringblock.settings';
export const SETTINGS_VERSION = 1;

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  masterVolume: 80,
  sfxVolume: 80,
  musicVolume: 60,
  quality: 'alta',
  reducedMotion: false,
  showFps: false,
  language: 'auto',
  usage: true,
};

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const QUALITIES: readonly Quality[] = ['alta', 'media', 'baja'];
const LANGUAGES: readonly LanguageSetting[] = ['auto', 'es', 'en'];

function volume(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : fallback;
}

/** Limpia cualquier objeto y devuelve opciones válidas (lo que falte o sobre se ignora). */
export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    masterVolume: volume(r.masterVolume, d.masterVolume),
    sfxVolume: volume(r.sfxVolume, d.sfxVolume),
    musicVolume: volume(r.musicVolume, d.musicVolume),
    quality: QUALITIES.includes(r.quality as Quality) ? (r.quality as Quality) : d.quality,
    reducedMotion: typeof r.reducedMotion === 'boolean' ? r.reducedMotion : d.reducedMotion,
    showFps: typeof r.showFps === 'boolean' ? r.showFps : d.showFps,
    language: LANGUAGES.includes(r.language as LanguageSetting) ? (r.language as LanguageSetting) : d.language,
    usage: typeof r.usage === 'boolean' ? r.usage : d.usage,
  };
}

/** «Valores por defecto». Quien apagó los datos de uso no los vuelve a encender sin querer. */
export function resetSettings(current: Settings, languageLocked: boolean): Settings {
  // En plena pelea el idioma no se toca: cambiarlo recarga la página.
  return { ...DEFAULT_SETTINGS, usage: current.usage, language: languageLocked ? current.language : DEFAULT_SETTINGS.language };
}

export function loadSettings(storage: StorageLike | null): Settings {
  try {
    const text = storage?.getItem(SETTINGS_KEY);
    if (!text) return { ...DEFAULT_SETTINGS };
    const data = JSON.parse(text) as { version?: unknown; settings?: unknown };
    // Versión 1 es la única por ahora. Versiones futuras se convertirán aquí.
    if (data?.version !== SETTINGS_VERSION) return sanitizeSettings(data?.settings);
    return sanitizeSettings(data.settings);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** La casilla guardada: otra pestaña pudo cambiarla. Si no se puede leer, se queda como estaba aquí. */
export function storedUsage(storage: Pick<Storage, 'getItem'> | null, current: boolean): boolean {
  try {
    const usage = (JSON.parse(storage?.getItem(SETTINGS_KEY) ?? 'null') as { settings?: { usage?: unknown } } | null)?.settings?.usage;
    return typeof usage === 'boolean' ? usage : current;
  } catch {
    return current;
  }
}

export function saveSettings(storage: StorageLike | null, settings: Settings): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ version: SETTINGS_VERSION, settings: sanitizeSettings(settings) }));
    return true;
  } catch {
    // Sin espacio o modo privado: el juego sigue con las opciones en memoria.
    return false;
  }
}

// Si no se puede guardar, el idioma elegido viaja en la dirección para sobrevivir a la recarga.
const LANGUAGE_PARAM = 'idioma';

/** Las opciones al abrir el juego: lo guardado y, si la dirección trae un idioma, ese. */
export function startSettings(storage: StorageLike | null, search: string): Settings {
  const settings = loadSettings(storage);
  const forced = new URLSearchParams(search).get(LANGUAGE_PARAM) as LanguageSetting;
  return LANGUAGES.includes(forced) ? { ...settings, language: forced } : settings;
}

/** La dirección a la que recargar al cambiar de idioma. */
export function languageReloadUrl(href: string, language: LanguageSetting, saved: boolean): string {
  const url = new URL(href);
  if (saved) url.searchParams.delete(LANGUAGE_PARAM);
  else url.searchParams.set(LANGUAGE_PARAM, language);
  return url.href;
}

/** localStorage si el navegador lo permite. */
export function browserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
