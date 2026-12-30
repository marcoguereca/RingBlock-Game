import { t, type TextKey } from '../i18n';
import type { StationId } from '../data/street';
import type { Arena, Intent, RobotStats } from '../rules/types';
import type { BoutEvent } from '../rules/bout';
import { createLesson, isOver, LESSONS, stepLesson, type Lesson, type LessonId } from '../rules/tutorial';
import { TutorialPanel, type Bubble, type Spot } from '../ui/tutorialPanel';

// El recorrido del tutorial, en orden: pelea guiada, regalo, taller, práctica con las cuchillas,
// estadio y torneo. Aquí va el orden y qué dice cada globo; cambiar de pantalla lo hace el juego.

export interface TutorialHost {
  readonly touch: boolean;
  readonly arena: Arena;
  /** Los números del robot de quien juega (con las cuchillas de regalo o sin ellas) y del rival. */
  stats(blades: boolean): [RobotStats, RobotStats];
  fight(lesson: Lesson): void;
  /** Da las cuchillas y enseña el premio. */
  givePrize(): void;
  prizeOpen(): boolean;
  garage(): void;
  island(): void;
  goTo(station: StationId): void;
  /** El robot llega rodando al taller, visto de cerca. */
  arriveAtWorkshop(): void;
  stationSpot(station: StationId): Spot | null;
  tournament(): void;
  /** Empieza ese paso. */
  step(id: string): void;
  /** Terminó (o se saltó: `skipped`). */
  end(skipped: boolean): void;
}

type Step =
  | { scene: 'fight'; id: LessonId }
  | { scene: 'prize'; id: 'prize' }
  | { scene: 'garage'; id: 'bench' | 'slot' | 'part' | 'slow' }
  | { scene: 'island'; id: StationId | 'rules' | 'areas' }
  | { scene: 'tour'; id: 'map' | 'win' | 'go' };

const fight = (...ids: LessonId[]): Step[] => ids.map((id) => ({ scene: 'fight', id }));
/** Las lecciones con las cuchillas nuevas puestas. */
const BLADED: LessonId[] = ['sideHold', 'sidePush', 'sideEdge'];

const STEPS: Step[] = [
  ...fight('move', 'dash', 'push', 'out', 'heat', 'edge', 'round'),
  { scene: 'prize', id: 'prize' },
  // Primero el taller por fuera, para que después lo reconozca en el estadio.
  { scene: 'island', id: 'garaje' },
  { scene: 'garage', id: 'bench' },
  { scene: 'garage', id: 'slot' },
  { scene: 'garage', id: 'part' },
  { scene: 'garage', id: 'slow' },
  ...fight(...BLADED),
  // En el orden del camino, para que el robot no vaya y venga.
  { scene: 'island', id: 'config' },
  { scene: 'island', id: 'solo' },
  { scene: 'island', id: 'royale' },
  { scene: 'island', id: 'dos' },
  { scene: 'island', id: 'retos' },
  { scene: 'island', id: 'referee' },
  { scene: 'island', id: 'rules' },
  { scene: 'island', id: 'areas' },
  { scene: 'tour', id: 'map' },
  { scene: 'tour', id: 'win' },
  { scene: 'tour', id: 'go' },
];

/** Lo que resalta cada paso que no es de pelea. */
const TARGETS: Record<string, string> = {
  slot: '#garage .slots [data-slot="laterales"]',
  part: '#garage .options [data-source="estreno"]',
  slow: '#garage .bars',
  rules: '#island-ui .rules',
  areas: '#island-ui .areas',
  win: '#tour-prize',
  go: '#tour-fight',
};
const PRESS = ['slot', 'part', 'go'];
/** Para no tapar el robot del taller ni la tarjeta del rival. */
const AT: Record<string, Bubble['at']> = { bench: 'right', slow: 'right', map: 'top' };

export class Tutorial {
  private readonly panel: TutorialPanel;
  private readonly steps: Step[];
  private at = -1;
  /** Lección en curso, o null fuera del ring. */
  lesson: Lesson | null = null;

  constructor(
    private readonly doc: Document,
    private readonly host: TutorialHost,
  ) {
    this.steps = STEPS;
    this.panel = new TutorialPanel(
      doc,
      () => this.next(),
      () => this.finish(!this.last),
      // El toque termina de llegar a su botón antes de pasar al paso que sigue.
      () => (this.last ? this.finish(false) : window.setTimeout(() => this.next(), 0)),
    );
  }

  /** Para las pruebas y los estilos: en qué paso va. */
  get step(): string {
    return this.steps[this.at]?.id ?? '';
  }

  get bladed(): boolean {
    return BLADED.includes(this.step as LessonId);
  }

  start(): void {
    this.next();
  }

  /** «Reiniciar» de la pausa: la misma lección desde el principio. */
  retry(): void {
    this.at--;
    this.next();
  }

  /** Para pruebas: va directo a ese paso. */
  jump(id: Step['id']): void {
    this.at = this.steps.findIndex((s) => s.id === id) - 1;
    this.next();
  }

  skip(): void {
    this.finish(!this.last);
  }

  /** Un paso de la pelea. */
  stepFight(intent: Intent): BoutEvent[] {
    const events = stepLesson(this.lesson!, intent);
    if (isOver(this.lesson!)) this.next();
    return events;
  }

  /** Cada cuadro. */
  update(): void {
    if (this.steps[this.at].scene === 'prize') {
      if (!this.host.prizeOpen()) this.next();
      return;
    }
    if (this.lesson) this.panel.show(this.fightBubble(this.lesson));
    else this.panel.place();
  }

  private get last(): boolean {
    return this.at === this.steps.length - 1;
  }

  private next(): void {
    const from = this.steps[this.at]?.scene;
    const s = this.steps[++this.at];
    const { host } = this;
    this.doc.body.dataset.tutorial = s.id;
    host.step(s.id);
    this.lesson = null;
    if (s.scene === 'fight') {
      const [me, rival] = host.stats(this.bladed);
      this.lesson = createLesson(s.id, host.arena, me, rival, Math.floor(Math.random() * 2 ** 31));
      host.fight(this.lesson);
      this.panel.show(this.fightBubble(this.lesson));
      return;
    }
    if (s.scene === 'prize') {
      this.panel.hide();
      host.givePrize();
      return;
    }
    if (from !== s.scene) host[s.scene === 'garage' ? 'garage' : s.scene === 'island' ? 'island' : 'tournament']();
    const { id } = s;
    const station = s.scene === 'island' && id !== 'rules' && id !== 'areas' ? (id as StationId) : null;
    if (station === 'garaje') host.arriveAtWorkshop();
    else if (station) host.goTo(station);
    this.panel.show({
      text: t((id === 'areas' ? `tut.areas.${host.touch ? 'touch' : 'keys'}` : `tut.${id}`) as TextKey),
      target: TARGETS[id],
      spot: station ? () => host.stationSpot(station) : undefined,
      press: PRESS.includes(id),
      next: !PRESS.includes(id),
      nextText: id === 'garaje' ? t('tut.enter') : undefined,
      dim: true,
      at: AT[id],
      last: this.last,
    });
  }

  private fightBubble(l: Lesson): Bubble {
    const { touch } = this.host;
    const { read, goal } = LESSONS[l.id];
    const key = l.done ? 'tut.good' : l.after !== null ? 'tut.again' : l.early ? 'tut.early' : `tut.${l.id}`;
    // Las que piden un control lo dicen distinto en computadora y en celular.
    const control = ['move', 'dash', 'push', 'sideHold', 'sidePush'].includes(l.id) && key === `tut.${l.id}`;
    return {
      text: t((control ? `${key}.${touch ? 'touch' : 'keys'}` : key) as TextKey),
      title: l.id === 'move' && !l.done ? t('tut.welcome') : undefined,
      count: goal > 1 ? `${Math.min(l.count, goal)} / ${goal}` : undefined,
      next: read,
      fight: true,
      // La cuchilla roja queda en la orilla de arriba.
      at: l.id === 'sideEdge' ? 'bottom' : undefined,
      small: l.id === 'round' && l.after === null && l.bout.clock > 90,
      target: l.done ? undefined : l.id === 'heat' ? '.player.p0 .heat' : touch && !read && l.id !== 'round' ? (l.id === 'move' ? '#touch-controls .stick' : '#touch-controls .dash') : undefined,
    };
  }

  private finish(skipped: boolean): void {
    this.lesson = null;
    this.panel.hide();
    this.panel.dispose();
    delete this.doc.body.dataset.tutorial;
    this.host.end(skipped);
  }

  dispose(): void {
    this.panel.hide();
    this.panel.dispose();
  }
}
