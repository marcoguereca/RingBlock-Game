import { isSkinPaint, PAINT_ORDER, paintSwatch, type PaintId } from '../data/paints';
import { showChosen } from './fit';
import type { RobotId } from '../data/robots';
import { isOriginal, stockBuild, withSides, type Build } from '../data/parts';
import type { FighterId } from '../save/progress';
import { barLabels, barValues } from './robotBars';
import { paintName } from '../i18n/names';
import { t } from '../i18n';

// Pantalla para elegir robot: cada jugador cambia con sus flechas y confirma con su botón de
// embestida. También se puede usar el mouse o el dedo.

const KEYS = [
  { prev: 'KeyA', next: 'KeyD', ready: 'KeyF', paintPrev: 'KeyW', paintNext: 'KeyS', blades: 'KeyC' },
  { prev: 'ArrowLeft', next: 'ArrowRight', ready: 'KeyL', paintPrev: 'ArrowUp', paintNext: 'ArrowDown', blades: 'KeyK' },
];

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Pintura de cada robot, por jugador. */
export type RobotPaints = Record<RobotId, PaintId>;

/** Lo que la tarjeta enseña del robot elegido. */
export interface FighterInfo {
  name: string;
  tagline: string;
  /** Piezas con las que pelea, antes del botón de cuchillas. */
  build: Build;
  /** Pintura fija de los que no son Brick, Speedy ni Titan. */
  paint: PaintId;
}

/** null = como viene ese robot. */
export type BladeChoice = boolean | null;

export interface SelectOptions {
  picks: FighterId[];
  /** Robots que puede elegir cada jugador. */
  rosters: [FighterId[], FighterId[]];
  /** Pintura guardada de Brick, Speedy y Titan, para el jugador 1 y el 2. */
  paints: [RobotPaints, RobotPaints];
  /** Pinturas ganadas en el torneo (las demás se ven bloqueadas). */
  unlocked: PaintId[];
  /** null = 2 jugadores; si no, el nombre que se ve en la tarjeta de la computadora. */
  cpuLabel: string | null;
  /** Rival del torneo: su robot no se puede cambiar. */
  rival?: { name: string; tagline: string; boost: boolean };
  /** Una sola persona: no se ve la segunda tarjeta (Battle Royale contra la computadora). */
  solo?: boolean;
  /** Renglón de abajo, en vez del de siempre. */
  hint?: string;
  /** Cuchillas elegidas y quién puede cambiarlas. */
  blades: BladeChoice[];
  canBlades: boolean[];
  info(player: number, id: FighterId): FighterInfo;
}

export type SelectResult = (picks: FighterId[], paints: PaintId[], blades: BladeChoice[]) => void;

export class SelectScreen {
  private readonly panel: HTMLElement;
  private readonly cards: HTMLElement[];
  private ready = [false, false];
  /** Contra la computadora: la tarjeta 2 es su robot (lo elige el jugador, siempre "listo"). */
  private cpu = false;
  private solo = false;
  private rival: SelectOptions['rival'];
  private paints: [RobotPaints, RobotPaints] = [
    { brick: 'original', speedy: 'original', titan: 'original' },
    { brick: 'original', speedy: 'original', titan: 'original' },
  ];
  private unlocked: PaintId[] = ['original'];
  private picks: FighterId[] = [];
  private rosters: SelectOptions['rosters'] = [[], []];
  private blades: BladeChoice[] = [null, null];
  private canBlades = [false, false];
  private info: SelectOptions['info'] = () => ({ name: '', tagline: '', build: stockBuild('brick'), paint: 'original' });
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.repeat) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    if (e.code === 'Escape') {
      if (!e.defaultPrevented) this.onBack();
      return;
    }
    if (e.code === 'Enter') {
      if (e.defaultPrevented) return; // el mismo Enter que abrió esta pantalla
      e.preventDefault();
      this.ready = [true, true];
      this.paint();
      this.check();
      return;
    }
    KEYS.forEach((k, p) => {
      if (e.code === k.prev) this.cycle(p, -1);
      else if (e.code === k.next) this.cycle(p, 1);
      else if (e.code === k.ready) this.toggleReady(p);
      else if (e.code === k.blades) this.toggleBlades(p);
      else if (e.code === k.paintPrev || e.code === k.paintNext) {
        e.preventDefault();
        this.cyclePaint(p, e.code === k.paintNext ? 1 : -1);
      }
    });
  };

  constructor(
    private readonly root: Document,
    private readonly onChange: SelectResult,
    private readonly onDone: SelectResult,
    private readonly onBack: () => void,
  ) {
    this.panel = root.getElementById('select')!;
    this.cards = [0, 1].map((p) => root.getElementById(`pick-${p}`)!);
    this.cards.forEach((card, p) => {
      card.querySelector('.prev')!.addEventListener('click', () => this.cycle(p, -1));
      card.querySelector('.next')!.addEventListener('click', () => this.cycle(p, 1));
      card.querySelector('.ready')!.addEventListener('click', () => this.toggleReady(p));
      const bars = card.querySelector('.bars')!;
      bars.innerHTML = barLabels().map((label) => `<div class="bar"><span>${label}</span><i><b></b></i></div>`).join('');
      bars.insertAdjacentHTML('beforebegin', `<p class="blade-note" hidden>${t('select.upgraded')}</p><button type="button" class="blades ico-swords" aria-pressed="false"></button>`);
      card.querySelector('.blades')!.addEventListener('click', () => this.toggleBlades(p));
      const paints = card.querySelector('.paints')!;
      paints.innerHTML = PAINT_ORDER.map((id) => `<button type="button" data-paint="${id}" aria-pressed="false"><i class="sw"></i></button>`).join('');
      paints.insertAdjacentHTML('afterend', '<span class="paint-name" aria-live="polite"></span>');
      paints.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-paint]');
        if (btn && !btn.disabled) this.setPaint(p, btn.dataset.paint as PaintId);
      });
    });
    root.getElementById('select-back')!.addEventListener('click', () => this.onBack());
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.panel.hidden;
  }

  show(opts: SelectOptions): void {
    this.picks = opts.picks.slice();
    this.paints = [{ ...opts.paints[0] }, { ...opts.paints[1] }];
    this.unlocked = opts.unlocked.slice();
    this.rosters = opts.rosters;
    this.blades = opts.blades.slice();
    this.canBlades = opts.canBlades.slice();
    this.info = opts.info;
    this.solo = !!opts.solo;
    this.cpu = this.solo || opts.cpuLabel !== null;
    this.rival = this.cpu ? opts.rival : undefined;
    this.ready = [false, this.cpu];
    const card = this.cards[1];
    card.hidden = this.solo;
    card.classList.toggle('cpu', this.cpu);
    card.classList.toggle('rival', !!this.rival);
    card.querySelector('.who')!.textContent = opts.cpuLabel ?? t('seat.player', { n: 2 });
    card.querySelector('.hint-text')!.innerHTML = this.rival
      ? t('select.rivalHint')
      : this.cpu
        ? t('select.cpuHint')
        : t('select.keys.2');
    this.root.getElementById('select-hint-text')!.textContent = opts.hint
      ? opts.hint
      : this.rival
      ? t('select.hint.rival')
      : this.cpu
        ? t('select.hint.cpu')
        : t('select.hint');
    this.panel.hidden = false;
    this.paint();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  private paintOf(p: number): PaintId {
    const id = this.picks[p];
    return isOriginal(id as RobotId) ? this.paints[p][id as RobotId] : this.info(p, id).paint;
  }

  private result(send: SelectResult): void {
    send(this.picks.slice(), [this.paintOf(0), this.paintOf(1)], this.blades.slice());
  }

  private cycle(p: number, delta: number): void {
    if (this.ready[p] && !(this.cpu && p === 1)) return; // confirmado: primero hay que quitar "listo"
    if ((this.rival || this.solo) && p === 1) return;
    const list = this.rosters[p];
    const i = list.indexOf(this.picks[p]);
    this.picks[p] = list[(Math.max(0, i) + delta + list.length) % list.length];
    this.paint();
    this.result(this.onChange);
  }

  private toggleBlades(p: number): void {
    if (!this.canBlades[p] || (this.solo && p === 1) || (this.ready[p] && !(this.cpu && p === 1))) return;
    this.blades[p] = !withSides(this.info(p, this.picks[p]).build, this.blades[p]).laterales;
    this.paint();
    this.result(this.onChange);
  }

  private cyclePaint(p: number, delta: number): void {
    if ((this.cpu && p === 1) || !isOriginal(this.picks[p] as RobotId)) return;
    const list = this.unlocked;
    const i = list.indexOf(this.paintOf(p));
    this.setPaint(p, list[(Math.max(0, i) + delta + list.length) % list.length]);
  }

  private setPaint(p: number, paint: PaintId): void {
    if (this.cpu && p === 1) return;
    const robot = this.picks[p] as RobotId;
    if (this.ready[p] || !isOriginal(robot) || !this.unlocked.includes(paint)) return;
    if (this.paints[p][robot] === paint) return;
    this.paints[p][robot] = paint;
    this.paint();
    this.result(this.onChange);
  }

  private toggleReady(p: number): void {
    if (this.cpu && p === 1) return;
    this.ready[p] = !this.ready[p];
    this.paint();
    this.check();
  }

  private check(): void {
    if (this.ready.every(Boolean)) this.result(this.onDone);
  }

  private paint(): void {
    this.cards.forEach((card, p) => {
      const id = this.picks[p];
      const info = this.info(p, id);
      const rival = p === 1 ? this.rival : undefined;
      const build = withSides(info.build, this.blades[p]);
      card.querySelector('.name')!.textContent = rival?.name ?? info.name;
      card.querySelector('.tagline')!.textContent = rival?.tagline ?? info.tagline;
      const boost = !!rival?.boost;
      card.querySelector<HTMLElement>('.blade-note')!.hidden = !boost;
      const toggle = card.querySelector<HTMLButtonElement>('.blades')!;
      const blades = !!build.laterales;
      toggle.innerHTML = `${t(blades ? 'select.sidesOn' : 'select.sidesOff')} <kbd>${p === 0 ? 'C' : 'K'}</kbd>`;
      toggle.setAttribute('aria-pressed', String(blades));
      toggle.hidden = !!rival && !blades;
      toggle.disabled = !this.canBlades[p];
      toggle.title = this.canBlades[p] ? '' : t(rival ? 'select.sidesRival' : 'select.sidesLocked');
      const bars = barValues(build, boost);
      card.querySelectorAll<HTMLElement>('.bar b').forEach((el, i) => {
        el.style.transform = `scaleX(${bars[i].toFixed(3)})`;
      });
      const original = isOriginal(id as RobotId);
      card.classList.toggle('no-paint', !original);
      const robot: RobotId = original ? (id as RobotId) : 'brick';
      const chosen = this.paintOf(p);
      card.querySelectorAll<HTMLButtonElement>('.paints button').forEach((b) => {
        const id = b.dataset.paint as PaintId;
        const open = this.unlocked.includes(id);
        const sw = paintSwatch(robot, id);
        b.disabled = !open;
        b.hidden = !open && isSkinPaint(id);
        b.title = open ? paintName(id) : t('paint.locked');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(id === chosen));
        const i = b.querySelector<HTMLElement>('.sw')!;
        i.style.setProperty('--m', hex(sw.main));
        i.style.setProperty('--a', hex(sw.accent));
      });
      showChosen(card.querySelector<HTMLElement>('.paints')!);
      card.querySelector('.paint-name')!.textContent = rival || !original ? '' : t('paint.label', { paint: paintName(chosen) });
      const btn = card.querySelector<HTMLButtonElement>('.ready')!;
      card.classList.toggle('is-ready', this.ready[p]);
      btn.setAttribute('aria-pressed', String(this.ready[p]));
      btn.firstChild!.textContent = `${t(this.ready[p] ? 'select.readyDone' : 'select.readyWord')} `;
    });
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
