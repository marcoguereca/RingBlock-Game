import './styles.css';
import './theme.css';
import { Game } from './game/Game';
import { applyTexts, resolveLang, setLang } from './i18n';
import { browserStorage, startSettings } from './save/settings';
import { installPixelIcons } from './ui/pixelIcons';
import { installVoxelIcons } from './render/voxelIcons';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) throw new Error('Falta el elemento #game-canvas.');

// iPhone ignora "sin zoom" en la etiqueta viewport: se bloquea a mano el pellizco (el doble toque ya
// lo evita `touch-action: manipulation` en styles.css).
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// El idioma se fija antes de crear el juego.
const lang = resolveLang(startSettings(browserStorage(), window.location.search).language, navigator.language);
setLang(lang);
document.documentElement.lang = lang;
applyTexts(document);
installPixelIcons(document.documentElement);
installVoxelIcons(document.documentElement);

// Los letreros 3D se dibujan una sola vez: esperan a las letras del juego, pero no más de 2 segundos.
const letters = Promise.all(['italic 900 40px "Rumble Titular"', '800 40px "Rumble Texto"'].map((f) => document.fonts.load(f)));
const wait = new Promise((done) => window.setTimeout(done, 2000));
let game: Game | null = null;
void Promise.race([letters, wait])
  .catch(() => undefined)
  .then(() => {
    game = new Game(canvas);
    game.start();
  });

if (import.meta.hot) {
  import.meta.hot.dispose(() => game?.dispose());
}
