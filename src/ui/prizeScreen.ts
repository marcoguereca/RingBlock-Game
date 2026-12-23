// El premio al ganar en el torneo: la pieza sale con un brillo detrás, luego dice cuál es y al
// cerrar queda la pantalla de siempre (revancha o siguiente rival).

/** Tiempo sin cerrar: para no saltarse el premio con la tecla que se venía apretando. */
const GUARD_MS = 900;

export class PrizeScreen {
  private readonly panel: HTMLElement;
  private shownAt = 0;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.open || !['Enter', 'Space', 'Escape'].includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) this.skip();
  };

  constructor(private readonly root: Document) {
    this.panel = root.getElementById('prize')!;
    this.panel.querySelector('button')!.addEventListener('click', () => this.skip());
    window.addEventListener('keydown', this.onKey);
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  show(prize: { image: string; title: string; sub: string; still: boolean }): void {
    const img = this.panel.querySelector('img')!;
    img.src = prize.image;
    img.hidden = !prize.image;
    this.panel.querySelector('h2')!.textContent = prize.title;
    this.panel.querySelector('.prize-sub')!.textContent = prize.sub;
    this.panel.classList.toggle('still', prize.still);
    this.panel.hidden = false;
    this.root.body.classList.add('prize-open');
    this.shownAt = performance.now();
  }

  close(): void {
    this.panel.hidden = true;
    this.root.body.classList.remove('prize-open');
  }

  private skip(): void {
    if (performance.now() - this.shownAt >= GUARD_MS) this.close();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
