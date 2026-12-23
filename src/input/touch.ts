import type { Dir } from '../rules/types';
import type { KeyboardInput } from './keyboard';
import { knobOffset, stickDir } from './stick';

// Controles táctiles (ARQUITECTURA.md, decisión 13): palanca (joystick) a la izquierda y botón de
// embestida a la derecha. No deciden nada: aprietan y sueltan las mismas teclas virtuales que el teclado del
// jugador 1, así que las reglas reciben exactamente las mismas intenciones.

export class TouchControls {
  readonly root: HTMLElement;
  private readonly pad: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly dash: HTMLElement;
  private dir: Dir | null = null;
  private padPointer: number | null = null;
  private dashPointer: number | null = null;
  private readonly offs: Array<() => void> = [];

  constructor(
    doc: Document,
    private readonly input: KeyboardInput,
    private readonly player = 0,
  ) {
    this.root = doc.getElementById('touch-controls')!;
    this.pad = this.root.querySelector('.stick')!;
    this.knob = this.root.querySelector('.knob')!;
    this.dash = this.root.querySelector('.dash')!;

    // Palanca: un solo dedo; se puede girar de una dirección a otra sin levantarlo.
    this.on(this.pad, 'pointerdown', (e) => {
      if (this.padPointer !== null) return;
      this.padPointer = e.pointerId;
      capture(this.pad, e.pointerId);
      this.aim(e);
      e.preventDefault();
    });
    this.on(this.pad, 'pointermove', (e) => {
      if (e.pointerId === this.padPointer) this.aim(e);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.on(this.pad, type, (e) => {
        if (e.pointerId !== this.padPointer) return;
        this.padPointer = null;
        this.center();
      });
    }

    // Embestida: mantener para cargar, soltar para embestir.
    this.on(this.dash, 'pointerdown', (e) => {
      if (this.dashPointer !== null) return;
      this.dashPointer = e.pointerId;
      capture(this.dash, e.pointerId);
      this.dash.classList.add('down');
      this.input.press(this.player, 'charge');
      buzz(10);
      e.preventDefault();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.on(this.dash, type, (e) => {
        if (e.pointerId !== this.dashPointer) return;
        this.dashPointer = null;
        this.dash.classList.remove('down');
        this.input.release(this.player, 'charge');
      });
    }
    // Sin menú contextual ni selección de texto al mantener el dedo.
    this.on(this.root, 'contextmenu', (e) => e.preventDefault());
    const reset = () => this.releaseAll();
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    this.offs.push(
      () => window.removeEventListener('blur', reset),
      () => document.removeEventListener('visibilitychange', reset),
    );
  }

  /** Se muestran solo durante la pelea y en pantallas táctiles (lo decide el CSS). */
  setVisible(on: boolean): void {
    this.root.hidden = !on;
    if (!on) this.releaseAll();
  }

  /** Llena el botón de embestida según la carga (0..1); `ready` = ya se puede soltar. */
  setCharge(fraction: number, ready: boolean): void {
    const v = fraction.toFixed(2);
    if (this.dash.style.getPropertyValue('--charge') !== v) this.dash.style.setProperty('--charge', v);
    this.dash.classList.toggle('ready', ready);
  }

  releaseAll(): void {
    this.padPointer = null;
    this.dashPointer = null;
    this.dash.classList.remove('down');
    this.center();
    this.input.release(this.player, 'charge');
  }

  private aim(e: PointerEvent): void {
    const r = this.pad.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    this.moveKnob(knobOffset(dx, dy));
    this.setDir(stickDir(dx, dy, this.dir));
  }

  /** Suelta la palanca: la perilla regresa al centro. */
  private center(): void {
    this.moveKnob({ x: 0, y: 0 });
    this.setDir(null);
  }

  private moveKnob(at: { x: number; y: number }): void {
    this.knob.style.setProperty('--x', at.x.toFixed(2));
    this.knob.style.setProperty('--y', at.y.toFixed(2));
  }

  private setDir(dir: Dir | null): void {
    if (dir === this.dir) return;
    if (this.dir) this.input.release(this.player, this.dir);
    this.dir = dir;
    if (dir) {
      this.input.press(this.player, dir);
      buzz(6);
    }
    this.pad.dataset.dir = dir ?? '';
  }

  private on<K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void): void {
    el.addEventListener(type, fn as EventListener);
    this.offs.push(() => el.removeEventListener(type, fn as EventListener));
  }

  dispose(): void {
    this.releaseAll();
    for (const off of this.offs) off();
  }
}

/** Captura el dedo para seguir recibiendo sus eventos aunque salga del control. */
function capture(el: HTMLElement, pointerId: number): void {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    // Algunos navegadores rechazan la captura de un dedo que ya se levantó: no pasa nada.
  }
}

/** Vibración cortita (si el celular la tiene y ya hubo un toque real; si no, el navegador la bloquea). */
function buzz(ms: number): void {
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (activation && !activation.hasBeenActive) return;
  navigator.vibrate?.(ms);
}
