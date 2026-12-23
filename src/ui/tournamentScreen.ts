import { PAINTS, paintSwatch } from '../data/paints';
import { ROBOTS } from '../data/robots';
import { ENVIRONMENTS } from '../data/environments';
import { RIVALS } from '../data/tournament';
import { isChampion, type Progress } from '../save/progress';

// Tarjeta del torneo (etapa 8): acompaña a la cadena de islitas. Muestra el rival elegido, su
// premio y el botón para pelear. ← y → (o A y D) cambian de islita; Enter pelea; Esc vuelve al taller.

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export class TournamentScreen {
  private readonly overlay: HTMLElement;
  private progress: Progress | null = null;
  private index = 0;
  private readonly onKey = (e: KeyboardEvent) => {
    // Sin revisar defaultPrevented: el teclado de la pelea marca flechas, A, D, F y L como suyas.
    if (!this.visible || e.repeat) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    const code = e.code;
    if (code === 'Escape') this.onBack();
    else if (code === 'ArrowLeft' || code === 'KeyA') this.select(this.index - 1);
    else if (code === 'ArrowRight' || code === 'KeyD') this.select(this.index + 1);
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF' || code === 'KeyL') this.fight();
    else return;
    e.preventDefault();
  };

  constructor(
    private readonly root: Document,
    private readonly onPick: (index: number) => void,
    private readonly onBack: () => void,
    /** Avisa qué islita quedó elegida, para resaltarla en 3D. */
    private readonly onSelect: (index: number) => void,
  ) {
    this.overlay = root.getElementById('tournament')!;
    root.getElementById('tour-back')!.addEventListener('click', () => this.onBack());
    root.getElementById('tour-prev')!.addEventListener('click', () => this.select(this.index - 1));
    root.getElementById('tour-next')!.addEventListener('click', () => this.select(this.index + 1));
    root.getElementById('tour-fight')!.addEventListener('click', () => this.fight());
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.overlay.hidden;
  }

  get selected(): number {
    return this.index;
  }

  show(progress: Progress, modeName: string, focusIndex = progress.beaten): void {
    this.progress = progress;
    this.root.getElementById('tour-title')!.textContent = `Torneo · ${modeName}`;
    this.root.getElementById('tour-progress')!.textContent = isChampion(progress) ? '¡Campeón!' : `${progress.beaten} de ${RIVALS.length} vencidos`;
    this.overlay.hidden = false;
    this.select(Math.min(focusIndex, progress.beaten, RIVALS.length - 1));
    (this.root.getElementById('tour-fight') as HTMLButtonElement).focus();
  }

  /** Elige una islita (las bloqueadas se pueden ver, pero no pelear). */
  select(index: number): void {
    const p = this.progress;
    if (!p) return;
    this.index = Math.max(0, Math.min(RIVALS.length - 1, index));
    const i = this.index;
    const r = RIVALS[i];
    const state = i < p.beaten ? 'beaten' : i === p.beaten ? 'current' : 'locked';
    const known = state !== 'locked';
    const place = r.comingSoon ? `${r.comingSoon} (pronto; hoy en el mar)` : ENVIRONMENTS[r.environment].name;
    const $ = (id: string) => this.root.getElementById(id)!;
    $('tour-num').textContent = `Rival ${i + 1} de ${RIVALS.length}${state === 'beaten' ? ' · ✓ Vencido' : state === 'current' ? ' · Te toca' : ''}`;
    $('tour-name').textContent = known ? r.name : '???';
    $('tour-desc').textContent = known
      ? `${ROBOTS[r.robot].name} · ${place} · ${r.blurb}`
      : `Escondido en la niebla · ${place} · Vence al rival anterior.`;
    const sw = paintSwatch(r.robot, r.paint);
    $('tour-prize').innerHTML = known
      ? `<i class="sw" style="--m:${hex(sw.main)};--a:${hex(sw.accent)}"></i>${state === 'beaten' ? 'Ganaste' : 'Premio'}: pintura ${PAINTS[r.paint].name}`
      : '';
    const fight = $('tour-fight') as HTMLButtonElement;
    fight.disabled = !known;
    fight.firstChild!.textContent = state === 'beaten' ? 'Repetir ' : '¡Pelear! ';
    ($('tour-prev') as HTMLButtonElement).disabled = i === 0;
    ($('tour-next') as HTMLButtonElement).disabled = i === RIVALS.length - 1;
    this.overlay.dataset.state = state;
    this.onSelect(i);
  }

  /** Pelear contra la islita elegida (si no está bloqueada). */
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
