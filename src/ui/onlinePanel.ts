// Panel de la estación «2 jugadores»: en línea o en este teclado.

export class OnlinePanel {
  private readonly panel: HTMLElement;
  private readonly net: HTMLButtonElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.code !== 'Escape' || e.defaultPrevented) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    e.preventDefault();
    this.onBack();
  };

  constructor(
    private readonly root: Document,
    onNet: () => void,
    onLocal: () => void,
    private readonly onBack: () => void,
  ) {
    this.panel = root.getElementById('online')!;
    this.net = root.getElementById('online-net') as HTMLButtonElement;
    this.net.addEventListener('click', onNet);
    root.getElementById('online-local')!.addEventListener('click', onLocal);
    root.getElementById('online-back')!.addEventListener('click', () => this.onBack());
    // Clic fuera del panel: regresa al estadio.
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.onBack();
    });
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.panel.hidden;
  }

  show(title: string): void {
    this.root.getElementById('online-title')!.textContent = title;
    this.panel.hidden = false;
    this.net.focus();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
