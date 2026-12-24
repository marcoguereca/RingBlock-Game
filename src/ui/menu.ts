import { AI_LEVELS, type AiLevelId } from '../data/ai';
import type { ModeConfig } from '../rules/types';
import { t } from '../i18n';
import { stationName } from '../i18n/names';

// Panel de dificultad de "1 jugador" (desde la versión 1.1 se abre en la estación del taller-isla).
// También maneja los botones de la pantalla de fin de partida.

type ModeId = ModeConfig['id'];

/** Contra quién se juega: la computadora (con su nivel) o 2 jugadores en el mismo teclado. */
export type Opponent = { kind: 'cpu'; level: AiLevelId } | { kind: 'local' };

export class Menu {
  private readonly menu: HTMLElement;
  private mode: ModeId = 'arcade';
  private lastLevel: AiLevelId = 'normal';
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.code !== 'Escape' || e.defaultPrevented) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    e.preventDefault();
    this.onBack();
  };

  constructor(
    private readonly root: Document,
    private readonly onPlay: (mode: ModeId, opponent: Opponent) => void,
    onRematch: () => void,
    onMenu: () => void,
    private readonly onBack: () => void,
  ) {
    this.menu = root.getElementById('menu')!;
    root.getElementById('rematch-button')!.addEventListener('click', onRematch);
    root.getElementById('menu-button')!.addEventListener('click', onMenu);
    root.getElementById('menu-level-back')!.addEventListener('click', () => this.onBack());
    this.menu.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const level = btn.dataset.level as AiLevelId;
        if (!(level in AI_LEVELS)) return;
        this.lastLevel = level;
        this.onPlay(this.mode, { kind: 'cpu', level });
      }),
    );
    // Clic fuera del panel: regresa al taller.
    this.menu.addEventListener('click', (e) => {
      if (e.target === this.menu) this.onBack();
    });
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.menu.hidden;
  }

  /** Muestra la dificultad con la última elegida marcada (Enter la repite). */
  show(mode: ModeId): void {
    this.mode = mode;
    this.menu.hidden = false;
    this.root.getElementById('menu-level-title')!.textContent = `${stationName('solo')} · ${mode === 'pro' ? t('rules.classic') : 'Arcade'}`;
    const focus = this.menu.querySelector<HTMLButtonElement>(`[data-level="${this.lastLevel}"]`);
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
