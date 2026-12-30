import './styles.css';
import './theme.css';
import { Game } from './game/Game';
import { applyTexts, resolveLang, setLang } from './i18n';
import { browserStorage, startSettings } from './save/settings';
import { installPixelIcons } from './ui/pixelIcons';
import { installVoxelIcons } from './render/voxelIcons';
import { loadGameAnalytics } from './metrics/gameAnalytics';
import { Metrics } from './metrics/metrics';
import { arrivalOf, canMeasure, placeOf } from './metrics/rules';
import { version } from '../package.json';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) throw new Error('Falta el elemento #game-canvas.');

// iPhone ignora "sin zoom" en la etiqueta viewport: se bloquea a mano el pellizco (el doble toque ya
// lo evita `touch-action: manipulation` en styles.css).
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// El idioma se fija antes de crear el juego.
const settings = startSettings(browserStorage(), window.location.search);
const lang = resolveLang(settings.language, navigator.language);
setLang(lang);
document.documentElement.lang = lang;
applyTexts(document);
installPixelIcons(document.documentElement);
installVoxelIcons(document.documentElement);

/** El guardado del navegador, solo si de verdad deja escribir. */
function writableStorage(): Storage | null {
  try {
    const probe = 'ringblock.prueba';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Abierto como aplicación instalada (`standalone` es de iPhone). */
const installed =
  ['standalone', 'fullscreen'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches) ||
  (navigator as { standalone?: boolean }).standalone === true;
const key = import.meta.env.VITE_GA_KEY ?? '';
const secret = import.meta.env.VITE_GA_SECRET ?? '';
const storage = writableStorage();
// Antes que el juego: lo que pase mientras abre queda en espera.
const metrics = new Metrics({
  allowed: canMeasure({
    key,
    secret,
    storage: storage !== null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    optedOut: (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true || navigator.doNotTrack === '1',
  }),
  on: settings.usage,
  arrival: arrivalOf(window.location.search, document.referrer, window.location.host),
  storage,
  load: loadGameAnalytics(key, secret, version, placeOf(window.location.hostname, installed)),
});
window.addEventListener('error', (e) => {
  // Sin `error` es un aviso del navegador o un fallo de otro sitio: no dice nada y gastaría los lugares.
  if (e.error != null) metrics.error(e.error);
});
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason != null) metrics.error(e.reason);
});

// Los letreros 3D se dibujan una sola vez: esperan a las letras del juego, pero no más de 2 segundos.
const letters = Promise.all(['italic 900 40px "Rumble Titular"', '800 40px "Rumble Texto"'].map((f) => document.fonts.load(f)));
const wait = new Promise((done) => window.setTimeout(done, 2000));
let game: Game | null = null;
void Promise.race([letters, wait])
  .catch(() => undefined)
  .then(() => {
    // El paquete se baja cuando el juego ya se puede usar. Se programa antes de crearlo: si el juego
    // falla al abrir, lo que sigue no corre y el fallo (llega como promesa rechazada) no se mandaría.
    setTimeout(() => void metrics.start(), 1000);
    game = new Game(canvas, metrics);
    game.start();
    metrics.track('carga', Math.round(performance.now() / 100) / 10);
    // Abierto en otra pestaña sin verlo todavía: ese rato no es de juego.
    if (document.visibilityState === 'hidden') metrics.hidden();
  });

if (import.meta.hot) {
  import.meta.hot.dispose(() => game?.dispose());
}
