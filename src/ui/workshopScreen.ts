import { PAINT_ORDER, PAINTS, paintSwatch, type PaintId } from '../data/paints';
import { DROPS, isOriginal, PART_NAMES, PART_SOURCES, SIDE_SOURCES, SLOT_NAMES, SLOTS, type PartSource, type RivalId, type Slot } from '../data/parts';
import { ROBOTS, type RobotId } from '../data/robots';
import { RIVALS } from '../data/tournament';
import type { PartThumbs } from '../render/partThumbs';
import { owns, partCount, unlockedPaints, type FighterId, type Progress } from '../save/progress';
import { fighterBuild, fighterName, fighterPaint, isUsable, ownedSlots, roster } from '../save/roster';
import { describePart } from './partText';
import { BAR_LABELS, barValues } from './robotBars';

// El taller (versión 1.3): armar cada robot con las piezas ganadas y pintarlo. Solo muestra y avisa:
// quién guarda el cambio es el juego, que devuelve el progreso ya actualizado.

export interface WorkshopHandlers {
  /** Cambió el robot que se está viendo. */
  robot(id: FighterId): void;
  equip(id: FighterId, slot: Slot, source: PartSource | null): Progress;
  paint(id: FighterId, paint: PaintId): Progress;
  reset(id: FighterId): Progress;
  save(id: FighterId, name: string): { progress: Progress; id: FighterId | null };
  remove(id: FighterId): Progress;
  thumb: PartThumbs;
  back(): void;
  /** true mientras la configuración está encima. */
  blocked(): boolean;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const sourceName = (s: PartSource) => (isOriginal(s) ? ROBOTS[s].name : RIVALS.find((r) => r.id === s)!.name);

export class WorkshopScreen {
  private readonly panel: HTMLElement;
  private progress!: Progress;
  private robot: FighterId = 'brick';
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
    else if (e.code === 'KeyG') this.openSave();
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
    this.el('.remove').addEventListener('click', () => {
      const button = this.el('.remove');
      if (button.textContent === 'Borrar') {
        button.textContent = '¿Seguro? Borrar';
        return;
      }
      const progress = this.on.remove(this.robot);
      this.robot = 'brick';
      this.apply(progress);
      this.on.robot(this.robot);
    });
    this.el('.save').addEventListener('click', () => this.openSave());
    const form = this.el('.save-form') as HTMLFormElement;
    const input = form.querySelector('input')!;
    // Escribiendo el nombre, las letras no mueven robots ni cambian piezas.
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') form.hidden = true;
    });
    form.querySelector('.cancel')!.addEventListener('click', () => (form.hidden = true));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const saved = this.on.save(this.robot, input.value);
      if (!saved.id) {
        this.note = input.value.trim() ? 'Ya tienes 12 robots guardados: borra alguno primero.' : 'Escribe un nombre.';
        this.progress = saved.progress;
        this.render();
        return;
      }
      form.hidden = true;
      this.robot = saved.id;
      this.apply(saved.progress);
      this.note = `Guardado: ya puedes elegir «${fighterName(saved.progress, saved.id)}» en cualquier pelea.`;
      this.render();
      this.on.robot(this.robot);
    });
    root.getElementById('garage-back')!.addEventListener('click', () => this.on.back());
    this.el('.slots').innerHTML = SLOTS.map((s) => `<button type="button" role="tab" data-slot="${s}"><span class="pic"></span><b>${SLOT_NAMES[s].replace('Cuchillas laterales', 'Laterales').replace('Cuchilla central', 'Cuchilla')}</b><small></small></button>`).join('');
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

  show(robot: FighterId, progress: Progress): void {
    this.robot = robot;
    this.progress = progress;
    this.note = '';
    this.el('.save-form').hidden = true;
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

  private openSave(): void {
    if (!isUsable(this.progress, this.robot)) return;
    this.el('.save-form').hidden = false;
    const input = this.el('.save-form input') as HTMLInputElement;
    input.value = this.robot.startsWith('c:') ? fighterName(this.progress, this.robot) : '';
    // Después de la tecla G: si no, la letra se escribiría en el nombre.
    setTimeout(() => input.focus(), 0);
  }

  private cycleRobot(delta: number): void {
    const list = roster(this.progress, 'workshop');
    this.robot = list[(list.indexOf(this.robot) + delta + list.length) % list.length];
    this.note = '';
    this.el('.save-form').hidden = true;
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
    if (!isUsable(this.progress, this.robot)) return;
    const list = this.options().filter((s) => s === null || owns(this.progress, s, this.slot));
    const i = list.indexOf(fighterBuild(this.progress, this.robot)[this.slot]);
    this.choose(list[(i + delta + list.length) % list.length]);
  }

  private cyclePaint(): void {
    if (!this.paintable()) return;
    const list = unlockedPaints(this.progress);
    const i = list.indexOf(fighterPaint(this.progress, this.robot));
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

  /** La pintura solo existe en Brick, Speedy, Titan y tus combinaciones. */
  private paintable(): boolean {
    return this.robot.startsWith('c:') || isOriginal(this.robot as RobotId);
  }

  private render(): void {
    const { robot, slot, progress } = this;
    const build = fighterBuild(progress, robot);
    const usable = isUsable(progress, robot);
    const owned = ownedSlots(progress, robot);
    const name = (s: PartSource | null, sl: Slot) => (s === null ? 'Sin poner' : PART_NAMES[s][sl]!);
    const img = (s: PartSource | null, sl: Slot) => (s === null ? '<i class="none">✕</i>' : `<img src="${this.on.thumb(s, sl)}" alt="" />`);
    this.el('.name').textContent = fighterName(progress, robot);

    const rival = RIVALS.find((r) => r.id === robot);
    let status = '';
    if (robot.startsWith('c:')) status = 'Tu combinación';
    else if (rival && usable) status = `★ ${rival.name} completo`;
    else if (rival) {
      const total = DROPS[rival.id].length;
      const left = total - progress.wins[rival.id as RivalId];
      status = `Tienes ${total - left} de ${total} piezas. Gánale ${left === 1 ? '1 vez' : `${left} veces`} más para armarlo y usarlo.`;
    }
    this.el('.ws-status').textContent = status;

    this.panel.querySelectorAll<HTMLButtonElement>('.slots button').forEach((b) => {
      const s = b.dataset.slot as Slot;
      const has = owned.includes(s);
      b.setAttribute('aria-selected', String(usable && s === slot));
      b.disabled = !usable;
      // Laterales: un rival que no las trae no las "debe".
      const missing = !has && !(s === 'laterales' && rival && !DROPS[rival.id].includes(s));
      b.querySelector('.pic')!.innerHTML = has ? img(build[s], s) : '<i class="none">?</i>';
      b.querySelector('small')!.textContent = has ? name(build[s], s) : missing ? 'Falta' : 'No tiene';
    });

    this.el('.options').hidden = !usable;
    this.el('.options').innerHTML = !usable
      ? ''
      : this.options()
          .map((s) => {
            const open = s === null || owns(progress, s, slot);
            const owner = s === null ? '' : isOriginal(s) ? (open ? 'propia' : '🔒 Ryu') : `${open ? '' : '🔒 '}${sourceName(s)}`;
            return `<button type="button" data-source="${s ?? ''}" aria-pressed="${s === build[slot]}"${open ? '' : ' aria-disabled="true" class="locked"'}>${img(s, slot)}<b>${name(s, slot)}</b><small>${owner}</small></button>`;
          })
          .join('');

    const equipped = build[slot];
    this.el('.part-info').textContent =
      this.note || (!usable ? '' : equipped === null ? 'Sin cuchillas laterales: cargas más rápido y embistes una casilla de ancho.' : `${name(equipped, slot)}: ${describePart(equipped, slot)}.`);

    barValues(build).forEach((v, i) => {
      this.panel.querySelectorAll<HTMLElement>('.bar b')[i].style.transform = `scaleX(${v.toFixed(3)})`;
    });
    this.el('.stats-card').hidden = !usable; // de un rival incompleto no hay números que mostrar

    const paintable = this.paintable();
    const unlocked = unlockedPaints(progress);
    const chosen = fighterPaint(progress, robot);
    this.el('.paints').hidden = !paintable;
    this.panel.querySelectorAll<HTMLButtonElement>('.paints button').forEach((b) => {
      const id = b.dataset.paint as PaintId;
      const open = unlocked.includes(id);
      const sw = paintSwatch(isOriginal(robot as RobotId) ? (robot as RobotId) : 'brick', id);
      b.disabled = !open;
      b.title = open ? PAINTS[id].name : 'Gánala en el torneo';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', String(id === chosen));
      const i = b.querySelector<HTMLElement>('.sw')!;
      i.style.setProperty('--m', hex(sw.main));
      i.style.setProperty('--a', hex(sw.accent));
    });
    this.el('.paint-name').textContent = paintable ? `Pintura: ${PAINTS[chosen].name} · solo en piezas de Brick, Speedy y Titan` : 'Los robots de rivales no se pintan';

    const count = partCount(progress);
    this.el('.count').textContent = `Piezas ganadas: ${count.owned} de ${count.total}`;
    this.el('.save').hidden = !usable;
    this.el('.reset').hidden = !usable || robot.startsWith('c:');
    this.el('.remove').hidden = !robot.startsWith('c:');
    this.el('.remove').textContent = 'Borrar';
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
