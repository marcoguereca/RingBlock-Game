// El medidor: decide si algo se manda y nunca deja pasar un error al juego ni lo hace esperar.
import { SOURCES, type Arrival, type Source } from './rules';

export type ProgressStep = 'empieza' | 'gana' | 'pierde';
export interface Sink {
  design(id: string, value?: number): void;
  progress(step: ProgressStep, what: string, detail?: string): void;
  error(name: string): void;
  /** Al fondo / de vuelta. */
  pause(): void;
  resume(): void;
  /** Deja de mandar en ese instante. */
  off(): void;
}
export interface MetricsOptions {
  /** canMeasure(...) */
  allowed: boolean;
  /** La casilla. */
  on: boolean;
  arrival: Arrival;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'> | null;
  load: (source: Source) => Promise<Sink>;
}
export const METRICS_KEY = 'ringblock.metrics';

/** El paquete guarda lo suyo bajo este prefijo. */
const SDK_PREFIX = 'GA::';
/** Lo que el paquete no ha podido mandar: `GA::<clave>::ga_event`. */
const SDK_BACKLOG = '::ga_event';
/** Letras, unos 60 KB. */
const MAX_BACKLOG = 60_000;
const MAX_WAITING = 50;
const MAX_ERRORS = 5;
const ERROR_NAME = /^[A-Za-z]{1,40}$/;

interface State { source: Source; fights: number }

function attempt(action: () => void): void {
  try {
    action();
  } catch {
    // Medir nunca es motivo para romper el juego.
  }
}

export class Metrics {
  readonly available: boolean;
  private readonly options: MetricsOptions;
  /** Apagado para el resto de la visita: volver a encender cuenta desde la próxima. */
  private stopped: boolean;
  private sink: Sink | null = null;
  private waiting: ((sink: Sink) => void)[] = [];
  private starting: Promise<void> | null = null;
  private state: State | null = null;
  private asleep = false;
  private errors = 0;

  constructor(options: MetricsOptions) {
    this.options = options;
    this.available = options.allowed;
    this.stopped = !options.allowed || !options.on;
  }

  start(): Promise<void> {
    return (this.starting ??= this.open());
  }

  track(id: string, value?: number): void {
    this.send((sink) => sink.design(id, value));
  }

  progress(step: ProgressStep, what: 'torneo' | 'reto' | 'semanal', detail?: string): void {
    this.send((sink) => sink.progress(step, what, detail));
  }

  fightOver(): void {
    if (this.stopped) return;
    const state = this.read();
    // Pasada la tercera ya no hay nada que apuntar.
    if (state.fights >= 3) return;
    state.fights += 1;
    this.write(state);
    if (state.fights !== 2) this.track(`hito:pelea${state.fights}`);
  }

  error(reason: unknown): void {
    if (this.stopped || this.errors >= MAX_ERRORS) return;
    this.errors += 1;
    // Solo el tipo: el mensaje puede traer datos de la persona.
    let name = 'Desconocido';
    attempt(() => {
      if (reason instanceof Error && ERROR_NAME.test(reason.name)) name = reason.name;
    });
    this.send((sink) => sink.error(name));
  }

  setOn(on: boolean): void {
    if (on) return;
    this.stopped = true;
    this.waiting = [];
    // Primero deja de mandar y después se borra, para que no se vuelva a guardar nada.
    attempt(() => this.sink?.off());
    this.forget();
  }

  hidden(): void {
    if (this.asleep) return;
    this.asleep = true;
    if (!this.stopped) attempt(() => this.sink?.pause());
  }

  visible(): void {
    if (!this.asleep) return;
    this.asleep = false;
    if (!this.stopped) attempt(() => this.sink?.resume());
  }

  private async open(): Promise<void> {
    if (this.stopped) {
      // También en aperturas siguientes: el paquete pudo reescribir sus claves al cerrar.
      this.forget();
      return;
    }
    try {
      const state = this.read();
      this.write(state);
      // Con GameAnalytics bloqueado lo pendiente crece sin fin y el paquete lo reescribe entero
      // cada 8 segundos: eso traba el juego.
      this.drop((key, value) => key.startsWith(SDK_PREFIX) && key.endsWith(SDK_BACKLOG) && value().length > MAX_BACKLOG);
      const sink = await this.options.load(state.source);
      if (this.stopped) {
        // La casilla se apagó mientras se bajaba.
        attempt(() => sink.off());
        this.forget();
        return;
      }
      this.sink = sink;
      const { link } = this.options.arrival;
      if (link !== null) this.send((s) => s.design(`llegada:${link}`));
      this.waiting.forEach((event) => this.send(event));
      this.waiting = [];
      if (this.asleep) attempt(() => sink.pause());
    } catch {
      // Bloqueado o sin red: esta visita no se mide.
      this.stopped = true;
      this.waiting = [];
    }
  }

  private send(event: (sink: Sink) => void): void {
    if (this.stopped) return;
    const sink = this.sink;
    if (sink) attempt(() => event(sink));
    else if (this.waiting.length < MAX_WAITING) this.waiting.push(event);
  }

  /** La primera llegada manda: lo guardado gana a la de ahora. */
  private read(): State {
    if (this.state) return this.state;
    let source = this.options.arrival.source;
    let fights = 0;
    attempt(() => {
      const saved = JSON.parse(this.options.storage?.getItem(METRICS_KEY) ?? 'null') as Partial<State> | null;
      if (SOURCES.includes(saved?.source as Source)) source = saved!.source as Source;
      if (Number.isInteger(saved?.fights) && saved!.fights! > 0) fights = saved!.fights!;
    });
    return (this.state = { source, fights });
  }

  private write(state: State): void {
    attempt(() => this.options.storage?.setItem(METRICS_KEY, JSON.stringify(state)));
  }

  private forget(): void {
    this.state = null;
    this.drop((key) => key === METRICS_KEY || key.startsWith(SDK_PREFIX));
  }

  /** Borra del guardado lo que cumpla. */
  private drop(unwanted: (key: string, value: () => string) => boolean): void {
    attempt(() => {
      const storage = this.options.storage;
      if (!storage) return;
      // Primero se juntan: al borrar se recorren los índices.
      const keys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key !== null && unwanted(key, () => storage.getItem(key) ?? '')) keys.push(key);
      }
      keys.forEach((key) => storage.removeItem(key));
    });
  }
}
