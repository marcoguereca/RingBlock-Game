// Efectos de sonido fabricados con código (Web Audio): sin archivos ni licencias.
// El navegador solo deja sonar después de que el jugador toca una tecla o la pantalla.

type Wave = OscillatorType;

/**
 * En modo silencio el iPhone calla el audio web, salvo que la página diga que reproduce sonido.
 * Solo Safari tiene `audioSession` (iOS 16.4 o más nuevo); en los demás no hace nada.
 */
function playEvenInSilentMode(): void {
  if (typeof navigator === 'undefined') return;
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
}

/** Un instante de silencio: en iPhones viejos es lo que de verdad abre la salida de audio. */
function playSilence(c: AudioContext): void {
  if (!c.createBufferSource) return;
  const src = c.createBufferSource();
  src.buffer = c.createBuffer(1, 1, 22050);
  src.connect(c.destination);
  src.start(0);
}

export class Sfx {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private volume = 0.64;
  private readonly whines = new Map<number, { osc: OscillatorNode; gain: GainNode }>();
  /** ¿El motor actual se creó dentro de un toque o una tecla? */
  private fromGesture = false;
  /** Quienes esperan a que se pueda oír. */
  private readonly waiting = new Set<() => void>();
  private readonly prime = () => this.ensure();
  private readonly unlock = () => this.unlockNow();

  constructor() {
    // En celulares, lo que cuenta como permiso para sonar es el toque completo (clic o al levantar el
    // dedo); al apoyarlo (pointerdown) todavía no.
    window.addEventListener('pointerdown', this.prime);
    window.addEventListener('keydown', this.unlock);
    window.addEventListener('click', this.unlock);
    window.addEventListener('touchend', this.unlock);
  }

  /**
   * Para llamar dentro de un toque o una tecla. Si el motor sigue callado y se creó solo, al cargar la
   * página (o el sistema lo interrumpió), se cambia por uno nuevo: el iPhone no siempre revive el viejo.
   */
  unlockNow(): void {
    const old = this.ctx;
    if (old && old.state !== 'running' && (!this.fromGesture || (old.state as string) === 'interrupted')) {
      this.ctx = null;
      this.out = null;
      this.noiseBuf = null;
      this.whines.clear();
      void old.close?.().catch(() => {});
    }
    const born = !this.ctx;
    const c = this.ensure();
    if (!c) return;
    if (born) this.fromGesture = true;
    if (c.state !== 'running') playSilence(c);
    this.flush();
  }

  /** Para el botón «Probar sonido»: qué dice el navegador. */
  get status(): string {
    return this.ctx?.state ?? 'sin crear';
  }

  /** Llama a `fn` una vez cuando ya se pueda oír: enseguida, o con el primer toque o tecla. */
  whenAudible(fn: () => void): void {
    const c = this.ensure();
    if (!c) return;
    if (c.state === 'running') return fn();
    this.waiting.add(fn);
  }

  private flush(): void {
    if (this.ctx?.state !== 'running') return;
    const ready = [...this.waiting];
    this.waiting.clear();
    ready.forEach((fn) => fn());
  }

  /** ¿Ya se puede oír algo? (el navegador lo permite). No crea nada. */
  get audible(): boolean {
    return this.ctx?.state === 'running';
  }

  /** master y efectos de 0 a 100. */
  setVolume(master: number, sfx: number): void {
    this.volume = (master / 100) * (sfx / 100);
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
  }

  // --- Sonidos del juego -------------------------------------------------------------------

  roll(): void {
    this.tone('sawtooth', 85, 120, 0.12, 0.05, 500);
  }

  bump(): void {
    this.tone('sine', 150, 55, 0.14, 0.35);
    this.noise(0.05, 0.12, 2500, 'highpass');
  }

  push(strength = 1): void {
    this.tone('square', 330, 250, 0.16, 0.1 * strength, 2200);
    this.tone('square', 487, 380, 0.12, 0.07 * strength, 2200);
    this.noise(0.09, 0.18 * strength, 3000, 'highpass');
  }

  clash(): void {
    this.tone('square', 260, 180, 0.4, 0.14, 1800);
    this.tone('square', 391, 300, 0.35, 0.1, 1800);
    this.noise(0.25, 0.3, 1800, 'bandpass');
  }

  /** Zumbido que sube mientras se carga la embestida. */
  chargeStart(robot: number, seconds: number): void {
    const c = this.ensure();
    if (!c || !this.out) return;
    this.chargeStop(robot);
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    const filter = c.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(720, t + seconds);
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.08);
    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + 6);
    this.whines.set(robot, { osc, gain });
  }

  chargeStop(robot: number): void {
    const w = this.whines.get(robot);
    if (!w || !this.ctx) return;
    const t = this.ctx.currentTime;
    w.gain.gain.cancelScheduledValues(t);
    w.gain.gain.setTargetAtTime(0, t, 0.03);
    w.osc.stop(t + 0.15);
    this.whines.delete(robot);
  }

  isCharging(robot: number): boolean {
    return this.whines.has(robot);
  }

  dash(): void {
    this.sweep(0.28, 0.25, 500, 2600);
  }

  teeter(): void {
    const c = this.ensure();
    if (!c || !this.out) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 620;
    lfo.frequency.value = 13;
    lfoGain.gain.value = 80;
    lfo.connect(lfoGain).connect(osc.frequency);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.36);
    lfo.stop(t + 0.36);
  }

  saved(): void {
    this.tone('triangle', 520, 880, 0.12, 0.12);
  }

  fall(): void {
    this.tone('sine', 700, 110, 0.6, 0.18);
  }

  splash(): void {
    this.noise(0.45, 0.35, 900, 'lowpass');
    this.tone('sine', 220, 80, 0.25, 0.15);
  }

  /** Golpe sordo de un tallo de bambú que cae. */
  thud(): void {
    this.tone('sine', 120, 45, 0.3, 0.4);
    this.tone('triangle', 340, 180, 0.08, 0.08);
    this.noise(0.12, 0.2, 900, 'lowpass');
  }

  /** Salir volando: silbido que sube. */
  launch(): void {
    this.tone('square', 240, 1100, 0.32, 0.09, 2600);
    this.sweep(0.4, 0.12, 500, 2400);
  }

  /** Crujido que avisa que algo va a caer o a hundirse. */
  creak(): void {
    this.tone('sawtooth', 210, 160, 0.35, 0.05, 900);
    this.noise(0.3, 0.06, 1400, 'bandpass');
  }

  /** Silbido creciente: se viene una ráfaga de viento. */
  windWarn(): void {
    this.sweep(0.8, 0.07, 300, 900);
  }

  /** Ráfaga de viento. */
  gust(): void {
    this.noise(0.7, 0.25, 700, 'bandpass');
    this.sweep(0.5, 0.06, 900, 250);
  }

  /** Escarcha que aparece (aviso del hielo): tintineo agudo. */
  frost(): void {
    this.notes([1568, 2093, 2637], 0.06, 0.04);
  }

  /** El hielo se congela: crujido brillante. */
  freeze(): void {
    this.noise(0.25, 0.12, 5000, 'highpass');
    this.tone('triangle', 2400, 1800, 0.15, 0.05);
  }

  /** Resbalón en el hielo. */
  slide(): void {
    this.noise(0.22, 0.08, 3000, 'bandpass');
  }

  /** Burbujeo de lava cuando las casillas se derriten. */
  sizzle(): void {
    this.noise(0.6, 0.22, 4000, 'highpass');
    this.tone('sine', 90, 60, 0.4, 0.2);
  }

  collapse(): void {
    this.noise(0.5, 0.3, 220, 'lowpass');
  }

  alarm(): void {
    this.tone('square', 880, 880, 0.09, 0.07, 3000);
    this.tone('square', 660, 660, 0.09, 0.07, 3000, 0.13);
  }

  countdown(): void {
    this.tone('square', 660, 660, 0.09, 0.08, 3000);
  }

  go(): void {
    this.tone('square', 990, 990, 0.28, 0.09, 3000);
  }

  roundWin(): void {
    this.notes([523, 784], 0.12, 0.1);
  }

  matchWin(): void {
    this.notes([523, 659, 784, 1047], 0.13, 0.11);
  }

  ui(): void {
    this.tone('triangle', 700, 900, 0.06, 0.08);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.unlock);
    window.removeEventListener('pointerdown', this.prime);
    window.removeEventListener('click', this.unlock);
    window.removeEventListener('touchend', this.unlock);
    void this.ctx?.close();
  }

  // --- Piezas básicas -----------------------------------------------------------------------

  /** El contexto de audio, compartido con la música. */
  context(): AudioContext | null {
    return this.ensure();
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      playEvenInSilentMode();
      this.ctx = new Ctor();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume;
      this.out.connect(this.ctx.destination);
      this.ctx.addEventListener?.('statechange', () => this.flush());
    }
    // El iPhone lo deja en 'interrupted' (no 'suspended') tras una llamada o al cambiar de app.
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private tone(type: Wave, from: number, to: number, dur: number, vol: number, lowpass?: number, delay = 0): void {
    const c = this.ensure();
    if (!c || !this.out || this.volume <= 0) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    let node: AudioNode = osc;
    if (lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      node = node.connect(f);
    }
    node.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private notes(freqs: number[], step: number, vol: number): void {
    freqs.forEach((f, i) => this.tone('square', f, f, step * 1.6, vol, 3500, i * step));
  }

  private noiseBuffer(c: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  private noise(dur: number, vol: number, freq: number, type: BiquadFilterType): void {
    const c = this.ensure();
    if (!c || !this.out || this.volume <= 0) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(gain).connect(this.out);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private sweep(dur: number, vol: number, from: number, to: number): void {
    const c = this.ensure();
    if (!c || !this.out || this.volume <= 0) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(gain).connect(this.out);
    src.start(t);
    src.stop(t + dur + 0.02);
  }
}
