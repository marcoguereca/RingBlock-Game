// Pantalla de bienvenida: el título y los botones sobre la animación.

export class IntroScreen {
  private readonly el: HTMLElement;
  private readonly title: HTMLElement;
  private readonly soundButton: HTMLButtonElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (this.el.hidden || e.repeat) return;
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'Escape') return;
    if (e.target === this.soundButton && e.code !== 'Escape') return; // Enter sobre "Con sonido"
    e.preventDefault(); // que el mismo Enter no entre a la estación del taller
    this.onPlay();
  };

  constructor(
    root: Document,
    private readonly onPlay: () => void,
    onSound: () => void,
  ) {
    this.el = root.getElementById('intro')!;
    this.title = root.getElementById('intro-title')!;
    this.soundButton = root.getElementById('intro-sound') as HTMLButtonElement;
    root.getElementById('intro-play')!.addEventListener('click', onPlay);
    this.soundButton.addEventListener('click', () => {
      this.soundButton.hidden = true; // ya hay sonido
      onSound();
    });
    window.addEventListener('keydown', this.onKey);
  }

  show(): void {
    this.el.hidden = false;
    this.title.classList.remove('on');
  }

  hide(): void {
    this.el.hidden = true;
  }

  /** El título entra cuando los robots ya están en el ring. */
  revealTitle(): void {
    this.title.classList.add('on');
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
