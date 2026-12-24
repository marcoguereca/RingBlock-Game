import { t } from '../i18n';

// La tienda del torneo: arriba la skin y cuánto llevas; a la derecha el camino de retos.

export interface ShopRow {
  state: 'done' | 'now' | 'lock';
  goal: string;
  /** "para obtener la" o "ya es tuya la". */
  lead: string;
  piece: string;
  /** Qué mejora y qué empeora, o null si solo cambia cómo se ve. */
  fx: [string, string?] | null;
  /** Dibujo de la meta (CSS url) y de la pieza (CSS url o colores de la pintura). */
  icon: string;
  gift: ShopArt;
  wins: number;
  total: number;
}

export type ShopArt = { img: string } | { main: string; accent: string };

export interface ShopScreenView {
  skin: string;
  next: string;
  slots: { label: string; art: ShopArt; on: boolean }[];
  count: string;
  ratio: number;
  rows: ShopRow[];
  banner: string | null;
  full: boolean;
  robot: string;
  wear: { label: string; disabled: boolean } | null;
  mood: 'on' | 'off' | 'sad';
}

export interface ShopActions {
  back(): void;
  play(row: number): void;
  daily(): void;
  full(on: boolean): void;
  wear(): void;
  pick(step: number): void;
}

export class ShopPanel {
  private readonly panel: HTMLElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || !this.root.getElementById('settings')!.hidden) return;
    if (e.code === 'Escape') {
      if (e.defaultPrevented) return;
      this.actions.back();
    } else if (!this.root.getElementById('controls-panel')!.hidden) return;
    else if (e.code === 'ArrowLeft') this.actions.pick(-1);
    else if (e.code === 'ArrowRight') this.actions.pick(1);
    else return;
    e.preventDefault();
  };

  constructor(
    private readonly root: Document,
    private readonly actions: ShopActions,
  ) {
    this.panel = this.el('shop');
    this.el('shop-back').addEventListener('click', () => actions.back());
    this.el('shop-tab-day').addEventListener('click', () => actions.daily());
    this.el('shop-mine').addEventListener('click', () => actions.full(false));
    this.el('shop-full').addEventListener('click', () => actions.full(true));
    this.el('shop-wear').addEventListener('click', () => actions.wear());
    this.el('shop-prev').addEventListener('click', () => actions.pick(-1));
    this.el('shop-next-robot').addEventListener('click', () => actions.pick(1));
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.panel.hidden;
  }

  show(view: ShopScreenView): void {
    this.el('shop-skin').textContent = view.skin;
    this.el('shop-next-skin').textContent = view.next;
    this.el('shop-count').textContent = view.count;
    (this.el('shop-fill') as HTMLElement).style.width = `${Math.round(view.ratio * 100)}%`;
    this.el('shop-slots').replaceChildren(
      ...view.slots.map((slot) => {
        const li = this.make('li', slot.on ? 'on' : '');
        li.setAttribute('aria-label', slot.label);
        li.title = slot.label;
        li.append(this.art(slot.art));
        return li;
      }),
    );
    const banner = this.el('shop-banner');
    banner.textContent = view.banner ?? '';
    banner.hidden = !view.banner;
    this.el('shop-mine').setAttribute('aria-pressed', String(!view.full));
    this.el('shop-full').setAttribute('aria-pressed', String(view.full));
    this.el('shop-robot').textContent = view.robot;
    const wear = this.el('shop-wear') as HTMLButtonElement;
    wear.hidden = !view.wear;
    wear.textContent = view.wear?.label ?? '';
    wear.disabled = !!view.wear?.disabled;
    this.el('shop-tab-day').dataset.mood = view.mood;
    this.el('shop-rows').replaceChildren(...view.rows.map((row, i) => this.row(row, i)));
    const opening = this.panel.hidden;
    this.panel.hidden = false;
    if (opening) (this.panel.querySelector('.shop-play') as HTMLElement | null)?.focus();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }

  private row(row: ShopRow, index: number): HTMLElement {
    const li = this.make('li', 'shop-row');
    li.dataset.state = row.state;

    const node = this.make('span', 'node');
    const goal = this.make('i', 'goal');
    goal.style.backgroundImage = row.state === 'done' ? 'var(--px-check)' : row.icon;
    node.append(goal);

    const mid = this.make('span', 'mid');
    const title = this.make('b');
    title.textContent = row.goal;
    const why = this.make('span', 'why');
    const mark = this.make('mark');
    mark.textContent = row.piece;
    why.append(`${row.lead} `, mark);
    mid.append(title, why);
    if (row.state === 'now') {
      if (row.fx) {
        const stats = this.make('span', 'stats');
        const up = this.make('i', 'up');
        up.textContent = `+ ${row.fx[0]}`;
        stats.append(up);
        // Las laterales solo mejoran la carga: no hay nada que restar.
        if (row.fx[1]) {
          const down = this.make('i', 'down');
          down.textContent = `- ${row.fx[1]}`;
          stats.append(down);
        }
        mid.append(stats);
      }
      const go = this.make('span', 'go');
      const button = this.make('button', 'shop-play') as HTMLButtonElement;
      button.type = 'button';
      button.textContent = t('shop.play');
      button.addEventListener('click', () => this.actions.play(index));
      const pips = this.make('span', 'pips');
      for (let n = 0; n < row.total; n++) pips.append(this.make('i', n < row.wins ? 'on' : ''));
      const label = this.make('em');
      label.textContent = t('shop.progress', { n: row.wins, total: row.total });
      go.append(button, pips, label);
      mid.append(go);
    }

    const gift = this.make('span', 'gift');
    gift.append(this.art(row.gift));
    if (row.state === 'lock') gift.append(this.make('i', 'ico-lock'));
    li.append(node, mid, this.make('span', 'arrow'), gift);
    return li;
  }

  private art(art: ShopArt): HTMLElement {
    if ('img' in art) {
      const img = this.root.createElement('img');
      img.src = art.img;
      img.alt = '';
      return img;
    }
    const swatch = this.make('i', 'sw');
    swatch.style.setProperty('--m', art.main);
    swatch.style.setProperty('--a', art.accent);
    return swatch;
  }

  private make(tag: string, className = ''): HTMLElement {
    const el = this.root.createElement(tag);
    if (className) el.className = className;
    return el;
  }

  private el(id: string): HTMLElement {
    return this.root.getElementById(id)!;
  }
}
