import { AI_LEVELS, type AiLevelId } from '../data/ai';
import type { ModeConfig } from '../rules/types';

// Menú por pasos (ARQUITECTURA.md §9): primero el modo (Arcade o Pro), luego cómo jugar (Torneo,
// 1 jugador o 2 jugadores) y, en 1 jugador, la dificultad. Después sigue la pantalla de elegir robot.
// También maneja los botones de la pantalla de fin de partida.

type ModeId = ModeConfig['id'];
type Step = 'start' | 'rival' | 'level';

/** Contra quién se juega: la computadora (con su nivel) o 2 jugadores en el mismo teclado. */
export type Opponent = { kind: 'cpu'; level: AiLevelId } | { kind: 'local' };

export class Menu {
  private readonly menu: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly start: HTMLElement;
  private readonly rival: HTMLElement;
  private readonly level: HTMLElement;
  private mode: ModeId = 'arcade';
  private lastOpponent: Opponent = { kind: 'cpu', level: 'normal' };
  private lastWasTournament = false;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.code !== 'Escape' || e.defaultPrevented || this.step === 'start') return;
    if (!this.root.getElementById('settings')!.hidden) return;
    e.preventDefault();
    this.show(this.step === 'level' ? 'rival' : 'start');
  };

  constructor(
    private readonly root: Document,
    private readonly onPlay: (mode: ModeId, opponent: Opponent) => void,
    onRematch: () => void,
    onMenu: () => void,
    onSettings: () => void,
    private readonly onTournament: (mode: ModeId) => void,
  ) {
    this.menu = root.getElementById('menu')!;
    this.panel = this.menu.querySelector('.panel')!;
    this.start = root.getElementById('menu-start')!;
    this.rival = root.getElementById('menu-rival')!;
    this.level = root.getElementById('menu-level')!;
    root.getElementById('menu-settings-button')!.addEventListener('click', onSettings);
    root.getElementById('rematch-button')!.addEventListener('click', onRematch);
    root.getElementById('menu-button')!.addEventListener('click', onMenu);
    root.getElementById('menu-back')!.addEventListener('click', () => this.show('start'));
    root.getElementById('menu-level-back')!.addEventListener('click', () => this.show('rival'));
    this.rival.querySelector('[data-solo]')!.addEventListener('click', () => this.show('level'));

    this.start.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) =>
      btn.addEventListener('click', () => {
        this.mode = btn.dataset.mode === 'pro' ? 'pro' : 'arcade';
        this.show('rival');
      }),
    );
    this.menu.querySelectorAll<HTMLButtonElement>('[data-level], [data-local]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const level = btn.dataset.level as AiLevelId | undefined;
        this.lastOpponent = level && level in AI_LEVELS ? { kind: 'cpu', level } : { kind: 'local' };
        this.lastWasTournament = false;
        this.onPlay(this.mode, this.lastOpponent);
      }),
    );
    this.rival.querySelector('[data-tournament]')!.addEventListener('click', () => {
      this.lastWasTournament = true;
      this.onTournament(this.mode);
    });
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.menu.hidden;
  }

  get step(): Step {
    return !this.level.hidden ? 'level' : !this.rival.hidden ? 'rival' : 'start';
  }

  setMode(mode: ModeId): void {
    this.mode = mode;
  }

  /** Texto bajo "Torneo": a qué rival te toca enfrentar. */
  setTournamentInfo(text: string): void {
    this.root.getElementById('menu-tour-sub')!.textContent = text;
  }

  /** Muestra el menú en el paso pedido y pone el foco en la última elección (Enter la repite). */
  show(step: Step = 'start'): void {
    this.menu.hidden = false;
    this.panel.dataset.step = step;
    this.start.hidden = step !== 'start';
    this.rival.hidden = step !== 'rival';
    this.level.hidden = step !== 'level';
    const modeName = this.mode === 'pro' ? 'Pro' : 'Arcade';
    this.root.getElementById('menu-rival-title')!.textContent = modeName;
    this.root.getElementById('menu-level-title')!.textContent = `1 jugador · ${modeName}`;
    const op = this.lastOpponent;
    const focus =
      step === 'start'
        ? this.start.querySelector<HTMLButtonElement>(`[data-mode="${this.mode}"]`)
        : step === 'level'
          ? this.level.querySelector<HTMLButtonElement>(`[data-level="${op.kind === 'cpu' ? op.level : 'normal'}"]`)
          : this.rival.querySelector<HTMLButtonElement>(
              this.lastWasTournament ? '[data-tournament]' : op.kind === 'cpu' ? '[data-solo]' : '[data-local]',
            );
    this.menu.querySelectorAll('.choice.last').forEach((el) => el.classList.remove('last'));
    focus?.classList.add('last');
    focus?.focus();
  }

  hide(): void {
    this.menu.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
