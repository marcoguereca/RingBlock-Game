import './styles.css';
import { Game } from './game/Game';
import { applyTexts, resolveLang, setLang } from './i18n';
import { browserStorage, loadSettings } from './save/settings';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) throw new Error('Falta el elemento #game-canvas.');

// iPhone ignora "sin zoom" en la etiqueta viewport: se bloquea a mano el pellizco (el doble toque ya
// lo evita `touch-action: manipulation` en styles.css).
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// El idioma se fija antes de crear el juego.
const lang = resolveLang(loadSettings(browserStorage()).language, navigator.language);
setLang(lang);
document.documentElement.lang = lang;
applyTexts(document);
const game = new Game(canvas);
game.start();

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
