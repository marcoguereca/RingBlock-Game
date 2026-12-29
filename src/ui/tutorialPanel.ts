import { t } from '../i18n';

// El globo del tutorial: qué hacer, el botón «Seguir», «Saltar» y el aro que resalta lo que toca. Mientras
// está abierto, los toques y teclas que no sean lo pedido no llegan al juego.

/** Dónde poner el aro, en pixeles de la pantalla. */
export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Bubble {
  /** Letras grandes arriba del texto. */
  title?: string;
  text: string;
  /** «2 / 3» en las lecciones que se repiten. */
  count?: string;
  /** Lleva botón «Seguir». */
  next?: boolean;
  /** Otro nombre para ese botón; también sirve tocar lo resaltado. */
  nextText?: string;
  /** Elemento resaltado. */
  target?: string;
  /** Resaltado que no es un elemento de la página (una estación del estadio). */
  spot?: () => Spot | null;
  /** Hay que tocar el elemento resaltado (y es lo único que responde). */
  press?: boolean;
  /** Pelea: pasan los controles del robot y la pausa. */
  fight?: boolean;
  /** Oscurece lo demás. */
  dim?: boolean;
  /** Lugar fijo del globo, cuando el automático taparía lo que se explica. */
  at?: 'top' | 'bottom' | 'right';
  /** Solo «Saltar», para no estorbar durante la pelea. */
  small?: boolean;
  /** Último paso: «Ahora no» en vez de «Saltar». */
  last?: boolean;
}

/** Ventanas que se pueden usar encima del tutorial. */
const OVERLAYS = '#pause, #settings, #controls-panel, #prize';
const PAD = 8;

export class TutorialPanel {
  private readonly root: HTMLElement;
  private readonly box: HTMLElement;
  private readonly title: HTMLElement;
  private readonly text: HTMLElement;
  private readonly count: HTMLElement;
  private readonly nextButton: HTMLButtonElement;
  private readonly skipButton: HTMLButtonElement;
  private readonly ring: HTMLElement;
  private now: Bubble | null = null;
  private readonly guard = (e: Event) => {
    if (!this.now || this.allowsPointer(e.target as Element)) return;
    e.stopImmediatePropagation();
    if (e.type === 'click') e.preventDefault();
  };
  private readonly onClick = (e: MouseEvent) => {
    const { now } = this;
    if (!now?.press || !(e.target as Element).closest?.(now.target!)) return;
    this.onPress();
  };
  private readonly onKey = (e: KeyboardEvent) => {
    const { now } = this;
    if (!now || this.overlayOpen()) return;
    const enter = e.code === 'Enter' || e.code === 'Space';
    const focused = document.activeElement;
    const mine = !!focused && (this.root.contains(focused) || (!!now.press && !!focused.closest(now.target!)));
    if (!enter && !mine && now.fight) return; // controles del robot y pausa
    if (now.fight && !['Tab', 'Enter', 'Space'].includes(e.code)) return;
    e.stopImmediatePropagation();
    if (!enter) return;
    // Dejar apretado Enter no se salta los globos.
    if (e.repeat) e.preventDefault();
    else if (!mine) {
      e.preventDefault();
      if (now.next) this.onNext();
    }
  };

  constructor(
    doc: Document,
    private readonly onNext: () => void,
    private readonly onSkip: () => void,
    /** Se tocó lo resaltado; el toque sigue su camino normal. */
    private readonly onPress: () => void,
  ) {
    const el = <T extends HTMLElement>(id: string) => doc.getElementById(id) as T;
    this.root = el('tutorial');
    this.box = el('tut-box');
    this.title = el('tut-title');
    this.text = el('tut-text');
    this.count = el('tut-count');
    this.nextButton = el('tut-next');
    this.skipButton = el('tut-skip');
    this.ring = el('tut-ring');
    this.nextButton.addEventListener('click', () => this.onNext());
    this.ring.addEventListener('click', () => this.onNext());
    this.skipButton.addEventListener('click', () => this.onSkip());
    for (const type of ['pointerdown', 'pointerup', 'click'] as const) window.addEventListener(type, this.guard, true);
    window.addEventListener('click', this.onClick, true);
    window.addEventListener('keydown', this.onKey, true);
  }

  show(b: Bubble): void {
    const focus = !this.now || this.now.text !== b.text;
    this.now = b;
    this.root.hidden = false;
    // Los textos son propios y algunos llevan <kbd> o <b>.
    if (focus) this.text.innerHTML = b.text;
    this.count.textContent = b.count ?? '';
    this.title.textContent = b.title ?? '';
    this.nextButton.hidden = !b.next;
    this.nextButton.textContent = b.nextText ?? t('tut.next');
    this.ring.classList.toggle('enter', !!b.nextText);
    this.box.classList.toggle('small', !!b.small);
    this.skipButton.textContent = t(b.last ? 'tut.later' : 'tut.skip');
    if (focus) {
      const target = b.press ? document.querySelector<HTMLElement>(b.target!) : null;
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (target) target.focus({ preventScroll: true });
      else if (b.next) this.nextButton.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur();
    }
    this.place();
  }

  hide(): void {
    this.now = null;
    this.root.hidden = true;
  }

  /** Cada cuadro: el aro sigue a lo que resalta y el globo se pone del lado contrario. */
  place(): void {
    const { now } = this;
    if (!now) return;
    const spot = now.spot?.() ?? (now.target ? rectOf(now.target) : null);
    this.ring.hidden = !spot;
    this.ring.classList.toggle('dim', !!now.dim);
    if (spot) Object.assign(this.ring.style, { left: `${spot.x - PAD}px`, top: `${spot.y - PAD}px`, width: `${spot.w + 2 * PAD}px`, height: `${spot.h + 2 * PAD}px` });
    const { innerWidth: w, innerHeight: h } = window;
    const low = now.at ? now.at !== 'top' : !now.fight && !(spot && spot.y + spot.h / 2 > h / 2);
    this.box.classList.toggle('low', low);
    this.box.classList.toggle('right', now.at === 'right');
    // Un panel resaltado a la derecha: el globo se va a la izquierda para no taparlo.
    this.box.classList.toggle('aside', !now.fight && !now.spot && !!spot && spot.x > w * 0.5 && spot.w < w * 0.48);
  }

  private overlayOpen(): boolean {
    return [...document.querySelectorAll<HTMLElement>(OVERLAYS)].some((o) => !o.hidden);
  }

  private allowsPointer(at: Element): boolean {
    if (!at.closest) return false;
    if (this.root.contains(at) || at.closest(OVERLAYS)) return true;
    if (this.now!.fight && at.closest('#touch-controls, #pause-button')) return true;
    return !!this.now!.press && !!at.closest(this.now!.target!);
  }

  dispose(): void {
    for (const type of ['pointerdown', 'pointerup', 'click'] as const) window.removeEventListener(type, this.guard, true);
    window.removeEventListener('click', this.onClick, true);
    window.removeEventListener('keydown', this.onKey, true);
  }
}

function rectOf(selector: string): Spot | null {
  const r = document.querySelector(selector)?.getBoundingClientRect();
  return r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
}
