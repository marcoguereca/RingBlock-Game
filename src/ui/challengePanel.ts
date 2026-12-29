// La pantalla del reto del día, encima del ring del referee: una frase, la racha y un botón grande.

import type { ChallengeStage } from './challengeStage';

export interface ChallengeView {
  stage: ChallengeStage;
  /** Lo que dice el referee. */
  say: string;
  /** Nombre del robot que vas a usar. */
  robot: string;
  /** Racha: cómo está el fuego, cuántos días y la semana. */
  mood: 'on' | 'off' | 'sad';
  count: number;
  label: string;
  week: { letter: string; done: boolean; today: boolean }[];
  weekLabel: string;
  shields: number;
  shieldsLabel: string;
  button: string;
  /** Enlace para volver a jugar cuando ya se cumplió. */
  more: string | null;
  /** Festejo de la primera victoria del día. */
  party: { days: string; milestone: string | null; fact: string } | null;
}

export interface ChallengeActions {
  back(): void;
  play(): void;
  /** -1 = robot anterior, 1 = siguiente. */
  pick(step: number): void;
  share(): void;
  records(): void;
  /** Cierra el festejo. */
  next(): void;
}

export class ChallengePanel {
  private readonly panel: HTMLElement;
  private stage: ChallengeStage = 'ready';
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || !this.root.getElementById('settings')!.hidden) return;
    // Escape sí respeta que otro panel ya lo haya usado. Las flechas no: el teclado de la pelea las
    // marca siempre como suyas.
    if (e.code === 'Escape') {
      if (e.defaultPrevented) return;
      this.actions.back();
    } else if (!this.root.getElementById('controls-panel')!.hidden || this.stage === 'celebrate') return;
    else if (e.code === 'ArrowLeft') this.actions.pick(-1);
    else if (e.code === 'ArrowRight') this.actions.pick(1);
    else return;
    e.preventDefault();
  };

  constructor(
    private readonly root: Document,
    private readonly actions: ChallengeActions,
  ) {
    this.panel = this.el('challenge');
    this.el('challenge-back').addEventListener('click', () => actions.back());
    this.el('challenge-play').addEventListener('click', () => (this.stage === 'done' ? actions.share() : actions.play()));
    this.el('challenge-more').addEventListener('click', () => actions.play());
    this.el('challenge-robot').addEventListener('click', () => actions.pick(1));
    this.el('challenge-records').addEventListener('click', () => actions.records());
    this.el('challenge-continue').addEventListener('click', () => actions.next());
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.panel.hidden;
  }

  /** Se está viendo el festejo: la escena 3D cambia con él. */
  get celebrating(): boolean {
    return this.visible && this.stage === 'celebrate';
  }

  show(view: ChallengeView): void {
    const opening = this.panel.hidden || this.stage !== view.stage;
    this.stage = view.stage;
    this.text('challenge-say', view.say);
    this.el('challenge-robot').title = view.robot;
    this.showStreak(view);
    const play = this.el('challenge-play');
    play.textContent = view.button;
    play.classList.toggle('blue', view.stage === 'done');
    this.text('challenge-more', view.more);
    this.text('challenge-note', '');
    const party = this.el('challenge-party');
    party.hidden = !view.party;
    this.text('party-days', view.party?.days ?? null);
    this.text('challenge-milestone', view.party?.milestone ?? null);
    this.text('challenge-fact', view.party?.fact ?? null);
    // Durante el festejo, lo de atrás no recibe el foco del teclado.
    for (const behind of this.panel.querySelectorAll<HTMLElement>(':scope > :not(#challenge-party)')) behind.inert = !!view.party;
    this.panel.dataset.stage = view.stage;
    this.panel.hidden = false;
    // El foco va al botón grande al abrir o al cambiar de momento; al cambiar de robot se queda donde está.
    if (opening) this.el(view.party ? 'challenge-continue' : 'challenge-play').focus();
  }

  /** Aviso corto bajo los botones ("¡Copiado!" o el texto para copiar a mano). */
  note(text: string): void {
    this.text('challenge-note', text);
  }

  hide(): void {
    this.panel.hidden = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }

  private showStreak(view: ChallengeView): void {
    this.panel.dataset.mood = view.mood;
    this.text('streak-count', String(view.count));
    this.text('streak-label', view.label);
    const shields = this.el('streak-shields');
    shields.hidden = !view.shields;
    shields.setAttribute('aria-label', view.shieldsLabel);
    shields.replaceChildren(...Array.from({ length: view.shields }, () => this.root.createElement('i')));
    const week = this.el('streak-week');
    week.setAttribute('aria-label', view.weekLabel);
    week.replaceChildren(
      ...view.week.map((day) => {
        const li = this.root.createElement('li');
        li.classList.toggle('done', day.done);
        li.classList.toggle('today', day.today);
        const letter = this.root.createElement('span');
        letter.textContent = day.letter;
        li.append(letter, this.root.createElement('i'));
        return li;
      }),
    );
  }

  private el(id: string): HTMLElement {
    return this.root.getElementById(id)!;
  }

  private text(id: string, value: string | null): void {
    const el = this.el(id);
    el.textContent = value ?? '';
    el.hidden = !value;
  }
}
