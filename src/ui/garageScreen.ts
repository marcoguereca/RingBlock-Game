import { PAINT_ORDER, PAINTS, paintSwatch, type PaintId } from '../data/paints';
import { ROBOT_ORDER, ROBOTS, type RobotId } from '../data/robots';
import { BAR_LABELS, barValues } from './robotBars';

// Garaje (etapa 13): elegir la pintura de cada robot y ponerle o quitarle las cuchillas laterales.
// Solo muestra y avisa: quién guarda el cambio es el juego.

export interface GarageState {
  robot: RobotId;
  paints: Record<RobotId, PaintId>;
  blades: Record<RobotId, boolean>;
  unlocked: PaintId[];
}

export interface GarageHandlers {
  /** Cambió el robot que se está viendo. */
  robot(id: RobotId): void;
  paint(id: RobotId, paint: PaintId): void;
  blades(id: RobotId, on: boolean): void;
  back(): void;
  /** true mientras la configuración está encima. */
  blocked(): boolean;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export class GarageScreen {
  private readonly panel: HTMLElement;
  private state!: GarageState;

  private readonly onKey = (e: KeyboardEvent) => {
    if (this.panel.hidden || e.repeat || this.on.blocked()) return;
    if (e.code === 'Escape' || e.code === 'Enter') {
      // El mismo Enter que abrió el garaje ya viene marcado por el taller: no lo cierra.
      if (e.defaultPrevented) return;
      e.preventDefault();
      this.on.back();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cycle(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cycle(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cyclePaint(-1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cyclePaint(1);
    else if (e.code === 'KeyC') this.toggleBlades();
    else return;
    e.preventDefault();
  };

  constructor(
    root: Document,
    private readonly on: GarageHandlers,
  ) {
    this.panel = root.getElementById('garage')!;
    this.el('.prev').addEventListener('click', () => this.cycle(-1));
    this.el('.next').addEventListener('click', () => this.cycle(1));
    this.el('.blade-toggle').addEventListener('click', () => this.toggleBlades());
    root.getElementById('garage-back')!.addEventListener('click', () => this.on.back());
    this.el('.bars').innerHTML = BAR_LABELS.map((label) => `<div class="bar"><span>${label}</span><i><b></b></i></div>`).join('');
    const paints = this.el('.paints');
    paints.innerHTML = PAINT_ORDER.map((id) => `<button type="button" data-paint="${id}" aria-pressed="false"><i class="sw"></i></button>`).join('');
    paints.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-paint]');
      if (btn && !btn.disabled) this.setPaint(btn.dataset.paint as PaintId);
    });
    window.addEventListener('keydown', this.onKey);
  }

  show(state: GarageState): void {
    this.state = { ...state, paints: { ...state.paints }, blades: { ...state.blades } };
    this.panel.hidden = false;
    this.render();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  private el(selector: string): HTMLElement {
    return this.panel.querySelector<HTMLElement>(selector)!;
  }

  private cycle(delta: number): void {
    const i = ROBOT_ORDER.indexOf(this.state.robot);
    this.state.robot = ROBOT_ORDER[(i + delta + ROBOT_ORDER.length) % ROBOT_ORDER.length];
    this.render();
    this.on.robot(this.state.robot);
  }

  private cyclePaint(delta: number): void {
    const list = this.state.unlocked;
    const i = list.indexOf(this.state.paints[this.state.robot]);
    this.setPaint(list[(Math.max(0, i) + delta + list.length) % list.length]);
  }

  private setPaint(paint: PaintId): void {
    const { robot } = this.state;
    if (!this.state.unlocked.includes(paint) || this.state.paints[robot] === paint) return;
    this.state.paints[robot] = paint;
    this.render();
    this.on.paint(robot, paint);
  }

  private toggleBlades(): void {
    const { robot } = this.state;
    this.state.blades[robot] = !this.state.blades[robot];
    this.render();
    this.on.blades(robot, this.state.blades[robot]);
  }

  private render(): void {
    const { robot } = this.state;
    const def = ROBOTS[robot];
    const blades = this.state.blades[robot];
    const chosen = this.state.paints[robot];
    this.el('.name').textContent = def.name;
    this.el('.tagline').textContent = def.tagline;
    barValues(robot, blades).forEach((v, i) => {
      this.panel.querySelectorAll<HTMLElement>('.bar b')[i].style.transform = `scaleX(${v.toFixed(3)})`;
    });
    this.panel.querySelectorAll<HTMLButtonElement>('.paints button').forEach((b) => {
      const id = b.dataset.paint as PaintId;
      const open = this.state.unlocked.includes(id);
      const sw = paintSwatch(robot, id);
      b.disabled = !open;
      b.title = open ? PAINTS[id].name : 'Gánala en el torneo';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', String(id === chosen));
      const i = b.querySelector<HTMLElement>('.sw')!;
      i.style.setProperty('--m', hex(sw.main));
      i.style.setProperty('--a', hex(sw.accent));
    });
    this.el('.paint-name').textContent = `Pintura: ${PAINTS[chosen].name}`;
    const toggle = this.el('.blade-toggle');
    toggle.setAttribute('aria-pressed', String(blades));
    toggle.firstChild!.textContent = blades ? 'Cuchillas puestas · quitar ' : 'Poner cuchillas laterales ';
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
