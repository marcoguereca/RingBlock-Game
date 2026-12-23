import { TICK_RATE } from '../data/timing';
import { timeLeftTicks, type BoutState } from '../rules/bout';

// HUD de la pelea: reloj, asalto, marcador, barras de carga, cuenta regresiva y avisos.
// Solo lee el estado de la partida; no contiene reglas.

const GO_TICKS = 25; // cuánto se ve "¡YA!"
/** Nombre con artículo, para los avisos ("¡Gana el Jugador 1!", "¡Gana la computadora!"). */
let NAMES = ['el Jugador 1', 'el Jugador 2'];

/**
 * Contra la computadora, el jugador 2 se llama "Computadora" en la barra y en los avisos; en el
 * torneo, con el nombre del rival ("¡Gana Koi!").
 */
export function setCpuOpponent(cpu: boolean, rivalName: string | null = null): void {
  NAMES = ['el Jugador 1', rivalName ?? (cpu ? 'la computadora' : 'el Jugador 2')];
  const el = document.getElementById('hud-name-1');
  if (el) el.textContent = rivalName ?? (cpu ? 'Computadora' : 'Jugador 2');
}

export class Hud {
  private readonly bars: HTMLElement[];
  private readonly pips: HTMLElement[][];
  private readonly clock: HTMLElement;
  private readonly roundLabel: HTMLElement;
  private readonly modeLabel: HTMLElement;
  private readonly alert: HTMLElement;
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
    this.bars = [0, 1].map((i) => el(`charge-${i}`));
    this.pips = [0, 1].map((i) => Array.from(el(`pips-${i}`).querySelectorAll('i')) as HTMLElement[]);
    this.clock = el('clock');
    this.roundLabel = el('round-label');
    this.modeLabel = el('mode-label');
    this.alert = el('alert');
    this.callout = el('callout');
    this.calloutTitle = el('callout-title');
    this.calloutSub = el('callout-sub');
    this.matchOver = el('match-over');
    this.matchTitle = el('match-title');
    this.matchScore = el('match-score');
  }

  setTip(tip: string | null): void {
    this.tip = tip;
    this.last = '';
  }

  update(bout: BoutState): void {
    const { match, mode } = bout;

    // Barras de carga (cambian cada cuadro).
    match.robots.forEach((r, i) => {
      const bar = this.bars[i];
      if (!bar) return;
      const max = Math.round(r.stats.chargeMaxTicks * mode.chargeTimeMult);
      const min = Math.round(r.stats.chargeMinTicks * mode.chargeTimeMult);
      bar.style.transform = `scaleX(${r.mode === 'charging' ? r.charge / max : 0})`;
      bar.classList.toggle('ready', r.mode === 'charging' && r.charge >= min);
    });

    // El resto solo se toca cuando cambia algo visible.
    const secs = Math.ceil(timeLeftTicks(bout) / TICK_RATE);
    const callout = this.calloutFor(bout);
    const alert = this.alertFor(bout);
    const key = [secs, bout.round, bout.repeats, bout.wins.join(), bout.phase, callout?.join('|'), alert, mode.id].join(';');
    if (key === this.last) return;
    this.last = key;

    this.clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    this.clock.classList.toggle('low', bout.phase === 'fighting' && secs <= 10);
    this.roundLabel.textContent = `Asalto ${bout.round}${bout.repeats ? ' · repetición' : ''}`;
    this.modeLabel.textContent = mode.id === 'pro' ? 'Clásico' : 'Arcade';
    bout.wins.forEach((w, i) => this.pips[i]?.forEach((p, k) => p.classList.toggle('on', k < w)));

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
    this.matchOver.hidden = !over;
    if (over && bout.matchWinner !== null) {
      this.matchTitle.textContent = `¡Gana ${NAMES[bout.matchWinner]}!`;
      this.matchTitle.dataset.who = String(bout.matchWinner);
      this.matchScore.textContent = `${bout.wins[0]} – ${bout.wins[1]}`;
    }
  }

  /** [título, subtítulo, quién (para el color)] o null. */
  private calloutFor(bout: BoutState): [string, string, string] | null {
    if (bout.phase === 'countdown') return [String(Math.ceil(bout.phaseTicks / TICK_RATE)), `Asalto ${bout.round}`, ''];
    if (bout.phase === 'fighting' && bout.clock < GO_TICKS) return ['¡YA!', `Asalto ${bout.round}`, ''];
    if (bout.phase === 'roundOver' && bout.lastResult) {
      const r = bout.lastResult;
      if (r.reason === 'out') return [`Asalto para ${NAMES[r.winner]}`, `${bout.wins[0]} – ${bout.wins[1]}`, String(r.winner)];
      if (r.reason === 'draw') return ['¡Empate!', 'Se repite el asalto', ''];
      return ['¡Tiempo!', 'Se repite el asalto', ''];
    }
    return null;
  }

  private alertFor(bout: BoutState): string | null {
    const { mode } = bout;
    if (bout.phase === 'fighting' && this.tip && bout.hazard.def && bout.clock < 3 * TICK_RATE) return this.tip;
    if (bout.phase !== 'fighting' || !mode.shrink) return null;
    if (bout.clock >= mode.roundTicks) return '¡Muerte súbita!';
    if (bout.clock >= mode.shrinkStartTicks) return '¡El ring se encoge!';
    return null;
  }
}
