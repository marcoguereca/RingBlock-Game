import { TRACKS, type Drum, type Instrument, type TrackId } from '../data/music';

// Toca las piezas de data/music.ts con Web Audio. Las notas se programan un poquito antes de que
// suenen, para que el ritmo no dependa de los cuadros del juego.

/** Con cuánta anticipación se programan las notas (segundos). */
const AHEAD = 0.25;
const EVERY_MS = 60;
/** La música va por debajo de los efectos. */
const LEVEL = 0.55;
/** En pausa y al terminar la partida se oye bajita. */
const DUCKED = 0.3;

interface Voice {
  wave: OscillatorType;
  volume: number;
  /** true = la nota se apaga sola (cuerda, marimba); false = se sostiene lo que dure. */
  plucked: boolean;
  lowpass?: number;
  /** Segundo oscilador más agudo, para el timbre: [veces la frecuencia, volumen]. */
  overtone?: [number, number];
}

const VOICES: Record<Instrument, Voice> = {
  flauta: { wave: 'triangle', volume: 0.16, plucked: false },
  cuerda: { wave: 'triangle', volume: 0.2, plucked: true, overtone: [2, 0.25] },
  marimba: { wave: 'sine', volume: 0.24, plucked: true, overtone: [4, 0.18] },
  bajo: { wave: 'triangle', volume: 0.2, plucked: false, lowpass: 600 },
  rasgueo: { wave: 'square', volume: 0.035, plucked: true, lowpass: 1800 },
};

export function frequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function stepSeconds(track: TrackId): number {
  return 60 / TRACKS[track].bpm / 2;
}

let noiseBuffer: AudioBuffer | null = null;

function noise(c: BaseAudioContext): AudioBuffer {
  if (noiseBuffer?.sampleRate !== c.sampleRate) {
    noiseBuffer = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function envelope(c: BaseAudioContext, out: AudioNode, t: number, dur: number, volume: number, plucked: boolean): GainNode {
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.012);
  if (plucked) gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  else {
    gain.gain.setValueAtTime(volume, t + Math.max(0.012, dur - 0.06));
    gain.gain.linearRampToValueAtTime(0, t + dur);
  }
  gain.connect(out);
  return gain;
}

function playNote(c: BaseAudioContext, out: AudioNode, voice: Voice, midi: number, t: number, dur: number): void {
  const length = voice.plucked ? Math.min(0.6, Math.max(0.22, dur)) : dur;
  const partials: [number, number][] = [[1, voice.volume]];
  if (voice.overtone) partials.push([voice.overtone[0], voice.volume * voice.overtone[1]]);
  for (const [times, volume] of partials) {
    const osc = c.createOscillator();
    osc.type = voice.wave;
    osc.frequency.value = frequency(midi) * times;
    let node: AudioNode = osc;
    if (voice.lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = voice.lowpass;
      node = node.connect(f);
    }
    // El armónico se apaga antes: así suena a golpe de baqueta o de uña.
    node.connect(envelope(c, out, t, times === 1 ? length : length * 0.4, volume, voice.plucked));
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
}

function playDrum(c: BaseAudioContext, out: AudioNode, drum: Drum, t: number): void {
  if (drum === 'bombo' || drum === 'madera') {
    const low = drum === 'bombo';
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(low ? 130 : 900, t);
    osc.frequency.exponentialRampToValueAtTime(low ? 45 : 700, t + 0.1);
    osc.connect(envelope(c, out, t, low ? 0.22 : 0.06, low ? 0.32 : 0.06, true));
    osc.start(t);
    osc.stop(t + 0.25);
    return;
  }
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = drum === 'caja' ? 'bandpass' : 'highpass';
  f.frequency.value = drum === 'caja' ? 1800 : 7000;
  const dur = drum === 'caja' ? 0.12 : 0.04;
  src.connect(f).connect(envelope(c, out, t, dur, drum === 'caja' ? 0.11 : 0.035, true));
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** Programa todo lo que suena en el paso `step` de la pieza, en el momento `t`. */
export function scheduleStep(c: BaseAudioContext, out: AudioNode, id: TrackId, step: number, t: number): void {
  const track = TRACKS[id];
  const i = step % track.steps;
  const seconds = stepSeconds(id);
  for (const [name, line] of Object.entries(track.lines)) {
    for (const n of line.notes) if (n.step === i) playNote(c, out, VOICES[name as Instrument], n.midi, t, n.length * seconds);
  }
  for (const [name, pattern] of Object.entries(track.drums)) if (pattern[i % pattern.length] === 'x') playDrum(c, out, name as Drum, t);
}

export class Music {
  private volume = 0.48;
  private ducked = false;
  private track: TrackId = 'taller';
  /** Cada pieza tiene su propia salida: al cambiar, la anterior se desvanece. */
  private bus: { id: TrackId; gain: GainNode } | null = null;
  private master: GainNode | null = null;
  private step = 0;
  private next = 0;
  private timer = 0;
  /** El navegador solo deja sonar después de una tecla o un toque. */
  private readonly unlock = () => {
    if (!this.timer) this.timer = window.setInterval(() => this.tick(), EVERY_MS);
    this.tick();
  };

  constructor(private readonly context: () => AudioContext | null) {
    window.addEventListener('keydown', this.unlock);
    window.addEventListener('pointerdown', this.unlock);
  }

  /** master y música de 0 a 100. */
  setVolume(master: number, music: number): void {
    this.volume = (master / 100) * (music / 100);
    this.applyLevel();
  }

  setDucked(ducked: boolean): void {
    if (ducked === this.ducked) return;
    this.ducked = ducked;
    this.applyLevel();
  }

  play(track: TrackId): void {
    this.track = track;
  }

  /** Para las pruebas: qué pieza está sonando (null = ninguna todavía). */
  playing(): TrackId | null {
    return this.timer && this.volume > 0 && this.master?.context.state === 'running' ? (this.bus?.id ?? null) : null;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.unlock);
    window.removeEventListener('pointerdown', this.unlock);
    window.clearInterval(this.timer);
    this.timer = 0;
    this.master?.disconnect();
  }

  private level(): number {
    return this.volume * LEVEL * (this.ducked ? DUCKED : 1);
  }

  private applyLevel(): void {
    if (this.master) this.master.gain.setTargetAtTime(this.level(), this.master.context.currentTime, 0.15);
  }

  private tick(): void {
    // Con la pestaña escondida o la música en cero no se programa nada.
    if (document.hidden || this.volume <= 0) return;
    const c = this.context();
    if (!c || c.state !== 'running') return;
    if (!this.master) {
      this.master = c.createGain();
      this.master.gain.value = this.level();
      this.master.connect(c.destination);
    }
    if (this.bus?.id !== this.track) this.change(c);
    // Si la pestaña estuvo escondida, se retoma desde ahora (sin soltar de golpe lo atrasado).
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + AHEAD) {
      scheduleStep(c, this.bus!.gain, this.track, this.step, this.next);
      this.next += stepSeconds(this.track);
      this.step = (this.step + 1) % TRACKS[this.track].steps;
    }
  }

  private change(c: AudioContext): void {
    const old = this.bus?.gain;
    if (old) {
      old.gain.setTargetAtTime(0, c.currentTime, 0.12);
      window.setTimeout(() => old.disconnect(), 900);
    }
    const gain = c.createGain();
    gain.gain.value = TRACKS[this.track].volume;
    gain.connect(this.master!);
    this.bus = { id: this.track, gain };
    this.step = 0;
    this.next = c.currentTime + 0.1;
  }
}
