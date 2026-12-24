import { AI_LEVELS, type AiLevelId } from '../data/ai';
import { t } from '../i18n';

// Panel de la estación "Battle Royale": cuántos robots, cuántas personas y qué tan bien juega la
// computadora. Elegir la dificultad empieza.

export interface RoyaleSetup {
  count: 3 | 4;
  people: 1 | 2;
  level: AiLevelId;
}

export class RoyaleMenu {
  private readonly menu: HTMLElement;
  private setup: RoyaleSetup = { count: 4, people: 1, level: 'normal' };
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || e.code !== 'Escape' || e.defaultPrevented) return;
    if (!this.root.getElementById('settings')!.hidden) return;
    e.preventDefault();
    this.onBack();
  };

  constructor(
    private readonly root: Document,
    onPlay: (setup: RoyaleSetup) => void,
    private readonly onBack: () => void,
  ) {
    this.menu = root.getElementById('royale')!;
    root.getElementById('royale-back')!.addEventListener('click', () => this.onBack());
    this.buttons('count').forEach((b) =>
      b.addEventListener('click', () => {
        this.setup.count = b.dataset.count === '3' ? 3 : 4;
        this.paint();
      }),
    );
    this.buttons('people').forEach((b) =>
      b.addEventListener('click', () => {
        this.setup.people = b.dataset.people === '2' ? 2 : 1;
        this.paint();
      }),
    );
    this.buttons('royaleLevel').forEach((b) =>
      b.addEventListener('click', () => {
        const level = b.dataset.royaleLevel as AiLevelId;
        if (!(level in AI_LEVELS)) return;
        this.setup.level = level;
        onPlay({ ...this.setup });
      }),
    );
    // Clic fuera del panel: regresa al estadio.
    this.menu.addEventListener('click', (e) => {
      if (e.target === this.menu) this.onBack();
    });
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.menu.hidden;
  }

  /** `touch`: en celular solo hay controles para una persona. */
  show(mode: string, touch: boolean): void {
    if (touch) this.setup.people = 1;
    this.root.getElementById('royale-title')!.textContent = `Battle Royale · ${mode === 'pro' ? t('rules.classic') : 'Arcade'}`;
    this.root.getElementById('royale-people')!.hidden = touch;
    this.menu.hidden = false;
    this.paint();
    this.buttons('royaleLevel')
      .find((b) => b.dataset.royaleLevel === this.setup.level)
      ?.focus();
  }

  hide(): void {
    this.menu.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }

  private buttons(key: 'count' | 'people' | 'royaleLevel'): HTMLButtonElement[] {
    const attr = key === 'royaleLevel' ? 'data-royale-level' : `data-${key}`;
    return Array.from(this.menu.querySelectorAll<HTMLButtonElement>(`[${attr}]`));
  }

  private paint(): void {
    for (const key of ['count', 'people'] as const) {
      this.buttons(key).forEach((b) => {
        const on = b.dataset[key] === String(this.setup[key]);
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', String(on));
      });
    }
    this.buttons('royaleLevel').forEach((b) => b.classList.toggle('last', b.dataset.royaleLevel === this.setup.level));
  }
}
