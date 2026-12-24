// Panel del reto del día, encima del estadio: la regla antes de jugar y, al volver, cómo te fue.

export interface ChallengeView {
  rule: string;
  desc: string;
  foe: string;
  /** Mejor tiempo de hoy y racha. */
  mark: string;
  robot: string;
  play: string;
  outcome: string | null;
  won: boolean;
  /** Racha: cómo está el fuego, cuántos días y la semana. */
  mood: 'on' | 'off' | 'sad';
  streak: string;
  streakState: string;
  week: { letter: string; done: boolean; today: boolean }[];
  weekLabel: string;
  /** Primera vez que se cumple hoy: se festeja. */
  celebrate: boolean;
  milestone: string | null;
  fact: string | null;
  canShare: boolean;
}

export interface ChallengeActions {
  back(): void;
  play(): void;
  /** -1 = robot anterior, 1 = siguiente. */
  pick(step: number): void;
  share(): void;
}

export class ChallengePanel {
  private readonly panel: HTMLElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.visible || !this.root.getElementById('settings')!.hidden) return;
    // Escape sí respeta que otro panel ya lo haya usado. Las flechas no: el teclado de la pelea las
    // marca siempre como suyas.
    if (e.code === 'Escape') {
      if (e.defaultPrevented) return;
      this.actions.back();
    } else if (!this.root.getElementById('controls-panel')!.hidden) return;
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
    this.el('challenge-play').addEventListener('click', () => actions.play());
    this.el('challenge-prev').addEventListener('click', () => actions.pick(-1));
    this.el('challenge-next').addEventListener('click', () => actions.pick(1));
    this.el('challenge-share').addEventListener('click', () => actions.share());
    window.addEventListener('keydown', this.onKey);
  }

  get visible(): boolean {
    return !this.panel.hidden;
  }

  show(view: ChallengeView): void {
    this.text('challenge-rule', view.rule);
    this.text('challenge-desc', view.desc);
    this.text('challenge-foe', view.foe);
    this.text('challenge-mark', view.mark);
    this.text('challenge-robot', view.robot);
    this.text('challenge-play', view.play);
    this.text('challenge-note', '');
    this.text('challenge-outcome', view.outcome);
    this.text('challenge-milestone', view.milestone);
    this.showStreak(view);
    this.text('challenge-fact', view.fact);
    this.el('challenge-outcome').classList.toggle('won', view.won);
    this.el('challenge-share').hidden = !view.canShare;
    // El foco va a «Jugar» solo al abrir: al cambiar de robot se queda en la flecha.
    const opening = this.panel.hidden;
    this.panel.hidden = false;
    if (opening) this.el('challenge-play').focus();
  }

  /** Aviso corto bajo los botones ("¡Copiado!" o el texto para copiar a mano). */
  note(text: string): void {
    this.text('challenge-note', text);
  }

  hide(): void {
    this.panel.hidden = true;
    this.el('streak').classList.remove('celebrate');
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
  }

  private showStreak(view: ChallengeView): void {
    const box = this.el('streak');
    box.dataset.mood = view.mood;
    box.classList.toggle('celebrate', view.celebrate);
    this.text('streak-count', view.streak);
    this.text('streak-state', view.streakState);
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
