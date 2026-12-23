import { PAINTS, paintSwatch } from '../data/paints';
import { ROBOTS } from '../data/robots';
import { RIVALS } from '../data/tournament';
import { isChampion, type Progress } from '../save/progress';

// Pantalla del torneo (versión 1.0: lista sencilla; en la 1.1 serán islitas). Muestra los 5
// rivales: vencidos (se pueden repetir), el que sigue y los bloqueados.

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export class TournamentScreen {
  private readonly overlay: HTMLElement;
  private readonly list: HTMLElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.code !== 'Escape' || e.defaultPrevented) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    e.preventDefault();
    this.onBack();
  };

  constructor(
    private readonly root: Document,
    private readonly onPick: (index: number) => void,
    private readonly onBack: () => void,
  ) {
    this.overlay = root.getElementById('tournament')!;
    this.list = root.getElementById('tour-list')!;
    root.getElementById('tour-back')!.addEventListener('click', () => this.onBack());
    this.list.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-rival]');
      if (btn && !btn.disabled) this.onPick(Number(btn.dataset.rival));
    });
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.overlay.hidden;
  }

  show(progress: Progress, modeName: string, focusIndex = progress.beaten): void {
    const champ = isChampion(progress);
    this.root.getElementById('tour-title')!.textContent = `Torneo · ${modeName}`;
    this.root.getElementById('tour-progress')!.textContent = champ ? '¡Campeón!' : `${progress.beaten} de ${RIVALS.length}`;
    this.list.innerHTML = RIVALS.map((r, i) => {
      const state = i < progress.beaten ? 'beaten' : i === progress.beaten ? 'current' : 'locked';
      const sw = paintSwatch(r.robot, r.paint);
      const known = state !== 'locked';
      const label = state === 'beaten' ? '✓ Vencido' : state === 'current' ? '¡Pelea!' : 'Bloqueado';
      return `<li><button type="button" class="rival-row ${state}" data-rival="${i}" ${known ? '' : 'disabled'}>
        <i class="num">${i + 1}</i>
        <span class="who"><b>${known ? r.name : '???'}</b><small>${known ? `${ROBOTS[r.robot].name} · ${r.blurb}` : 'Vence al rival anterior'}</small></span>
        <span class="prize"><i class="sw" style="--m:${hex(sw.main)};--a:${hex(sw.accent)}"></i>${known ? PAINTS[r.paint].name : '?'}</span>
        <em class="state">${label}</em>
      </button></li>`;
    }).join('');
    this.overlay.hidden = false;
    const target = Math.min(focusIndex, RIVALS.length - 1, progress.beaten);
    this.list.querySelector<HTMLButtonElement>(`button[data-rival="${target}"]`)?.focus();
  }

  hide(): void {
    this.overlay.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
