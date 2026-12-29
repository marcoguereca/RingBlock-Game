import { TICK_RATE } from '../data/timing';
import { timeLeftTicks, type BoutState } from '../rules/bout';
import { t } from '../i18n';
import type { MatchState, ModeConfig } from '../rules/types';
import type { WaitRoom } from '../game/waitRoom';

// HUD de la pelea: reloj, asalto, marcador, barras de carga, cuenta regresiva y avisos.
// Solo lee el estado de la partida; no contiene reglas.

const GO_TICKS = 25; // cuánto se ve "¡YA!"
/** Un lugar del marcador: el nombre de su tarjeta y cómo se le dice en los avisos. */
export interface Seat {
  label: string;
  /** Con artículo, para "Asalto para el Jugador 1". */
  spoken: string;
  /** El título si gana la partida. */
  wins: string;
}

/** La marca como se lee: bloques, o segundos con un decimal. */
const amount = (game: 'paint' | 'falling', value: number) => (game === 'paint' ? value : (value / TICK_RATE).toFixed(1));

export class Hud {
  private readonly bars: HTMLElement[];
  private readonly heats: HTMLElement[];
  private readonly pips: HTMLElement[][];
  private readonly cards: HTMLElement[];
  private readonly names: HTMLElement[];
  private spoken: string[] = [];
  private wins: string[] = [];
  private readonly clock: HTMLElement;
  private readonly roundLabel: HTMLElement;
  private readonly modeLabel: HTMLElement;
  private readonly alert: HTMLElement;
  private readonly note: HTMLElement;
  private readonly callout: HTMLElement;
  private readonly calloutTitle: HTMLElement;
  private readonly calloutSub: HTMLElement;
  private readonly matchOver: HTMLElement;
  private readonly matchTitle: HTMLElement;
  private readonly matchScore: HTMLElement;
  private last = '';
  /** Aviso del ambiente al empezar ("¡Caen tallos!"), solo donde hay peligro. */
  private tip: string | null = null;

  constructor(root: Document) {
    const el = (id: string) => root.getElementById(id)!;
    const all = [0, 1, 2, 3];
    this.bars = all.map((i) => el(`charge-${i}`));
    this.heats = all.map((i) => el(`heat-${i}`));
    this.pips = all.map((i) => Array.from(el(`pips-${i}`).querySelectorAll('i')) as HTMLElement[]);
    this.names = all.map((i) => el(`hud-name-${i}`));
    this.cards = this.names.map((n) => n.closest<HTMLElement>('.player')!);
    this.clock = el('clock');
    this.roundLabel = el('round-label');
    this.modeLabel = el('mode-label');
    this.alert = el('alert');
    this.note = el('rule-note');
    this.callout = el('callout');
    this.calloutTitle = el('callout-title');
    this.calloutSub = el('callout-sub');
    this.matchOver = el('match-over');
    this.matchTitle = el('match-title');
    this.matchScore = el('match-score');
  }

  /** Quién pelea: una tarjeta por robot. */
  setSeats(seats: Seat[]): void {
    this.spoken = seats.map((s) => s.spoken);
    this.wins = seats.map((s) => s.wins);
    // Con 3 o 4 las tarjetas son más angostas, para no tapar el ring grande.
    document.body.classList.toggle('crowd', seats.length > 2);
    this.cards.forEach((card, i) => {
      card.hidden = i >= seats.length;
      if (seats[i]) this.names[i].textContent = seats[i].label;
    });
    this.last = '';
  }

  /** La regla del reto del día, fija durante la pelea. null = sin aviso. */
  setNote(note: string | null): void {
    this.note.textContent = note ?? '';
    this.note.hidden = !note;
  }

  setTip(tip: string | null): void {
    this.tip = tip;
    this.last = '';
  }

  /** Colores de las tarjetas (los del piso pintado); sin nada, los de siempre. */
  setColors(colors: string[] = []): void {
    this.cards.forEach((card, i) => (colors[i] ? card.style.setProperty('--c', colors[i]) : card.style.removeProperty('--c')));
  }

  /** El marcador de la sala de espera. */
  updateWait(room: WaitRoom, bout: BoutState): void {
    this.showBars(room.match, bout.mode);
    const { game, score, result, phase } = room;
    const secs = game === 'paint' ? Math.ceil(room.clock / TICK_RATE) : Math.floor(room.clock / TICK_RATE);
    const best = room.bestOf(game);
    const go = phase === 'play' && room.sinceStart < GO_TICKS;
    const key = ['wait', game, room.round, phase, secs, score?.join(), best, go].join(';');
    if (key === this.last) return;
    this.last = key;

    this.clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    this.clock.classList.toggle('low', game === 'paint' && phase === 'play' && secs <= 5);
    this.roundLabel.textContent = t(`wait.${game}`);
    this.modeLabel.textContent = best ? t(`wait.best.${game}`, { n: amount(game, best) }) : t('wait.noBest');
    this.cards[1].hidden = !score;
    this.names[0].textContent = score ? t('wait.you', { n: score[0] }) : t('wait.me');
    if (score) this.names[1].textContent = t('wait.cpu', { n: score[1] });
    this.pips.forEach((list) => list.forEach((p) => (p.hidden = true)));
    this.alert.hidden = true;
    this.matchOver.hidden = true;

    let title = '';
    let sub = '';
    if (phase === 'ready') [title, sub] = [t(`wait.${game}`), t(`wait.${game}.how`)];
    else if (go) title = t('hud.go');
    else if (result) {
      const { value, rival, fresh } = result;
      const text = t(game === 'paint' ? 'wait.painted' : 'wait.lasted', { n: amount(game, value) });
      title = rival === null ? text : t(value > rival ? 'wait.won' : value < rival ? 'wait.lost' : 'wait.tie');
      sub = [rival === null ? '' : text, fresh ? t('wait.fresh') : ''].filter(Boolean).join(' · ');
    }
    this.callout.hidden = !title;
    this.calloutTitle.textContent = title;
    this.calloutSub.textContent = sub;
    this.calloutTitle.dataset.who = '';
    this.callout.dataset.kind = 'result';
  }

  /** Barras de carga y calor (cambian cada cuadro). */
  private showBars(match: MatchState, mode: ModeConfig): void {
    match.robots.forEach((r, i) => {
      const bar = this.bars[i];
      if (!bar) return;
      const max = Math.round(r.stats.chargeMaxTicks * mode.chargeTimeMult);
      const min = Math.round(r.stats.chargeMinTicks * mode.chargeTimeMult);
      bar.style.transform = `scaleX(${r.mode === 'charging' ? r.charge / max : 0})`;
      bar.classList.toggle('ready', r.mode === 'charging' && r.charge >= min);
      const heat = this.heats[i];
      heat.parentElement!.parentElement!.hidden = !mode.heat;
      heat.style.transform = `scaleX(${r.heat.toFixed(3)})`;
    });
  }

  /** `own`: el resultado lo enseña alguien más (en línea). */
  update(bout: BoutState, own = false): void {
    const { match, mode } = bout;
    this.showBars(match, mode);

    // El resto solo se toca cuando cambia algo visible.
    const secs = Math.ceil(timeLeftTicks(bout) / TICK_RATE);
    const callout = this.calloutFor(bout);
    const alert = this.alertFor(bout);
    const key = [secs, bout.round, bout.repeats, bout.wins.join(), bout.phase, callout?.join('|'), alert, mode.id].join(';');
    if (key === this.last) return;
    this.last = key;

    this.clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    this.clock.classList.toggle('low', bout.phase === 'fighting' && secs <= 10);
    this.roundLabel.textContent = t(bout.repeats ? 'hud.roundRepeat' : 'hud.round', { n: bout.round });
    this.modeLabel.textContent = mode.id === 'pro' ? t('rules.classic') : 'Arcade';
    bout.wins.forEach((w, i) => this.pips[i]?.forEach((p, k) => p.classList.toggle('on', k < w)));
    // En el reto del día basta un asalto: sobra el segundo marcador.
    this.pips.forEach((list) => list.forEach((p, k) => (p.hidden = k >= bout.winsNeeded)));

    this.alert.hidden = !alert;
    this.alert.textContent = alert ?? '';

    this.callout.hidden = !callout;
    if (callout) {
      this.calloutTitle.textContent = callout[0];
      this.calloutSub.textContent = callout[1];
      this.calloutTitle.dataset.who = callout[2];
      this.callout.dataset.kind = bout.phase === 'roundOver' ? 'result' : 'count';
    }

    const over = bout.phase === 'matchOver';
    this.matchOver.hidden = !over || own;
    if (over && bout.matchWinner !== null) {
      this.matchTitle.textContent = this.wins[bout.matchWinner];
      this.matchTitle.dataset.who = String(bout.matchWinner);
      this.matchScore.textContent = bout.wins.join(' – ');
    }
  }

  /** [título, subtítulo, quién (para el color)] o null. */
  private calloutFor(bout: BoutState): [string, string, string] | null {
    if (bout.phase === 'countdown') return [String(Math.ceil(bout.phaseTicks / TICK_RATE)), t('hud.round', { n: bout.round }), ''];
    if (bout.phase === 'fighting' && bout.clock < GO_TICKS) return [t('hud.go'), t('hud.round', { n: bout.round }), ''];
    if (bout.phase === 'roundOver' && bout.lastResult) {
      const r = bout.lastResult;
      if (r.reason === 'out') return [t('hud.roundFor', { who: this.spoken[r.winner] }), bout.wins.join(' – '), String(r.winner)];
      // En el reto del día no se repite: ahí se acaba el intento.
      const again = bout.winsNeeded > 1 ? t('hud.replay') : '';
      if (r.reason === 'draw') return [t('hud.draw'), again, ''];
      return [t('hud.time'), again, ''];
    }
    return null;
  }

  private alertFor(bout: BoutState): string | null {
    const { mode } = bout;
    if (bout.phase === 'fighting' && this.tip && bout.hazard.def && bout.clock < 3 * TICK_RATE) return this.tip;
    if (bout.phase !== 'fighting' || !mode.shrink) return null;
    if (bout.clock >= mode.roundTicks) return t('hud.sudden');
    if (bout.clock >= mode.shrinkStartTicks) return t('hud.shrink');
    return null;
  }
}
