import { PAINT_ORDER, PAINTS, paintSwatch, type PaintId } from '../data/paints';
import { isOriginal, PART_NAMES, PART_SOURCES, SIDE_SOURCES, SLOT_NAMES, SLOTS, type PartSource, type Slot } from '../data/parts';
import { ROBOT_ORDER, ROBOTS, type RobotId } from '../data/robots';
import { RIVALS } from '../data/tournament';
import { owns, partCount, unlockedPaints, type Progress } from '../save/progress';
import { describePart } from './partText';
import { BAR_LABELS, barValues } from './robotBars';

// El taller (versión 1.3): armar cada robot con las piezas ganadas y pintarlo. Solo muestra y avisa:
// quién guarda el cambio es el juego, que devuelve el progreso ya actualizado.

export interface WorkshopHandlers {
  /** Cambió el robot que se está viendo. */
  robot(id: RobotId): void;
  equip(id: RobotId, slot: Slot, source: PartSource | null): Progress;
  paint(id: RobotId, paint: PaintId): Progress;
  reset(id: RobotId): Progress;
  back(): void;
  /** true mientras la configuración está encima. */
  blocked(): boolean;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const sourceName = (s: PartSource) => (isOriginal(s) ? ROBOTS[s].name : RIVALS.find((r) => r.id === s)!.name);

export class WorkshopScreen {
  private readonly panel: HTMLElement;
  private progress!: Progress;
  private robot: RobotId = 'brick';
  private slot: Slot = 'carcasa';
  /** Aviso sobre una pieza que todavía no se gana. */
  private note = '';

  private readonly onKey = (e: KeyboardEvent) => {
    if (this.panel.hidden || e.repeat || this.on.blocked()) return;
    if (e.code === 'Escape') {
      if (e.defaultPrevented) return;
      this.on.back();
    } else if (e.code === 'KeyA') this.cycleRobot(-1);
    else if (e.code === 'KeyD') this.cycleRobot(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cycleSlot(-1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cycleSlot(1);
    else if (e.code === 'ArrowLeft') this.cyclePart(-1);
    else if (e.code === 'ArrowRight') this.cyclePart(1);
    else if (e.code === 'KeyC') this.cyclePaint();
    else return;
    e.preventDefault();
  };

  constructor(
    root: Document,
    private readonly on: WorkshopHandlers,
  ) {
    this.panel = root.getElementById('garage')!;
    this.el('.prev').addEventListener('click', () => this.cycleRobot(-1));
    this.el('.next').addEventListener('click', () => this.cycleRobot(1));
    this.el('.reset').addEventListener('click', () => this.apply(this.on.reset(this.robot)));
    root.getElementById('garage-back')!.addEventListener('click', () => this.on.back());
    this.el('.slots').innerHTML = SLOTS.map((s) => `<button type="button" role="tab" data-slot="${s}"><b>${SLOT_NAMES[s].replace('Cuchillas laterales', 'Laterales').replace('Cuchilla central', 'Cuchilla')}</b><small></small></button>`).join('');
    this.el('.slots').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-slot]');
      if (btn) this.setSlot(btn.dataset.slot as Slot);
    });
    this.el('.options').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-source]');
      if (btn) this.choose((btn.dataset.source || null) as PartSource | null);
    });
    this.el('.bars').innerHTML = BAR_LABELS.map((label) => `<div class="bar"><span>${label}</span><i><b></b></i></div>`).join('');
    const paints = this.el('.paints');
    paints.innerHTML = PAINT_ORDER.map((id) => `<button type="button" data-paint="${id}" aria-pressed="false"><i class="sw"></i></button>`).join('');
    paints.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-paint]');
      if (btn && !btn.disabled) this.apply(this.on.paint(this.robot, btn.dataset.paint as PaintId));
    });
    window.addEventListener('keydown', this.onKey);
  }

  show(robot: RobotId, progress: Progress): void {
    this.robot = robot;
    this.progress = progress;
    this.note = '';
    this.panel.hidden = false;
    this.render();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  private el(selector: string): HTMLElement {
    return this.panel.querySelector<HTMLElement>(selector)!;
  }

  private apply(progress: Progress): void {
    this.progress = progress;
    this.note = '';
    this.render();
  }

  private cycleRobot(delta: number): void {
    this.robot = ROBOT_ORDER[(ROBOT_ORDER.indexOf(this.robot) + delta + ROBOT_ORDER.length) % ROBOT_ORDER.length];
    this.note = '';
    this.render();
    this.on.robot(this.robot);
  }

  private setSlot(slot: Slot): void {
    this.slot = slot;
    this.note = '';
    this.render();
    this.el('.options').scrollTop = 0;
  }

  private cycleSlot(delta: number): void {
    this.setSlot(SLOTS[(SLOTS.indexOf(this.slot) + delta + SLOTS.length) % SLOTS.length]);
  }

  /** Las opciones de la casilla elegida; `null` = sin cuchillas laterales. */
  private options(): (PartSource | null)[] {
    return this.slot === 'laterales' ? [null, ...SIDE_SOURCES] : PART_SOURCES;
  }

  private cyclePart(delta: number): void {
    const list = this.options().filter((s) => s === null || owns(this.progress, s, this.slot));
    const i = list.indexOf(this.progress.builds[this.robot][this.slot]);
    this.choose(list[(i + delta + list.length) % list.length]);
  }

  private cyclePaint(): void {
    const list = unlockedPaints(this.progress);
    const i = list.indexOf(this.progress.paints[this.robot]);
    this.apply(this.on.paint(this.robot, list[(i + 1) % list.length]));
  }

  private choose(source: PartSource | null): void {
    if (source !== null && !owns(this.progress, source, this.slot)) {
      this.note = isOriginal(source)
        ? '🔒 Las laterales de Brick, Speedy y Titan se abren al vencer a Ryu en el torneo.'
        : `🔒 ${SLOT_NAMES[this.slot]} «${PART_NAMES[source][this.slot]}»: la suelta ${sourceName(source)} en el torneo.`;
      this.render();
      return;
    }
    this.apply(this.on.equip(this.robot, this.slot, source));
  }

  private render(): void {
    const { robot, slot, progress } = this;
    const build = progress.builds[robot];
    const name = (s: PartSource | null, sl: Slot) => (s === null ? 'Sin poner' : PART_NAMES[s][sl]!);
    this.el('.name').textContent = ROBOTS[robot].name;

    this.panel.querySelectorAll<HTMLButtonElement>('.slots button').forEach((b) => {
      const s = b.dataset.slot as Slot;
      b.setAttribute('aria-selected', String(s === slot));
      b.querySelector('small')!.textContent = name(build[s], s);
    });

    this.el('.options').innerHTML = this.options()
      .map((s) => {
        const open = s === null || owns(progress, s, slot);
        const owner = s === null ? '' : isOriginal(s) ? (open ? 'propia' : '🔒 Ryu') : `${open ? '' : '🔒 '}${sourceName(s)}`;
        return `<button type="button" data-source="${s ?? ''}" aria-pressed="${s === build[slot]}"${open ? '' : ' aria-disabled="true" class="locked"'}><b>${name(s, slot)}</b><small>${owner}</small></button>`;
      })
      .join('');

    const equipped = build[slot];
    this.el('.part-info').textContent =
      this.note || (equipped === null ? 'Sin cuchillas laterales: cargas más rápido y embistes una casilla de ancho.' : `${name(equipped, slot)}: ${describePart(equipped, slot)}.`);

    barValues(build).forEach((v, i) => {
      this.panel.querySelectorAll<HTMLElement>('.bar b')[i].style.transform = `scaleX(${v.toFixed(3)})`;
    });

    const unlocked = unlockedPaints(progress);
    const chosen = progress.paints[robot];
    this.panel.querySelectorAll<HTMLButtonElement>('.paints button').forEach((b) => {
      const id = b.dataset.paint as PaintId;
      const open = unlocked.includes(id);
      const sw = paintSwatch(robot, id);
      b.disabled = !open;
      b.title = open ? PAINTS[id].name : 'Gánala en el torneo';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', String(id === chosen));
      const i = b.querySelector<HTMLElement>('.sw')!;
      i.style.setProperty('--m', hex(sw.main));
      i.style.setProperty('--a', hex(sw.accent));
    });
    this.el('.paint-name').textContent = `Pintura: ${PAINTS[chosen].name} · solo en piezas de Brick, Speedy y Titan`;

    const count = partCount(progress);
    this.el('.count').textContent = `Piezas ganadas: ${count.owned} de ${count.total}`;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
