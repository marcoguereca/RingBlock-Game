import './styles.css';
import { Game } from './game/Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) throw new Error('Falta el elemento #game-canvas.');

// iPhone ignora "sin zoom" en la etiqueta viewport: se bloquea a mano el pellizco (el doble toque ya
// lo evita `touch-action: manipulation` en styles.css).
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
const game = new Game(canvas);
game.start();

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
