import type { ModeConfig } from '../rules/types';
import { t } from '../i18n';

// Pantalla del taller-isla (etapa 8): título, interruptor Arcade/Clásico y la tarjeta de la estación
// donde está tu robot. Las flechas mueven al robot, Enter entra y M cambia las reglas.

type ModeId = ModeConfig['id'];

const RULES_DESC = { arcade: 'rules.arcade.desc', pro: 'rules.classic.desc' } as const;

/** Dirección pedida con el teclado, en el plano de la isla (x a la derecha, z hacia la cámara). */
export interface MoveDir {
  dx: number;
  dz: number;
}

export class IslandScreen {
  private readonly el: HTMLElement;
  private mode: ModeId = 'arcade';
  private noteTimer = 0;
  private readonly onKey = (e: KeyboardEvent) => {
    // Sin revisar defaultPrevented: el teclado de la pelea marca flechas, WASD, F y L como suyas.
    if (!this.visible || e.repeat || this.blocked()) return;
    // Con el foco en «Reto de hoy», Enter y espacio pulsan ese botón, no entran a la estación.
    if ((e.code === 'Enter' || e.code === 'Space') && ['challenge-open', 'help-button'].includes((e.target as HTMLElement).id)) return;
    const dirs: Record<string, MoveDir> = {
      ArrowLeft: { dx: -1, dz: 0 },
      KeyA: { dx: -1, dz: 0 },
      ArrowRight: { dx: 1, dz: 0 },
      KeyD: { dx: 1, dz: 0 },
      ArrowUp: { dx: 0, dz: -1 },
      KeyW: { dx: 0, dz: -1 },
      ArrowDown: { dx: 0, dz: 1 },
      KeyS: { dx: 0, dz: 1 },
    };
    const d = dirs[e.code];
    if (d) this.onMove(d);
    else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyF' || e.code === 'KeyL') this.onEnter();
    else if (e.code === 'KeyM') this.setMode(this.mode === 'arcade' ? 'pro' : 'arcade', true);
    else return;
    e.preventDefault();
  };

  constructor(
    private readonly root: Document,
    private readonly onMove: (dir: MoveDir) => void,
    private readonly onEnter: () => void,
    private readonly onMode: (mode: ModeId) => void,
    /** true mientras otro panel (configuración, dificultad) está encima. */
    private readonly blocked: () => boolean,
  ) {
    this.el = root.getElementById('island-ui')!;
    root.getElementById('station-enter')!.addEventListener('click', () => this.onEnter());
    this.el.querySelectorAll<HTMLButtonElement>('[data-rules]').forEach((btn) =>
      btn.addEventListener('click', () => this.setMode(btn.dataset.rules === 'pro' ? 'pro' : 'arcade', true)),
    );
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  show(): void {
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

  /** Nombre y descripción de la estación donde está (o hacia donde va) el robot. */
  setStation(name: string, desc: string, canEnter = true): void {
    this.root.getElementById('station-name')!.textContent = name;
    const d = this.root.getElementById('station-desc')!;
    if (!this.noteTimer) d.textContent = desc;
    d.dataset.desc = desc;
    (this.root.getElementById('station-enter') as HTMLButtonElement).disabled = !canEnter;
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
    window.clearTimeout(this.noteTimer);
  }
}
