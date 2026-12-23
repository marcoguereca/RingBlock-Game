// Guion de la animación de bienvenida: dónde están la cámara y los tres robots en cada segundo.
// No es una pelea de verdad (no usa las reglas): es una coreografía fija. Sin Three.js.
//
// 0 a 3.4 s: la cámara baja del cielo al mar y los robots caen sobre el ring.
// 3.4 a 12.4 s: la batalla, que se repite mientras no se presione "Jugar".

export const LOOP_START = 3.4;
export const END = 12.4;
/** Momento que se deja fijo con "reducir movimiento": los tres posando. */
export const STILL_AT = 11.8;

/** Segundo del guion que toca a los `t` segundos de abierta la pantalla. */
export function introTime(t: number): number {
  return t < END ? t : LOOP_START + ((t - LOOP_START) % (END - LOOP_START));
}

export interface CameraKey {
  x: number;
  y: number;
  z: number;
  /** Hacia dónde mira. */
  lx: number;
  ly: number;
  lz: number;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Hacia dónde mira (0 = a la cámara). */
  yaw: number;
  /** Vueltas de campana mientras vuela. */
  tumble: number;
  /** Cuchillas laterales: 0 verticales, 1 abajo. */
  blades: number;
}

export interface Cue {
  t: number;
  kind: 'land' | 'dash' | 'boom' | 'big' | 'splash';
  x: number;
  z: number;
}

const cam = (x: number, y: number, z: number, lx: number, ly: number, lz: number): CameraKey => ({ x, y, z, lx, ly, lz });
const WIDE = cam(0, 6.2, 11.6, 0, 0.6, 0);

const CAMERA: [number, CameraKey][] = [
  [0, cam(0, 34, 34, 0, 31, 0)],
  [1.1, cam(0, 27, 30, 0, 14, -6)],
  [2.2, cam(-3, 14, 19, 0, 1, -1)],
  [LOOP_START, WIDE],
  [4.4, cam(0, 4.6, 10.4, 0, 0.6, 0.4)],
  [5.0, cam(1.4, 3.8, 8.4, 0, 0.7, 0.6)],
  [6.4, cam(5.6, 4.4, 8.2, 1.4, 0.6, 0.8)],
  [7.4, cam(1, 5.2, 11, 0, 1, 0.8)],
  [8.3, cam(-5, 4.8, 9, 0, 0.6, 0)],
  [9.0, cam(-1.5, 4.4, 8.6, 0, 0.8, 0)],
  [9.8, cam(0, 7.6, 13, 0, 1, 0)],
  [11.6, cam(0, 5, 10.2, 0, 0.6, 0)],
  [END, WIDE],
];

const smooth = (p: number) => p * p * (3 - 2 * p);
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** El tramo en el que cae `t` y qué tanto se ha avanzado en él (0 a 1). */
function span<T>(keys: readonly [number, T][], t: number): { a: [number, T]; b: [number, T]; p: number } {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const a = keys[i];
  const b = keys[i + 1];
  return { a, b, p: Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) };
}

export function cameraAt(t: number): CameraKey {
  const { a, b, p } = span(CAMERA, t);
  const e = smooth(p);
  const out = {} as CameraKey;
  for (const k of ['x', 'y', 'z', 'lx', 'ly', 'lz'] as const) out[k] = mix(a[1][k], b[1][k], e);
  return out;
}

/** Un punto del recorrido de un robot. Lo que no se diga se queda como en el anterior. */
interface Step {
  t: number;
  x?: number;
  z?: number;
  y?: number;
  yaw?: number;
  /** Altura del brinco para llegar aquí. */
  hop?: number;
  /** Vueltas de campana completas para llegar aquí. */
  flips?: number;
  /** 'in' = acelera (embestida); por omisión, suave. */
  ease?: 'in';
}

const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
const TURN = Math.PI * 2;

/** El lugar de cada robot al empezar y terminar cada vuelta: Speedy, Titan y Brick. */
const HOMES: [number, number][] = [
  [-2.6, 0.8],
  [2.6, 0.8],
  [0, -2.4],
];

const [[sx, sz], [tx, tz], [bx, bz]] = HOMES;

function path(home: [number, number], land: number, moves: Step[]): Step[] {
  const [x, z] = home;
  return [
    { t: 0, x, z, y: 16, yaw: 0 },
    { t: land - 0.8 },
    { t: land, y: 0, ease: 'in' },
    { t: LOOP_START },
    ...moves,
    { t: END },
  ];
}

const PATHS: Step[][] = [
  // Speedy: choca con Titan, sale dando vueltas y vuelve para el choque final.
  path([sx, sz], 2.4, [
    { t: 3.9, yaw: face(sx, sz, 0, sz) },
    { t: 4.5 },
    { t: 5.0, x: -0.55, ease: 'in' },
    { t: 5.9, x: -3, z: -1.8, hop: 2.6, flips: 2 },
    { t: 7.4, yaw: face(-3, -1.8, sx, sz) },
    { t: 8.2, x: sx, z: sz, hop: 0.8 },
    { t: 8.5, yaw: face(sx, sz, 0, 0.2) },
    { t: 9.0, x: -0.65, z: 0.3, ease: 'in' },
    { t: 10.2, x: sx, z: sz, hop: 3.4, flips: 2 },
    { t: 10.8, yaw: 0 },
  ]),
  // Titan: aguanta el primero, Brick lo manda por los aires.
  path([tx, tz], 2.7, [
    { t: 3.9, yaw: face(tx, tz, 0, tz) },
    { t: 4.5 },
    { t: 5.0, x: 0.55, ease: 'in' },
    { t: 5.6, x: 2.8, z: 1.8, hop: 1.1 },
    { t: 6.4, yaw: face(2.8, 1.8, bx, bz) },
    { t: 7.3, x: -0.6, z: 3, hop: 3.2, flips: 1 },
    { t: 8.2, x: tx, z: tz, hop: 1.4 },
    { t: 8.5, yaw: face(tx, tz, 0, 0.2) },
    { t: 9.0, x: 0.65, z: 0.3, ease: 'in' },
    { t: 10.2, x: tx, z: tz, hop: 3, flips: 1 },
    { t: 10.8, yaw: 0 },
  ]),
  // Brick: espera atrás y embiste a Titan.
  path([bx, bz], 3.0, [
    { t: 3.9, yaw: 0 },
    { t: 5.4, yaw: face(bx, bz, 2.8, 1.8) },
    { t: 5.9 },
    { t: 6.4, x: 2.2, z: 0.9, ease: 'in' },
    { t: 7.4, yaw: face(2.2, 0.9, bx, bz) },
    { t: 8.2, x: bx, z: bz },
    { t: 8.5, yaw: 0 },
    { t: 9.0, x: 0, z: -0.55, ease: 'in' },
    { t: 10.2, x: bx, z: bz, hop: 4.2, flips: 1 },
    { t: 10.8, yaw: 0 },
  ]),
];

/** Cada paso completo: se hereda del anterior lo que no se diga. */
const FILLED: [number, Required<Omit<Step, 'ease'>> & { ease?: 'in' }][][] = PATHS.map((steps) => {
  let prev = { x: 0, z: 0, y: 0, yaw: 0 };
  return steps.map((s) => {
    const full = { x: s.x ?? prev.x, z: s.z ?? prev.z, y: s.y ?? prev.y, yaw: s.yaw ?? prev.yaw, hop: s.hop ?? 0, flips: s.flips ?? 0, ease: s.ease, t: s.t };
    prev = full;
    return [s.t, full];
  });
});

/** Las cuchillas bajan para pelear y se levantan para posar. */
const BLADES: [number, number][] = [
  [0, 0],
  [4.0, 0],
  [4.45, 1],
  [10.6, 1],
  [11.2, 0],
  [END, 0],
];

export function posesAt(t: number): Pose[] {
  const blade = span(BLADES, t);
  const blades = mix(blade.a[1], blade.b[1], smooth(blade.p));
  return FILLED.map((keys) => {
    const { a, b, p } = span(keys, t);
    const to = b[1];
    const e = to.ease === 'in' ? p * p : smooth(p);
    // Gira por el camino corto.
    const turn = ((((to.yaw - a[1].yaw) % TURN) + TURN * 1.5) % TURN) - Math.PI;
    return {
      x: mix(a[1].x, to.x, e),
      z: mix(a[1].z, to.z, e),
      y: mix(a[1].y, to.y, e) + Math.sin(Math.PI * p) * to.hop,
      yaw: a[1].yaw + turn * e,
      tumble: to.flips * TURN * p,
      blades,
    };
  });
}

export const CUES: Cue[] = [
  { t: 2.4, kind: 'land', x: sx, z: sz },
  { t: 2.7, kind: 'land', x: tx, z: tz },
  { t: 3.0, kind: 'land', x: bx, z: bz },
  { t: 4.5, kind: 'dash', x: 0, z: 0.8 },
  { t: 5.0, kind: 'boom', x: 0, z: 0.8 },
  { t: 5.9, kind: 'land', x: -3, z: -1.8 },
  { t: 6.4, kind: 'boom', x: 2.5, z: 1.4 },
  { t: 6.7, kind: 'splash', x: 6.5, z: 2 },
  { t: 7.3, kind: 'land', x: -0.6, z: 3 },
  { t: 8.5, kind: 'dash', x: 0, z: 0 },
  { t: 9.0, kind: 'big', x: 0, z: 0.1 },
  { t: 9.15, kind: 'splash', x: -6.5, z: -1 },
  { t: 9.3, kind: 'splash', x: 6.5, z: -2.5 },
  { t: 9.45, kind: 'splash', x: 1.5, z: 6.5 },
  { t: 10.2, kind: 'land', x: sx, z: sz },
  { t: 10.2, kind: 'land', x: tx, z: tz },
  { t: 10.2, kind: 'land', x: bx, z: bz },
];
