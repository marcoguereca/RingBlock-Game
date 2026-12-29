import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { Build } from '../data/parts';
import { BoxBatch } from './boxBatch';
import { disposeObject3D } from './dispose';
import { buildLook, type BuiltRobot } from './models';
import { buildStadium, type Stadium } from './stadium';
import { blockFlame, refereeBooth } from './refereeView';
import { WATER_Y } from './arenaView';
import { makeTag } from './label';
import { PLAYER_COLORS } from './robotView';
import { t } from '../i18n';
import { stationName } from '../i18n/names';

// Menú de inicio (1.3): un estadio de bloques con estaciones unidas por un camino.
// Tu robot rueda de una estación a otra. Solo dibuja: qué hace cada estación lo decide el juego.

export type StationId = 'torneo' | 'solo' | 'retos' | 'dos' | 'royale' | 'garaje' | 'config' | 'referee';

export interface StationInfo {
  id: StationId;
  /** Casilla de la estación en la isla (x, z), con el centro de la isla en 0, 0. */
  at: [number, number];
  /** Dónde va su objeto: a un lado o detrás, para no tapar al robot ni el camino. */
  prop: [number, number];
  /** Dónde va su letrero (x, alto, z), si no es entre la estación y su objeto. */
  tag?: [number, number, number];
}

/** En orden alrededor de la isla: ← y → (o A y D) van a la anterior y a la siguiente. */
export const STATIONS: readonly StationInfo[] = [
  { id: 'torneo', at: [-1, -4], prop: [0.4, -4.6] },
  { id: 'solo', at: [5, -1], prop: [6.2, -2.1] },
  // La tienda del torneo: los retos de la semana.
  { id: 'retos', at: [6, 2], prop: [7.3, 1.4], tag: [7.1, 0.5, 2.5] },
  { id: 'dos', at: [4, 4], prop: [5.6, 3.8] },
  // Su objeto es el ring del centro del estadio, con cuatro postes de los colores de cada robot.
  { id: 'royale', at: [0, 4], prop: [0, 0.7], tag: [0, 0.4, 5.3] },
  { id: 'garaje', at: [-4, 2], prop: [-5.6, 2.8] },
  { id: 'config', at: [-5, -1], prop: [-6.5, -1] },
  // El puesto del referee: el reto del día y la racha.
  { id: 'referee', at: [-2, -2], prop: [-3.5, -3.9], tag: [-3.2, 0.45, -2.5] },
];

const C = {
  grass: 0x7fb069,
  grass2: 0x74a65f,
  sand: 0xe8d6a8,
  path: 0xb9ab8c,
  stoneTop: 0xb8ad97,
  stone: 0x8f8574,
  stoneDark: 0x4d463d,
  pad: 0xf3ecdc,
  gold: 0xe5b53a,
  goldDark: 0xb08420,
  red: 0xc8352b,
  ink: 0x1d2330,
  wood: 0x9a6b3f,
  roof: 0x3f4a63,
  blue: 0x2f8cff,
  yellow: 0xffd23f,
  steel: 0x9aa0aa,
};

const mats = new Map<number, THREE.MeshStandardMaterial>();
const mat = (color: number) => {
  let m = mats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05 });
    mats.set(color, m);
  }
  return m;
};

function box(parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Terreno de bloques: una casilla por celda (color de arriba a elegir) y debajo una columna de
 * piedra hasta el agua. Todo con instancias: 2 dibujos sin importar cuántas casillas haya.
 */
export function buildLand(cells: { x: number; z: number; color: number }[], topY = 0): THREE.Group {
  const g = new THREE.Group();
  const topH = 0.5;
  const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, topH, 0.98), new THREE.MeshStandardMaterial({ roughness: 0.85 }), cells.length);
  const colH = topY - topH - WATER_Y + 1.2;
  const cols = new THREE.InstancedMesh(new THREE.BoxGeometry(1, colH, 1), mat(C.stone), cells.length);
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  cells.forEach((c, i) => {
    tops.setMatrixAt(i, m.makeTranslation(c.x, topY - topH / 2, c.z));
    tops.setColorAt(i, color.setHex(c.color));
    cols.setMatrixAt(i, m.makeTranslation(c.x, topY - topH - colH / 2, c.z));
  });
  tops.receiveShadow = true;
  cols.receiveShadow = true;
  g.add(tops, cols);
  return g;
}

/** Camino de casilla en casilla entre dos puntos: primero a lo ancho y luego a lo largo. */
export function pathBetween(a: [number, number], b: [number, number]): [number, number][] {
  const out: [number, number][] = [];
  let [x, z] = a;
  while (x !== b[0]) {
    x += Math.sign(b[0] - x);
    out.push([x, z]);
  }
  while (z !== b[1]) {
    z += Math.sign(b[1] - z);
    out.push([x, z]);
  }
  return out;
}

/** Recorrido de una estación a otra siguiendo el camino, por el lado más corto. */
export function routeBetween(from: number, to: number): [number, number][] {
  const n = STATIONS.length;
  const fwd = (to - from + n) % n;
  const step = fwd <= n - fwd ? 1 : -1;
  const pts: [number, number][] = [];
  for (let i = from; i !== to; i = (i + step + n) % n) {
    const j = (i + step + n) % n;
    if (step === 1) pts.push(...pathBetween(STATIONS[i].at, STATIONS[j].at));
    // El camino se pinta hacia adelante: de regreso se recorren las mismas casillas al revés.
    else pts.push(...[STATIONS[j].at, ...pathBetween(STATIONS[j].at, STATIONS[i].at)].reverse().slice(1));
  }
  return pts;
}

/**
 * Estación a la que lleva una flecha: la que queda más en esa dirección (si ninguna queda hacia
 * ese lado, el robot no se mueve). El robot llega siguiendo el camino.
 */
export function stationInDirection(from: number, dx: number, dz: number): number {
  const [fx, fz] = STATIONS[from].at;
  let best = -1;
  let bestScore = 0.45;
  STATIONS.forEach((s, i) => {
    if (i === from) return;
    const vx = s.at[0] - fx;
    const vz = s.at[1] - fz;
    const len = Math.hypot(vx, vz);
    const score = (vx * dx + vz * dz) / len - len * 0.02;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best >= 0 ? best : from;
}

/** Control de videojuego de bloques, parado y mirando a la cámara. */
export function gamepad(body: number, grip: number): THREE.Group {
  const g = new THREE.Group();
  box(g, 0.78, 0.32, 0.16, body, 0, 0, 0); // cuerpo
  // Agarraderas un poco más delgadas que el cuerpo: con la misma cara, los dos colores parpadeaban.
  box(g, 0.26, 0.36, 0.14, grip, -0.34, -0.18, 0);
  box(g, 0.26, 0.36, 0.14, grip, 0.34, -0.18, 0);
  box(g, 0.22, 0.07, 0.05, C.ink, -0.2, 0.02, 0.09); // cruceta
  box(g, 0.07, 0.22, 0.05, C.ink, -0.2, 0.02, 0.09);
  box(g, 0.09, 0.09, 0.05, C.red, 0.26, 0.05, 0.09); // botones
  box(g, 0.09, 0.09, 0.05, 0x3fcf6b, 0.15, -0.05, 0.09);
  g.rotation.x = -0.3; // un poco inclinado hacia atrás, como en un exhibidor
  return g;
}

/** Puesto de la tienda: barra, toldo a rayas, cajas de regalo y focos. */
function shopBooth(g: THREE.Group): void {
  // Juntos en pocos dibujos: el menú ya tiene muchas piezas.
  const b = new BoxBatch();
  for (let i = 0; i < 6; i++) b.add(0.24, 0.5, 0.5, -0.6 + i * 0.24, 0.25, 0, i % 2 ? C.pad : C.red);
  b.add(1.5, 0.08, 0.6, 0, 0.54, 0, C.wood);
  for (const x of [-0.68, 0.68]) b.add(0.08, 1.1, 0.08, x, 1.05, -0.2, C.wood);
  for (let i = 0; i < 6; i++) b.add(0.26, 0.1, 0.7, -0.65 + i * 0.26, 1.62, -0.05, i % 2 ? C.pad : C.red, 0, 0, 0.25);
  [C.blue, C.yellow, 0x3fbf77].forEach((color, i) => {
    b.add(0.26, 0.26, 0.26, -0.4 + i * 0.4, 0.71, 0.05, color);
    b.add(0.06, 0.28, 0.28, -0.4 + i * 0.4, 0.71, 0.05, C.pad);
  });
  g.add(b.build());
  // Focos: dos grupos que se prenden por turnos.
  for (const half of [0, 1]) {
    const lights = new BoxBatch();
    for (let i = half; i < 9; i += 2) lights.add(0.1, 0.1, 0.1, -0.68 + i * 0.17, 1.5, 0.34, C.yellow);
    const bulbs = lights.build(false, new THREE.MeshBasicMaterial({ toneMapped: false }));
    bulbs.name = `bulbs${half}`;
    g.add(bulbs);
  }
}

/** Objeto de bloques que identifica cada estación (se tiene que entender sin leer el letrero). */
export function stationProp(id: StationId): THREE.Group {
  const g = new THREE.Group();
  switch (id) {
    case 'retos':
      shopBooth(g);
      break;
    case 'referee': {
      g.add(refereeBooth());
      for (const [name, mood] of [['fire-on', 'happy'], ['fire-off', 'sad']] as const) {
        const flame = blockFlame(mood);
        flame.name = name;
        flame.position.y = 2.45;
        g.add(flame);
      }
      break;
    }
    case 'torneo': {
      // Podio de 3 escalones (oro, plata y bronce) con una copa en el primer lugar.
      box(g, 0.42, 0.5, 0.45, 0xf3ecdc, 0, 0.25, 0);
      box(g, 0.42, 0.06, 0.45, C.gold, 0, 0.53, 0);
      box(g, 0.42, 0.34, 0.45, 0xf3ecdc, -0.44, 0.17, 0);
      box(g, 0.42, 0.06, 0.45, 0xc9ced6, -0.44, 0.37, 0);
      box(g, 0.42, 0.24, 0.45, 0xf3ecdc, 0.44, 0.12, 0);
      box(g, 0.42, 0.06, 0.45, 0xc7803a, 0.44, 0.27, 0);
      box(g, 0.28, 0.08, 0.22, C.goldDark, 0, 0.6, 0); // copa: base,
      box(g, 0.08, 0.16, 0.08, C.gold, 0, 0.72, 0); // tallo,
      box(g, 0.36, 0.3, 0.3, C.gold, 0, 0.95, 0); // vaso
      box(g, 0.08, 0.2, 0.08, C.gold, -0.23, 0.98, 0); // y asas
      box(g, 0.08, 0.2, 0.08, C.gold, 0.23, 0.98, 0);
      break;
    }
    case 'solo': {
      // Un control de videojuego: juegas tú solo.
      box(g, 0.1, 0.45, 0.1, C.stoneDark, 0, 0.22, 0);
      const pad = gamepad(0xf3ecdc, C.blue);
      pad.position.y = 0.66;
      g.add(pad);
      break;
    }
    case 'dos': {
      // Dos controles, azul y amarillo (los colores del jugador 1 y del 2).
      const a = gamepad(C.blue, 0x1f5fb0);
      const b = gamepad(C.yellow, 0xc99a12);
      a.scale.setScalar(0.62);
      b.scale.setScalar(0.62);
      a.position.set(-0.3, 0.62, 0);
      b.position.set(0.3, 0.62, 0);
      a.rotation.z = 0.12;
      b.rotation.z = -0.12;
      box(g, 0.08, 0.4, 0.08, C.stoneDark, -0.3, 0.2, 0);
      box(g, 0.08, 0.4, 0.08, C.stoneDark, 0.3, 0.2, 0);
      g.add(a, b);
      break;
    }
    case 'royale': {
      // Cuatro postes en las esquinas del ring, con los colores de los cuatro robots.
      PLAYER_COLORS.forEach((color, i) => {
        const x = i % 2 ? 1.35 : -1.35;
        const z = i < 2 ? -1.35 : 1.35;
        // Sin sombra propia: ahorra dibujos.
        box(g, 0.16, 0.8, 0.16, C.stoneDark, x, 0.4, z).castShadow = false;
        box(g, 0.28, 0.22, 0.28, color, x, 0.9, z).castShadow = false;
      });
      break;
    }
    case 'garaje': {
      // Taller con cortina metálica y una llave inglesa grande recargada.
      box(g, 1.1, 0.75, 0.8, 0xe9e1cf, 0, 0.375, -0.05);
      box(g, 0.66, 0.6, 0.04, C.ink, 0, 0.3, 0.36);
      for (let i = 0; i < 6; i++) box(g, 0.58, 0.06, 0.03, 0xb9bec7, 0, 0.06 + i * 0.09, 0.39); // tablillas de la cortina
      const l = box(g, 0.68, 0.08, 1.0, C.roof, -0.27, 0.88, -0.05);
      l.rotation.z = 0.5;
      const r = box(g, 0.68, 0.08, 1.0, C.roof, 0.27, 0.88, -0.05);
      r.rotation.z = -0.5;
      const wrench = new THREE.Group();
      box(wrench, 0.12, 0.62, 0.07, 0xf07a1a, 0, 0, 0); // mango
      box(wrench, 0.34, 0.14, 0.07, 0xf07a1a, 0, 0.36, 0); // cabeza
      box(wrench, 0.09, 0.16, 0.07, 0xf07a1a, -0.13, 0.5, 0); // quijadas
      box(wrench, 0.09, 0.16, 0.07, 0xf07a1a, 0.13, 0.5, 0);
      wrench.position.set(0.7, 0.36, 0.3);
      wrench.rotation.z = -0.3;
      g.add(wrench);
      break;
    }
    case 'config': {
      // Engrane de bloques parado, que gira despacio.
      const gear = new THREE.Group();
      gear.name = 'gear';
      box(gear, 0.6, 0.6, 0.16, C.steel, 0, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const t = box(gear, 0.18, 0.18, 0.16, C.steel, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0);
        t.rotation.z = a;
      }
      box(gear, 0.2, 0.2, 0.2, C.ink, 0, 0, 0);
      gear.position.y = 0.75;
      box(g, 0.12, 0.45, 0.12, C.stoneDark, 0, 0.22, 0);
      g.add(gear);
      break;
    }
  }
  return g;
}

interface StationView {
  info: StationInfo;
  pad: THREE.Mesh;
  glow: THREE.MeshStandardMaterial;
  prop: THREE.Group;
  tag: THREE.Sprite;
  tagOn: THREE.Sprite;
  disabled: boolean;
}

const ANGLE = (dx: number, dz: number) => Math.atan2(dx, dz);

export class IslandView {
  readonly group = new THREE.Group();
  private readonly stations: StationView[] = [];
  private readonly holder = new THREE.Group();
  private readonly stadium: Stadium;
  /** «Reducir movimiento»: público y robots del centro quietos. */
  calm = false;
  /** Falta el reto del día o alguno de la semana: ese puesto llama la atención. */
  private pending = { daily: true, weekly: true };
  private readonly ready: THREE.Sprite;
  private readonly beacon = new THREE.PointLight(0xffb84a, 0, 5, 1.6);
  private readonly glowFire = new THREE.PointLight(0xffb12e, 0, 6, 1.5);
  private model: BuiltRobot | null = null;
  private modelKey = '';
  private current = 0;
  private route: [number, number][] = [];
  private pos = new THREE.Vector2();
  private angle = 0;
  private wheel = 0;
  private time = 0;
  private bump = 0;
  /** Se llama cuando el robot llega a la estación pedida. */
  onArrive: ((index: number) => void) | null = null;

  constructor() {
    this.group.name = 'isla';
    const pathCells = new Set<string>();
    STATIONS.forEach((s, i) => {
      const next = STATIONS[(i + 1) % STATIONS.length];
      for (const [x, z] of pathBetween(s.at, next.at)) pathCells.add(`${x},${z}`);
    });
    this.stadium = buildStadium(pathCells);
    this.group.add(this.stadium.group);

    for (const info of STATIONS) {
      const glow = new THREE.MeshStandardMaterial({ color: C.pad, emissive: 0xffd23f, emissiveIntensity: 0, roughness: 0.7 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 1.08), glow);
      pad.position.set(info.at[0], 0.06, info.at[1]);
      pad.receiveShadow = true;
      pad.userData.station = this.stations.length;
      const prop = stationProp(info.id);
      prop.position.set(info.prop[0], 0, info.prop[1]);
      // Grandes, para que se reconozcan desde la cámara y en un celular.
      prop.userData.baseScale = info.id === 'referee' ? 0.72 : info.id === 'royale' ? 1 : info.id === 'garaje' || info.id === 'retos' ? 1.3 : 1.6;
      prop.scale.setScalar(prop.userData.baseScale);
      prop.traverse((o) => (o.userData.station = this.stations.length));
      // Letrero con el nombre: claro normalmente y amarillo en la estación elegida.
      const tag = makeTag(stationName(info.id), 0xfffdf7, '#1d2330', 0.42);
      const tagOn = makeTag(stationName(info.id), 0xffd23f, '#10131a', 0.52);
      for (const t of [tag, tagOn]) {
        t.position.set(...(info.tag ?? [(info.at[0] + info.prop[0]) / 2, 2.2, (info.at[1] + info.prop[1]) / 2]));
        this.group.add(t);
      }
      this.group.add(pad, prop);
      this.stations.push({ info, pad, glow, prop, tag, tagOn, disabled: false });
    }
    const shop = STATIONS.find((s) => s.id === 'retos')!;
    const booth = STATIONS.find((s) => s.id === 'referee')!;
    this.ready = makeTag(t('common.done'), 0x3fbf77, '#06251a', 0.36);
    this.ready.position.set(shop.prop[0], 2.4, shop.prop[1]);
    this.group.add(this.ready);
    this.beacon.position.set(shop.prop[0] - 0.4, 1.6, shop.prop[1] + 0.9);
    this.glowFire.position.set(booth.prop[0], 1.7, booth.prop[1] + 1.1);
    this.group.add(this.beacon, this.glowFire);
    this.holder.position.y = 0.12;
    this.group.add(this.holder);
    this.snapTo(0);
  }

  get index(): number {
    return this.current;
  }

  get moving(): boolean {
    return this.route.length > 0;
  }

  /** Dónde está el robot ahora (x, z), para que la cámara lo siga. */
  get robotAt(): [number, number] {
    return [this.pos.x, this.pos.y];
  }

  setRobot(build: Build, paint: PaintId): void {
    const key = `${JSON.stringify(build)}:${paint}`;
    if (key === this.modelKey) return;
    if (this.model) {
      this.holder.remove(this.model.root);
      disposeObject3D(this.model.root);
    }
    this.modelKey = key;
    this.model = buildLook(build, paint);
    if (build.laterales) this.model.addSideBlades(); // guardadas
    this.holder.add(this.model.root);
  }

  /** Pone el robot en una estación sin animar. */
  snapTo(index: number): void {
    this.current = index;
    this.route = [];
    const [x, z] = STATIONS[index].at;
    this.pos.set(x, z);
    this.angle = 0; // mirando a la cámara
    this.paintSelection();
  }

  /** Rueda hasta la estación `index` siguiendo el camino (si ya iba a otra, sigue de largo). */
  goTo(index: number): void {
    if (index === this.current) {
      if (!this.moving) this.onArrive?.(index);
      return;
    }
    this.route = this.route.concat(routeBetween(this.current, index));
    this.current = index;
    this.paintSelection();
  }

  setPending(pending: { daily: boolean; weekly: boolean }): void {
    this.pending = pending;
  }

  /** Estación que no se puede usar aquí (por ejemplo 2 jugadores en celular): se ve apagada. */
  setDisabled(index: number, disabled: boolean): void {
    const s = this.stations[index];
    s.disabled = disabled;
    s.prop.scale.setScalar(s.prop.userData.baseScale * (disabled ? 0.8 : 1));
    s.tag.material.opacity = disabled ? 0.45 : 1;
  }

  /** Cámara de cerca a una estación y su edificio. */
  lookAtStation(id: StationId, camera: THREE.PerspectiveCamera): void {
    const { at, prop } = STATIONS.find((s) => s.id === id)!;
    const x = (at[0] + prop[0]) / 2;
    const z = (at[1] + prop[1]) / 2;
    const dist = 9;
    const pitch = THREE.MathUtils.degToRad(30);
    camera.position.set(x, 0.5 + dist * Math.sin(pitch), z + dist * Math.cos(pitch));
    camera.lookAt(x, 0.5, z);
    camera.userData.zoom = undefined; // al salir se vuelve a calcular
  }

  /** Dónde se ve una estación (su lugar, su objeto y su letrero), en pixeles de una pantalla de w × h. */
  spotOf(id: StationId, camera: THREE.PerspectiveCamera, w: number, h: number): { x: number; y: number; w: number; h: number } {
    const s = this.stations.find((o) => o.info.id === id)!;
    const p = new THREE.Vector3();
    const { x, y, z } = s.tag.position;
    // El taller se ve de cerca: que el aro rodee el edificio completo.
    const house = id === 'garaje' ? ([[-1, 0], [1, 0], [-1, 0.9], [1, 0.9]] as const).map(([dx, dz]) => [s.info.prop[0] + dx, 0, s.info.prop[1] + dz] as const) : [];
    const points = ([...house, [s.info.at[0], 0.2, s.info.at[1]], [s.info.prop[0], 0.3, s.info.prop[1]], [s.info.prop[0], 1.6, s.info.prop[1]], [x, y, z]] as const).map(([px, py, pz]) => {
      p.set(px, py, pz).project(camera);
      return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
    });
    const xs = points.map((q) => q[0]);
    const ys = points.map((q) => q[1]);
    const pad = h * 0.05;
    // Que quepa también el letrero cuando todo queda en una columna.
    const wide = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * pad, h * 0.32);
    const left = (Math.min(...xs) + Math.max(...xs) - wide) / 2;
    const top = Math.min(...ys) - pad;
    return { x: left, y: top, w: wide, h: Math.max(...ys) + pad - top };
  }

  /**
   * Estación tocada: la más cercana al dedo en la pantalla (su plataforma, su objeto o su letrero),
   * si está a menos de ~1/8 del alto de la pantalla. Así no hay que atinarle a un bloque chiquito.
   */
  hit(ndc: THREE.Vector2, camera: THREE.PerspectiveCamera): number | null {
    const p = new THREE.Vector3();
    let best: number | null = null;
    let bestD = 0.25;
    this.stations.forEach((s, i) => {
      const points: [number, number, number][] = [
        [s.info.at[0], 0.2, s.info.at[1]],
        [s.info.prop[0], 0.5, s.info.prop[1]],
        [s.tag.position.x, s.tag.position.y, s.tag.position.z],
      ];
      for (const [x, y, z] of points) {
        p.set(x, y, z).project(camera);
        const d = Math.hypot((p.x - ndc.x) * camera.aspect, p.y - ndc.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    });
    return best;
  }

  update(dt: number): void {
    this.time += dt;
    if (!this.calm) this.stadium.update(this.time);
    // Rodar por el camino: 7 casillas por segundo.
    if (this.route.length) {
      let step = dt * 7;
      while (step > 0 && this.route.length) {
        const [tx, tz] = this.route[0];
        const dx = tx - this.pos.x;
        const dz = tz - this.pos.y;
        const d = Math.hypot(dx, dz);
        if (d > 1e-4) this.angle = ANGLE(dx, dz);
        if (d <= step) {
          this.pos.set(tx, tz);
          this.route.shift();
          step -= d;
        } else {
          this.pos.x += (dx / d) * step;
          this.pos.y += (dz / d) * step;
          step = 0;
        }
        this.wheel += dt * 14;
      }
      if (!this.route.length) {
        this.bump = 1;
        this.onArrive?.(this.current);
      }
    } else {
      // Al llegar, voltea a ver a la cámara.
      let diff = 0 - this.angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.angle += diff * Math.min(1, dt * 8);
    }
    this.bump = Math.max(0, this.bump - dt * 4);
    this.holder.position.set(this.pos.x, 0.12 + Math.sin(this.bump * Math.PI) * 0.12, this.pos.y);
    this.holder.rotation.y = this.angle;
    this.model?.spinWheels(this.wheel);
    for (const [i, s] of this.stations.entries()) {
      const on = i === this.current;
      s.glow.emissiveIntensity = on ? 0.35 + Math.sin(this.time * 4) * 0.15 : 0;
      s.prop.position.y = on && !s.disabled ? Math.abs(Math.sin(this.time * 3)) * 0.08 : 0;
      s.tag.visible = !on;
      s.tagOn.visible = on;
      const gear = s.prop.getObjectByName('gear');
      if (gear) gear.rotation.z += dt * (on ? 1.6 : 0.4);
      if (s.info.id === 'retos') this.updateShop(s.prop);
      if (s.info.id === 'referee') this.updateReferee(s.prop);
    }
  }

  /** Con piezas de la semana por ganar, los focos parpadean; al ganarlas todas, queda tranquila. */
  private updateShop(prop: THREE.Group): void {
    const pending = this.pending.weekly;
    const call = pending && !this.calm;
    const turn = Math.floor(this.time * 3) % 2;
    for (const half of [0, 1]) prop.getObjectByName(`bulbs${half}`)!.visible = pending && (!call || turn === half);
    this.beacon.intensity = pending ? 5 + (call ? Math.sin(this.time * 7) * 2.5 : 0) : 0;
    this.ready.visible = !pending;
  }

  /** Racha cumplida: la llama está encendida y brinca feliz. Si falta, azul, triste y casi apagada. */
  private updateReferee(prop: THREE.Group): void {
    const done = !this.pending.daily;
    const happy = prop.getObjectByName('fire-on')!;
    const sad = prop.getObjectByName('fire-off')!;
    happy.visible = done;
    sad.visible = !done;
    const hop = this.calm ? 0 : Math.abs(Math.sin(this.time * 4));
    happy.position.y = 2.45 + hop * 0.3;
    happy.scale.set(1 + hop * 0.1, 1 + hop * 0.18, 1 + hop * 0.1);
    happy.rotation.y = this.calm ? 0 : Math.sin(this.time * 2) * 0.6;
    const sigh = this.calm ? 0 : Math.sin(this.time * 1.4);
    sad.rotation.z = sigh * 0.07;
    sad.scale.set(0.9, 0.86 - sigh * 0.04, 0.9);
    this.glowFire.color.setHex(done ? 0xffb12e : 0x5a86ff);
    this.glowFire.intensity = done ? 10 + hop * 8 : 3;
  }

  private paintSelection(): void {
    for (const [i, s] of this.stations.entries()) s.glow.color.setHex(i === this.current ? 0xfff4cc : C.pad);
  }

  dispose(): void {
    disposeObject3D(this.group);
  }
}
