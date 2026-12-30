import type { AreaId } from '../data/street';
import type { ModeConfig } from '../rules/types';
import { t } from '../i18n';

// Pantalla del menú: título, interruptor Arcade/Clásico, botones de las áreas y la tarjeta de la opción
// donde está tu robot. Las flechas lo manejan, Enter entra y M cambia las reglas.

type ModeId = ModeConfig['id'];

const RULES_DESC = { arcade: 'rules.arcade.desc', pro: 'rules.classic.desc' } as const;

/** Teclas para manejar: x a la derecha, z hacia la cámara. */
const DIRS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export class IslandScreen {
  private readonly el: HTMLElement;
  private mode: ModeId = 'arcade';
  private noteTimer = 0;
  private readonly held = new Set<string>();
  private readonly onKey = (e: KeyboardEvent) => {
    // Sin revisar defaultPrevented: el teclado de la pelea marca flechas, WASD, F y L como suyas.
    if (!this.visible || e.repeat || this.blocked()) return;
    // Con el foco en uno de estos botones, Enter y espacio lo pulsan en vez de entrar a la opción.
    if ((e.code === 'Enter' || e.code === 'Space') && (e.target as HTMLElement).closest?.('#challenge-open, #help-button, #account-button, .areas button')) return;
    if (DIRS[e.code]) this.held.add(e.code);
    else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyF' || e.code === 'KeyL') this.onEnter();
    else if (e.code === 'KeyM') this.setMode(this.mode === 'arcade' ? 'pro' : 'arcade', true);
    else return;
    e.preventDefault();
  };
  private readonly onKeyUp = (e: KeyboardEvent) => this.held.delete(e.code);
  private readonly release = () => this.held.clear();

  constructor(
    private readonly root: Document,
    private readonly onEnter: () => void,
    private readonly onArea: (area: AreaId) => void,
    private readonly onMode: (mode: ModeId) => void,
    /** true mientras otro panel (configuración, dificultad) está encima. */
    private readonly blocked: () => boolean,
  ) {
    this.el = root.getElementById('island-ui')!;
    root.getElementById('station-enter')!.addEventListener('click', () => this.onEnter());
    this.el.querySelectorAll<HTMLButtonElement>('[data-rules]').forEach((btn) =>
      btn.addEventListener('click', () => this.setMode(btn.dataset.rules === 'pro' ? 'pro' : 'arcade', true)),
    );
    this.el.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        if (this.blocked()) return;
        this.onArea(btn.dataset.area as AreaId);
        // Con clic o toque el foco se suelta, para que Enter entre a la opción y no repita el botón.
        if (e.detail) btn.blur();
      }),
    );
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.release);
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  /** Hacia dónde manejan las teclas apretadas; null si ninguna o si hay un panel encima. */
  get direction(): { dx: number; dz: number } | null {
    if (!this.visible || this.blocked()) this.release();
    let dx = 0;
    let dz = 0;
    for (const k of this.held) {
      dx += DIRS[k][0];
      dz += DIRS[k][1];
    }
    return dx || dz ? { dx, dz } : null;
  }

  show(): void {
    this.release();
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
  }

  setMode(mode: ModeId, notify = false): void {
    this.mode = mode;
    this.el.querySelectorAll<HTMLButtonElement>('[data-rules]').forEach((btn) => {
      const on = btn.dataset.rules === mode;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-checked', String(on));
    });
    this.root.getElementById('rules-desc')!.textContent = t(RULES_DESC[mode]);
    if (notify) this.onMode(mode);
  }

  /** Marca el botón del área donde está el robot. */
  setArea(area: AreaId): void {
    this.el.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((btn) => {
      if (btn.dataset.area === area) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });
  }

  /** Nombre y descripción de la opción donde está (o hacia donde va) el robot; entre una y otra no hay a dónde entrar. */
  setStation(name: string, desc: string, canEnter = true): void {
    this.root.getElementById('station-name')!.textContent = name;
    const d = this.root.getElementById('station-desc')!;
    if (!this.noteTimer) d.textContent = desc;
    d.dataset.desc = desc;
    this.root.getElementById('station-enter')!.hidden = !canEnter;
  }

  /** Aviso corto en la tarjeta (por ejemplo "Próximamente"); luego vuelve la descripción. */
  note(text: string): void {
    const d = this.root.getElementById('station-desc')!;
    d.textContent = text;
    d.classList.add('note');
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      this.noteTimer = 0;
      d.classList.remove('note');
      d.textContent = d.dataset.desc ?? '';
    }, 2600);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.release);
    window.clearTimeout(this.noteTimer);
  }
}
