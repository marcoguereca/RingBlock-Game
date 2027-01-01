// Pantalla de bienvenida: el título y "Jugar" sobre la animación, que arranca sola al cargar.

export class IntroScreen {
  private readonly el: HTMLElement;
  private readonly title: HTMLElement;
  private readonly playButton: HTMLButtonElement;
  /** ¿Se está apretando "Jugar"? Entonces el jugador ya se va: no hay que repetir la animación. */
  pressingPlay = false;
  private readonly onKey = (e: KeyboardEvent) => {
    if (this.el.hidden || e.repeat) return;
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'Escape') return;
    e.preventDefault(); // que el mismo Enter no entre a la estación del taller
    this.onPlay();
  };

  constructor(
    root: Document,
    private readonly onPlay: () => void,
  ) {
    this.el = root.getElementById('intro')!;
    this.title = root.getElementById('intro-title')!;
    this.playButton = root.getElementById('intro-play') as HTMLButtonElement;
    this.playButton.addEventListener('click', onPlay);
    this.playButton.addEventListener('pointerdown', () => (this.pressingPlay = true));
    window.addEventListener('keydown', this.onKey);
  }

  show(): void {
    this.el.hidden = false;
    this.pressingPlay = false;
    this.title.classList.remove('on');
    this.playButton.focus();
  }

  hide(): void {
    this.el.hidden = true;
  }

  /** El título entra enseguida: quien llega por primera vez sabe qué juego es antes de «Jugar». */
  revealTitle(): void {
    this.title.classList.add('on');
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
