// Pantalla de bienvenida. Los navegadores no dejan sonar nada hasta que se toque algo, así que
// primero espera un toque o una tecla ("Toca para empezar"); con eso arranca la animación, ya con
// sonido, y aparece "Jugar".

/** Teclas que el navegador no cuenta como "tocar la página" (no encienden el sonido). */
const SILENT_KEYS = /^(Escape|Tab|Shift|Control|Alt|Meta|CapsLock|F\d+)/;

export class IntroScreen {
  private readonly el: HTMLElement;
  private readonly title: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly playButton: HTMLButtonElement;
  private isWaiting = false;
  private readonly onKey = (e: KeyboardEvent) => {
    if (this.el.hidden || e.repeat) return;
    if (this.isWaiting) {
      if (SILENT_KEYS.test(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      this.begin();
      return;
    }
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'Escape') return;
    e.preventDefault(); // que el mismo Enter no entre a la estación del taller
    this.onPlay();
  };

  constructor(
    root: Document,
    private readonly onPlay: () => void,
    private readonly onStart: () => void,
  ) {
    this.el = root.getElementById('intro')!;
    this.title = root.getElementById('intro-title')!;
    this.startButton = root.getElementById('intro-start') as HTMLButtonElement;
    this.playButton = root.getElementById('intro-play') as HTMLButtonElement;
    // Antes de empezar, un toque en cualquier parte de la pantalla sirve.
    this.el.addEventListener('click', () => {
      if (this.isWaiting) this.begin();
    });
    this.playButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onPlay();
    });
    window.addEventListener('keydown', this.onKey);
  }

  /** ¿Sigue esperando el primer toque? Mientras, la animación está detenida en el cielo. */
  get waiting(): boolean {
    return this.isWaiting;
  }

  show(): void {
    this.el.hidden = false;
    this.title.classList.remove('on');
    this.setWaiting(true);
    this.startButton.focus();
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

  private begin(): void {
    this.setWaiting(false);
    this.playButton.focus();
    this.onStart();
  }

  private setWaiting(waiting: boolean): void {
    this.isWaiting = waiting;
    this.el.classList.toggle('waiting', waiting);
    this.startButton.hidden = !waiting;
    this.playButton.hidden = waiting;
  }
}
