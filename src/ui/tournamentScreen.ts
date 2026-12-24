import { paintSwatch } from '../data/paints';
import { DROPS } from '../data/parts';
import { PHASES, phaseOf, phaseRivals, RIVALS, type Phase } from '../data/tournament';
import { isChampion, isPhaseOpen, phaseBeaten, type Progress, partsOf } from '../save/progress';
import { envName, paintName, partName, phaseName, rivalBlurb, slotName } from '../i18n/names';
import { t } from '../i18n';

// Tarjeta del torneo (etapa 8; fases desde la 11): acompaña al mapa del país. Arriba, pestañas de
// los países (México se abre al vencer al último de Japón). Abajo, el rival elegido, su premio y el
// botón para pelear. ← y → (o A y D) cambian de rival; ↑ y ↓ (o W y S) cambian de país; Enter pelea;
// Esc vuelve al taller. Los índices de rival son los de RIVALS (una sola fila para todos los países).

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export class TournamentScreen {
  private readonly overlay: HTMLElement;
  private progress: Progress | null = null;
  private index = 0;
  private phase: Phase = PHASES[0];
  private readonly tabs = new Map<string, HTMLButtonElement>();
  private readonly onKey = (e: KeyboardEvent) => {
    // Sin revisar defaultPrevented: el teclado de la pelea marca flechas, A, D, F y L como suyas.
    if (!this.visible || e.repeat) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    const code = e.code;
    if (code === 'Escape') this.onBack();
    else if (code === 'ArrowLeft' || code === 'KeyA') this.select(this.index - 1);
    else if (code === 'ArrowRight' || code === 'KeyD') this.select(this.index + 1);
    else if (code === 'ArrowUp' || code === 'KeyW') this.stepPhase(-1);
    else if (code === 'ArrowDown' || code === 'KeyS') this.stepPhase(1);
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF' || code === 'KeyL') this.fight();
    else return;
    e.preventDefault();
  };

  constructor(
    private readonly root: Document,
    private readonly onPick: (index: number) => void,
    private readonly onBack: () => void,
    /** Avisa qué rival quedó elegido (índice en RIVALS), para resaltarlo en 3D. */
    private readonly onSelect: (index: number) => void,
    /** Avisa que cambió el país, para dibujar su mapa. */
    private readonly onPhase: (phase: Phase) => void,
  ) {
    this.overlay = root.getElementById('tournament')!;
    root.getElementById('tour-back')!.addEventListener('click', () => this.onBack());
    root.getElementById('tour-prev')!.addEventListener('click', () => this.select(this.index - 1));
    root.getElementById('tour-next')!.addEventListener('click', () => this.select(this.index + 1));
    root.getElementById('tour-fight')!.addEventListener('click', () => this.fight());
    const bar = root.getElementById('tour-phases')!;
    for (const ph of PHASES) {
      const b = root.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.phase = ph.id;
      b.addEventListener('click', () => this.openPhase(ph));
      bar.append(b);
      this.tabs.set(ph.id, b);
    }
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.overlay.hidden;
  }

  get selected(): number {
    return this.index;
  }

  get currentPhase(): Phase {
    return this.phase;
  }

  /** `focusIndex` = rival a enfocar (índice en RIVALS); su país es el que se muestra. */
  show(progress: Progress, modeName: string, focusIndex = progress.beaten): void {
    this.progress = progress;
    this.root.getElementById('tour-title')!.textContent = t('tour.title', { rules: modeName });
    this.overlay.hidden = false;
    const focus = Math.min(focusIndex, progress.beaten, RIVALS.length - 1);
    this.setPhase(phaseOf(focus), focus);
    (this.root.getElementById('tour-fight') as HTMLButtonElement).focus();
  }

  /** Cambia de país (si ya está abierto) y enfoca a su rival que sigue. */
  openPhase(phase: Phase): void {
    const p = this.progress;
    if (!p || !isPhaseOpen(p, phase) || phase === this.phase) return;
    const list = phaseRivals(phase);
    this.setPhase(phase, Math.min(p.beaten, list[list.length - 1]));
  }

  private stepPhase(delta: number): void {
    const i = PHASES.indexOf(this.phase) + delta;
    if (i >= 0 && i < PHASES.length) this.openPhase(PHASES[i]);
  }

  private setPhase(phase: Phase, focus: number): void {
    const p = this.progress!;
    this.phase = phase;
    for (const ph of PHASES) {
      const b = this.tabs.get(ph.id)!;
      const open = isPhaseOpen(p, ph);
      b.textContent = phaseName(ph.id);
      b.classList.toggle('ico-lock', !open);
      b.disabled = !open;
      b.title = open ? '' : t('tour.locked', { rival: RIVALS[ph.from - 1].name });
      b.setAttribute('aria-selected', String(ph === phase));
      b.classList.toggle('on', ph === phase);
    }
    const done = phaseBeaten(p, phase);
    const list = phaseRivals(phase);
    this.root.getElementById('tour-progress')!.textContent = isChampion(p)
      ? t('tour.champion')
      : done >= phase.planned
        ? t('tour.phaseChampion', { phase: phaseName(phase.id) })
        : t('tour.beaten', { done, total: phase.planned });
    this.onPhase(phase);
    this.select(Math.max(list[0], Math.min(focus, list[list.length - 1])));
  }

  /** Elige un rival del país actual (los bloqueados se pueden ver, pero no pelear). */
  select(index: number): void {
    const p = this.progress;
    if (!p) return;
    const list = phaseRivals(this.phase);
    this.index = Math.max(list[0], Math.min(list[list.length - 1], index));
    const i = this.index;
    const r = RIVALS[i];
    const state = i < p.beaten ? 'beaten' : i === p.beaten ? 'current' : 'locked';
    const known = state !== 'locked';
    const place = envName(r.environment);
    const $ = (id: string) => this.root.getElementById(id)!;
    const n = i - this.phase.from + 1;
    $('tour-num').textContent = t('tour.num', { phase: phaseName(this.phase.id), n, total: this.phase.planned }) +
      (state === 'beaten' ? t('tour.numBeaten') : state === 'current' ? t('tour.numCurrent') : '');
    $('tour-name').textContent = known ? r.name : '???';
    $('tour-desc').textContent = known
      ? `${place} · ${rivalBlurb(r.id)}`
      : t('tour.hidden', { place });
    const sw = paintSwatch('speedy', r.paint);
    const drops = DROPS[r.id];
    const slot = drops[partsOf(p, r.id)];
    const piece = slot ? t('part.label', { slot: slotName(slot), name: partName(r.id, slot)! }) : null;
    const count = t('tour.pieces', { n: partsOf(p, r.id), total: drops.length });
    const prize =
      state === 'beaten'
        ? piece
          ? t('tour.again', { piece, count })
          : t('tour.haveAll', { n: drops.length })
        : piece
          ? t('tour.prize', { piece, paint: paintName(r.paint) })
          : t('tour.prizePaint', { paint: paintName(r.paint) });
    $('tour-prize').innerHTML = known ? `<i class="sw" style="--m:${hex(sw.main)};--a:${hex(sw.accent)}"></i>${prize}` : '';
    const fight = $('tour-fight') as HTMLButtonElement;
    fight.disabled = !known;
    fight.firstChild!.textContent = `${t(state === 'beaten' ? 'tour.repeat' : 'tour.fightWord')} `;
    ($('tour-prev') as HTMLButtonElement).disabled = i === list[0];
    ($('tour-next') as HTMLButtonElement).disabled = i === list[list.length - 1];
    this.overlay.dataset.state = state;
    this.onSelect(i);
  }

  /** Pelear contra el rival elegido (si no está bloqueado). */
  fight(): void {
    if (this.progress && this.index <= this.progress.beaten) this.onPick(this.index);
  }

  hide(): void {
    this.overlay.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
