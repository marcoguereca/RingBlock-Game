import { isSkinPaint, PAINT_ORDER, paintSwatch, type PaintId } from '../data/paints';
import { showChosen } from './fit';
import { isSkin } from '../data/skins';
import { DROPS, isOriginal, PART_SOURCES, SIDE_SOURCES, SLOTS, STARTER, type RivalId, type SideSource, type Slot } from '../data/parts';
import { ROBOTS, type RobotId } from '../data/robots';
import { RIVALS } from '../data/tournament';
import type { PartThumbs } from '../render/partThumbs';
import { owns, partCount, unlockedPaints, type FighterId, type Progress } from '../save/progress';
import { fighterBuild, fighterName, fighterPaint, isUsable, ownedSlots, roster } from '../save/roster';
import { describePart } from './partText';
import { barLabels, barValues } from './robotBars';
import { paintName, partName, slotName } from '../i18n/names';
import { t } from '../i18n';

// El taller (versión 1.3): armar cada robot con las piezas ganadas y pintarlo. Solo muestra y avisa:
// quién guarda el cambio es el juego, que devuelve el progreso ya actualizado.

export interface WorkshopHandlers {
  /** Cambió el robot que se está viendo. */
  robot(id: FighterId): void;
  equip(id: FighterId, slot: Slot, source: SideSource | null): Progress;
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
const sourceName = (s: SideSource) => (s === STARTER ? t('workshop.gift') : isOriginal(s) ? ROBOTS[s].name : isSkin(s) ? t(`skin.${s}`) : RIVALS.find((r) => r.id === s)!.name);

export class WorkshopScreen {
  private readonly panel: HTMLElement;
  private progress!: Progress;
  private robot: FighterId = 'brick';
  private slot: Slot = 'carcasa';
  /** Aviso sobre una pieza que todavía no se gana. */
  private note = '';
  private noteLocked = false;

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
      if (!button.dataset.confirm) {
        button.dataset.confirm = '1';
        button.textContent = t('workshop.confirmRemove');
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
        this.noteLocked = false;
        this.note = t(input.value.trim() ? 'workshop.full' : 'workshop.noName');
        this.progress = saved.progress;
        this.render();
        return;
      }
      form.hidden = true;
      this.robot = saved.id;
      this.apply(saved.progress);
      this.noteLocked = false;
      this.note = t('workshop.saved', { name: fighterName(saved.progress, saved.id) });
      this.render();
      this.on.robot(this.robot);
    });
    root.getElementById('garage-back')!.addEventListener('click', () => this.on.back());
    this.el('.slots').innerHTML = SLOTS.map((s) => `<button type="button" role="tab" data-slot="${s}"><span class="pic"></span><b>${slotName(s, true)}</b><small></small></button>`).join('');
    this.el('.slots').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-slot]');
      if (btn) this.setSlot(btn.dataset.slot as Slot);
    });
    this.el('.options').addEventListener('scroll', () => this.showMore(), { passive: true });
    window.addEventListener('resize', () => this.showMore());
    this.el('.options').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-source]');
      if (btn) this.choose((btn.dataset.source || null) as SideSource | null);
    });
    this.el('.bars').innerHTML = barLabels().map((label) => `<div class="bar"><span>${label}</span><i><b></b></i></div>`).join('');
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
    this.noteLocked = false;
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

  /** Si hay piezas más abajo, la lista lo dice desvaneciendo su borde. */
  private showMore(): void {
    const list = this.el('.options');
    list.classList.toggle('more', list.scrollTop + list.clientHeight < list.scrollHeight - 4);
  }

  private apply(progress: Progress): void {
    this.progress = progress;
    this.noteLocked = false;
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
    this.noteLocked = false;
    this.note = '';
    this.el('.save-form').hidden = true;
    this.render();
    this.on.robot(this.robot);
  }

  private setSlot(slot: Slot): void {
    this.slot = slot;
    this.noteLocked = false;
    this.note = '';
    this.render();
    this.el('.options').scrollTop = 0;
  }

  private cycleSlot(delta: number): void {
    this.setSlot(SLOTS[(SLOTS.indexOf(this.slot) + delta + SLOTS.length) % SLOTS.length]);
  }

  /** Las opciones de la casilla elegida; `null` = sin cuchillas laterales. */
  private options(): (SideSource | null)[] {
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

  private choose(source: SideSource | null): void {
    if (source !== null && !owns(this.progress, source, this.slot)) {
      this.noteLocked = true;
      this.note = isOriginal(source)
        ? t('workshop.lockedSides')
        : source === STARTER
        ? t('workshop.lockedStarter')
        : isSkin(source)
        ? t('workshop.lockedSkin', { part: t('part.label', { slot: slotName(this.slot), name: partName(source, this.slot)! }) })
        : t('workshop.lockedPart', { part: t('part.label', { slot: slotName(this.slot), name: partName(source, this.slot)! }), rival: sourceName(source) });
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
    const name = (s: SideSource | null, sl: Slot) => (s === null ? t('workshop.none') : partName(s, sl)!);
    const img = (s: SideSource | null, sl: Slot) => (s === null ? '<i class="none">✕</i>' : `<img src="${this.on.thumb(s, sl, undefined, { carcasa: build.carcasa, paint: fighterPaint(progress, robot) })}" alt="" />`);
    this.el('.name').textContent = fighterName(progress, robot);

    const rival = RIVALS.find((r) => r.id === robot);
    let status = '';
    if (robot.startsWith('c:')) status = t('fighter.yours');
    else if (rival && usable) status = t('workshop.complete', { rival: rival.name });
    else if (rival) {
      const total = DROPS[rival.id].length;
      const left = total - progress.wins[rival.id as RivalId];
      status = t(left === 1 ? 'workshop.progressOne' : 'workshop.progressMany', { n: total - left, total, left });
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
      b.querySelector('small')!.textContent = has ? name(build[s], s) : t(missing ? 'workshop.missing' : 'workshop.notHave');
    });

    this.el('.options').hidden = !usable;
    this.el('.options').innerHTML = !usable
      ? ''
      : this.options()
          .map((s) => {
            const open = s === null || owns(progress, s, slot);
            const owner = s === null ? '' : isOriginal(s) ? (open ? t('workshop.own') : 'Ryu') : sourceName(s);
            return `<button type="button" data-source="${s ?? ''}" aria-pressed="${s === build[slot]}"${open ? '' : ' aria-disabled="true" class="locked"'}>${img(s, slot)}<b>${name(s, slot)}</b><small${open ? '' : ' class="ico-lock"'}>${owner}</small></button>`;
          })
          .join('');

    this.showMore();

    const equipped = build[slot];
    // El aviso de pieza bloqueada lleva su candado.
    this.el('.part-info').classList.toggle('ico-lock', this.noteLocked && !!this.note);
    this.el('.part-info').textContent =
      this.note || (!usable ? '' : equipped === null ? t('workshop.noSides') : `${name(equipped, slot)}: ${describePart(equipped, slot)}.`);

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
      b.hidden = !open && isSkinPaint(id);
      b.title = open ? paintName(id) : t('paint.locked');
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', String(id === chosen));
      const i = b.querySelector<HTMLElement>('.sw')!;
      i.style.setProperty('--m', hex(sw.main));
      i.style.setProperty('--a', hex(sw.accent));
    });
    showChosen(this.el('.paints'));
    this.el('.paint-name').textContent = paintable ? t('workshop.paintNote', { paint: paintName(chosen) }) : t('workshop.paintRivals');

    const count = partCount(progress);
    this.el('.count').textContent = t('workshop.count', { n: count.owned, total: count.total });
    this.el('.save').hidden = !usable;
    this.el('.reset').hidden = !usable || robot.startsWith('c:');
    this.el('.remove').hidden = !robot.startsWith('c:');
    this.el('.remove').textContent = t('workshop.remove');
    delete this.el('.remove').dataset.confirm;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }
}
