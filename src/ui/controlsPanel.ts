// Botón con forma de control: abre y cierra el panel de controles. Avisa cuando cambia
// para que el juego se pause mientras está abierto.

export class ControlsPanel {
  private readonly button: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly close: HTMLButtonElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape' && this.isOpen) {
      e.preventDefault(); // que la misma tecla no abra también la pausa
      this.setOpen(false);
    }
  };

  constructor(root: Document, private readonly onChange: (open: boolean) => void, onTutorial: () => void) {
    this.button = root.getElementById('controls-button') as HTMLButtonElement;
    this.panel = root.getElementById('controls-panel')!;
    this.close = root.getElementById('controls-close') as HTMLButtonElement;
    this.button.addEventListener('click', () => this.setOpen(!this.isOpen));
    this.close.addEventListener('click', () => this.setOpen(false));
    root.getElementById('tutorial-again')!.addEventListener('click', () => {
      this.setOpen(false);
      onTutorial();
    });
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.setOpen(false);
    });
    window.addEventListener('keydown', this.onKey);
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  setOpen(open: boolean): void {
    this.panel.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
    (open ? this.close : this.button).focus();
    this.onChange(open);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
