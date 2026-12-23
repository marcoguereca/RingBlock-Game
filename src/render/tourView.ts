import * as THREE from 'three';
import { RIVALS } from '../data/tournament';
import type { Progress } from '../save/progress';
import { disposeObject3D } from './dispose';
import { buildLand } from './islandView';
import { makeTag } from './label';
import { buildRobotModel } from './models';
import { WATER_Y } from './arenaView';

// Torneo como mapa de Japón hecho de bloques (fase 1). Cada rival tiene su parada en el lugar donde
// pelea, con una miniatura del paisaje: así se ve el lugar desde antes de entrar. Lugares
// *inspirados* en sitios reales, sin sus nombres (ARQUITECTURA.md §9). Ruta corta (decisión de
// Marco): mar con torii (suroeste) → bambú → azotea de la torre roja → monte nevado → volcán.
// Las vencidas llevan banderín, la que sigue brilla y las bloqueadas tienen niebla sobre el ring,
// pero su paisaje se alcanza a ver.

export type Biome = 'mar' | 'bambu' | 'azotea' | 'nevado' | 'volcan';

/** Parada de cada rival, en orden: posición en el mapa y paisaje que se ve. */
export const SPOTS: readonly { x: number; z: number; biome: Biome }[] = [
  { x: -9, z: 4, biome: 'mar' }, // islita en el mar interior del suroeste
  { x: -4, z: 1, biome: 'bambu' },
  { x: 6, z: 2, biome: 'azotea' }, // costa del este
  { x: 1, z: -3, biome: 'nevado' }, // montañas del centro
  { x: 2.5, z: 4, biome: 'volcan' }, // al sur de las montañas
];

/** Columna vertebral de la isla grande: puntos (x, z) y medio ancho en cada uno. */
const SPINE: readonly [number, number, number][] = [
  [-11, 2.4, 1.0], // punta del suroeste
  [-8, 2.1, 1.2],
  [-4.5, 1.3, 1.4],
  [-1.5, 1.1, 1.8],
  [1, 0.3, 4.4], // centro ancho: montañas al norte y el volcán al sur
  [2.5, 0.5, 4.4],
  [5, 0.8, 2.0],
  [6.5, -2.5, 1.4], // de aquí la isla sube hacia el norte
  [7.2, -6, 1.3],
  [7.6, -9.5, 1.1],
];

/** Islas chicas como óvalos: centro y radios. */
const BLOBS: readonly [number, number, number, number][] = [
  [-12, 5.6, 1.4, 2.0], // isla del sur
  [-5.5, 4.6, 2.3, 0.85], // isla de enfrente, al otro lado del mar interior
  [10.2, -12, 2.6, 1.5], // isla del norte
];

function distToSegment(px: number, pz: number, a: readonly [number, number, number], b: readonly [number, number, number]): { d: number; w: number } {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return { d: Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t)), w: a[2] + (b[2] - a[2]) * t };
}

/** ¿Hay tierra en la casilla (x, z)? (sin contar la islita del mar con torii). */
export function isJapanLand(x: number, z: number): boolean {
  for (let i = 0; i < SPINE.length - 1; i++) {
    const { d, w } = distToSegment(x, z, SPINE[i], SPINE[i + 1]);
    if (d <= w) return true;
  }
  return BLOBS.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1);
}

/** Casillas de tierra del mapa. */
export function japanCells(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = -14; z <= 9; z++) for (let x = -14; x <= 13; x++) if (isJapanLand(x, z)) out.push({ x, z });
  return out;
}

type State = 'beaten' | 'current' | 'locked';

interface SpotView {
  root: THREE.Group;
  pad: THREE.MeshStandardMaterial;
  robot: THREE.Group | null;
  tag: THREE.Sprite | null;
  fog: THREE.Group | null;
  anim: ((t: number) => void) | null;
  state: State;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const key = `${color}|${extra.transparent ? 1 : 0}|${extra.emissive ?? ''}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
    mats.set(key, m);
  }
  return m;
};

function box(parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number, extra = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

const C = {
  sand: 0xe8d6a8,
  grass: 0x7fb069,
  grassDark: 0x6a9c58,
  forest: 0x5a8a4a,
  road: 0xf6ead0,
  stone: 0xb8ad97,
};

export class TourView {
  readonly group = new THREE.Group();
  private spots: SpotView[] = [];
  private selected = 0;
  private time = 0;

  constructor() {
    this.group.name = 'torneo';
    // Un poco hacia atrás: la tarjeta de abajo no tapa la parada del suroeste.
    this.group.position.set(2.2, 0, -1);
    this.buildMap();
  }

  /** Tierra de Japón (fija) y el camino punteado entre paradas. */
  private buildMap(): void {
    const land = japanCells();
    const has = new Set(land.map((c) => `${c.x},${c.z}`));
    const coast = (x: number, z: number) => !has.has(`${x + 1},${z}`) || !has.has(`${x - 1},${z}`) || !has.has(`${x},${z + 1}`) || !has.has(`${x},${z - 1}`);
    // Manchas de bosque fijas (sin azar): se ven como un mapa ilustrado.
    const forest = (x: number, z: number) => (Math.sin(x * 1.7 + z * 0.9) + Math.cos(x * 0.6 - z * 1.3)) > 1.1;
    this.group.add(
      buildLand(
        land.map(({ x, z }) => ({
          x,
          z,
          color: coast(x, z) ? C.sand : forest(x, z) ? C.forest : (x + z) % 2 ? C.grass : C.grassDark,
        })),
      ),
    );

    // Camino punteado entre paradas: baldosas sobre la tierra y piedras sobre el agua.
    for (let i = 0; i < SPOTS.length - 1; i++) {
      const a = SPOTS[i];
      const b = SPOTS[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.floor(len / 0.75);
      for (let k = 1; k < n; k++) {
        const x = a.x + ((b.x - a.x) * k) / n;
        const z = a.z + ((b.z - a.z) * k) / n;
        if (SPOTS.some((s) => Math.hypot(s.x - x, s.z - z) < 1.5)) continue;
        if (isJapanLand(Math.round(x), Math.round(z))) box(this.group, 0.32, 0.06, 0.32, C.road, x, 0.03, z).castShadow = false;
        else box(this.group, 0.5, -0.25 - (WATER_Y - 0.4), 0.5, C.stone, x, (-0.25 + WATER_Y - 0.4) / 2, z);
      }
    }
  }

  /** Rehace las paradas según el progreso (se llama al entrar al torneo). */
  build(progress: Progress): void {
    for (const v of this.spots) {
      this.group.remove(v.root);
      disposeObject3D(v.root);
    }
    this.spots = SPOTS.map((spot, i) => {
      const state: State = i < progress.beaten ? 'beaten' : i === progress.beaten ? 'current' : 'locked';
      const root = new THREE.Group();
      root.position.set(spot.x, 0, spot.z);
      root.userData.rival = i;
      // El mar con torii está en el agua: su propia islita de arena.
      if (spot.biome === 'mar') {
        const cells: { x: number; z: number; color: number }[] = [];
        for (let z = -1; z <= 1; z++)
          for (let x = -1; x <= 1; x++)
            if ((Math.abs(x) + Math.abs(z) < 2 || x === 0 || z === 0) && !isJapanLand(spot.x + x, spot.z + z)) cells.push({ x, z, color: C.sand });
        root.add(buildLand(cells));
      }
      // Ring de práctica: base oscura con orilla blanca.
      const pad = new THREE.MeshStandardMaterial({ color: 0x2a2d35, emissive: 0xffd23f, emissiveIntensity: 0, roughness: 0.7 });
      const ring = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5), mat(0xf3ecdc));
      ring.position.y = 0.04;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 1.25), pad);
      top.position.y = 0.06;
      ring.receiveShadow = top.receiveShadow = true;
      root.add(ring, top);

      // Miniatura del lugar, siempre visible (también si el rival sigue bloqueado).
      const mini = new THREE.Group();
      const anim = BIOMES[spot.biome](mini);
      root.add(mini);

      let robot: THREE.Group | null = null;
      let tag: THREE.Sprite | null = null;
      let fog: THREE.Group | null = null;
      const r = RIVALS[i];
      if (state === 'locked') {
        // Niebla sobre el ring: esconde al rival, pero deja ver el paisaje.
        fog = new THREE.Group();
        const cloud = { transparent: true, opacity: 0.85 };
        const puffs: [number, number, number, number][] = [
          [0, 0.55, 0, 1.2],
          [-0.55, 0.45, 0.35, 0.8],
          [0.55, 0.5, -0.25, 0.85],
          [0.15, 1.0, 0.1, 0.7],
        ];
        for (const [x, y, z, s] of puffs) box(fog, s, s * 0.75, s, 0xf5f1e8, x, y, z, cloud).castShadow = false;
        root.add(fog);
        tag = makeTag('???', 0xd8d2c4, '#5d6474', 0.62);
      } else {
        robot = buildRobotModel(r.robot, undefined, r.paint).root;
        robot.position.y = 0.11;
        robot.scale.setScalar(1.15);
        root.add(robot);
        tag = makeTag(state === 'beaten' ? `✓ ${r.name}` : r.name, state === 'beaten' ? 0xbfe3b0 : 0xffd23f, '#10131a', 0.66);
        if (state === 'beaten') {
          // Banderín de victoria.
          box(root, 0.06, 1.1, 0.06, 0x1d2330, 0.85, 0.55, 0.75);
          box(root, 0.42, 0.28, 0.04, 0xd3262e, 1.08, 0.95, 0.75);
        }
      }
      tag.position.set(0, 1.9, 0.2);
      root.add(tag);
      this.group.add(root);
      return { root, pad, robot, tag, fog, anim, state };
    });
    this.select(this.selected);
  }

  select(index: number): void {
    this.selected = Math.max(0, Math.min(SPOTS.length - 1, index));
  }

  /** Parada bajo un punto de la pantalla (coordenadas -1..1), o null. */
  hit(ndc: THREE.Vector2, camera: THREE.Camera): number | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(this.spots.map((v) => v.root), true)) {
      let o: THREE.Object3D | null = h.object;
      while (o && typeof o.userData.rival !== 'number') o = o.parent;
      if (o) return o.userData.rival as number;
    }
    return null;
  }

  update(dt: number): void {
    this.time += dt;
    const t = this.time;
    this.spots.forEach((v, i) => {
      const on = i === this.selected;
      v.pad.emissiveIntensity = on ? 0.35 + Math.sin(t * 4) * 0.15 : 0;
      if (v.robot) {
        v.robot.position.y = 0.11 + (on ? Math.abs(Math.sin(t * 3)) * 0.12 : 0);
        v.robot.rotation.y = on ? Math.sin(t * 1.5) * 0.35 : 0;
      }
      if (v.tag) {
        const s = on ? 1.25 : 1;
        const base = v.tag.userData.base ?? (v.tag.userData.base = v.tag.scale.clone());
        v.tag.scale.set(base.x * s, base.y * s, 1);
      }
      if (v.fog) {
        v.fog.position.x = Math.sin(t * 0.6 + i) * 0.1;
        v.fog.position.y = Math.sin(t * 0.8 + i * 2) * 0.06;
      }
      v.anim?.(t);
    });
  }

  dispose(): void {
    disposeObject3D(this.group);
  }
}

// --- Miniaturas de cada lugar -------------------------------------------------------------------
// Van detrás del ring (z negativo, lejos de la cámara) para no tapar al robot. Cada una puede
// devolver una animación chiquita.

const BIOMES: Record<Biome, (g: THREE.Group) => ((t: number) => void) | null> = {
  /** Torii rojo plantado en el agua, junto a la islita. */
  mar(g) {
    const red = 0xc8352b;
    const dark = 0x2a2320;
    const torii = new THREE.Group();
    const H = 1.8;
    box(torii, 0.18, H, 0.18, red, -0.6, H / 2, 0);
    box(torii, 0.18, H, 0.18, red, 0.6, H / 2, 0);
    box(torii, 1.6, 0.14, 0.18, red, 0, H - 0.4, 0);
    box(torii, 2.0, 0.18, 0.24, red, 0, H, 0);
    box(torii, 2.2, 0.1, 0.28, dark, 0, H + 0.13, 0);
    torii.position.set(-1.2, 0, 0.1); // en la orilla oeste de la islita, de frente a la cámara
    torii.scale.setScalar(0.85);
    g.add(torii);
    return null;
  },

  /** Bosquecito de bambú que se mece. */
  bambu(g) {
    const stalks: THREE.Group[] = [];
    const spots: [number, number, number][] = [
      [-1.2, -1.1, 2.2],
      [-0.6, -1.5, 2.8],
      [0.1, -1.3, 2.4],
      [0.8, -1.6, 3.0],
      [1.3, -1.0, 2.0],
      [-1.5, -0.3, 1.7],
      [1.6, -0.2, 1.8],
    ];
    spots.forEach(([x, z, h], i) => {
      const s = new THREE.Group();
      const segs = Math.round(h / 0.5);
      for (let k = 0; k < segs; k++) box(s, 0.16, 0.48, 0.16, k % 2 ? 0x6fae44 : 0x5f9a3a, 0, 0.25 + k * 0.5, 0);
      box(s, 0.7, 0.08, 0.3, 0x7cb54a, 0.2, h, 0).rotation.z = 0.3;
      box(s, 0.6, 0.08, 0.25, 0x4e8a34, -0.15, h - 0.2, 0.1).rotation.z = -0.35;
      s.position.set(x, 0, z);
      s.userData.phase = i;
      g.add(s);
      stalks.push(s);
    });
    return (t) => stalks.forEach((s) => (s.rotation.z = Math.sin(t * 1.2 + s.userData.phase) * 0.05));
  },

  /** Torre roja y blanca de celosía con dos cerezos en flor. */
  azotea(g) {
    const tower = new THREE.Group();
    const levels: [number, number, number][] = [
      // ancho, alto, color
      [1.2, 0.5, 0xd94a2b],
      [1.0, 0.5, 0xf4f1ea],
      [0.8, 0.5, 0xd94a2b],
      [0.55, 0.5, 0xf4f1ea],
      [0.4, 0.45, 0xd94a2b],
      [0.25, 0.45, 0xf4f1ea],
      [0.12, 0.5, 0xd94a2b],
    ];
    let y = 0;
    for (const [w, h, c] of levels) {
      // Cuatro patas por nivel (celosía) en vez de un bloque sólido.
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) box(tower, 0.1, h, 0.1, c, (sx * w) / 2, y + h / 2, (sz * w) / 2);
      box(tower, w + 0.1, 0.07, w + 0.1, c, 0, y + h, 0);
      y += h;
    }
    box(tower, 0.6, 0.18, 0.6, 0xf4f1ea, 0, 1.3, 0); // mirador
    tower.position.set(0.9, 0, -1.4);
    g.add(tower);
    for (const [x, z] of [
      [-1.3, -1.2],
      [-0.4, -1.7],
    ]) {
      box(g, 0.14, 0.5, 0.14, 0x6b4a33, x, 0.25, z);
      box(g, 0.75, 0.45, 0.75, 0xf4b6c8, x, 0.7, z);
      box(g, 0.45, 0.3, 0.45, 0xfad3df, x + 0.1, 1.0, z - 0.05);
    }
    return null;
  },

  /** Monte nevado en escalones con un estanque de aguas termales que echa vapor. */
  nevado(g) {
    const mountain = new THREE.Group();
    const layers: [number, number][] = [
      [2.6, 0x7d8a8e],
      [2.0, 0x8e999c],
      [1.4, 0xeef4f7],
      [0.8, 0xffffff],
    ];
    layers.forEach(([w, c], k) => box(mountain, w, 0.55, w * 0.8, c, 0, 0.28 + k * 0.55, 0));
    mountain.position.set(0.2, 0, -1.6);
    g.add(mountain);
    // Aguas termales: marco de piedra, agua turquesa y vapor.
    box(g, 0.95, 0.12, 0.75, 0x9a9183, -1.25, 0.06, -0.35);
    box(g, 0.7, 0.13, 0.5, 0x6fd0d0, -1.25, 0.08, -0.35, { emissive: 0x1f6f6f });
    const steam: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const s = box(g, 0.2, 0.2, 0.2, 0xffffff, -1.25, 0.3, -0.35, { transparent: true, opacity: 0.7 });
      s.castShadow = false;
      steam.push(s);
    }
    return (t) =>
      steam.forEach((s, i) => {
        const k = (t * 0.4 + i / 3) % 1;
        s.position.y = 0.25 + k * 0.9;
        s.position.x = -1.25 + Math.sin(k * 6 + i) * 0.1;
        s.scale.setScalar(0.6 + k);
      });
  },

  /** Volcán ancho y escalonado con cráter de lava, un río de lava y humo. */
  volcan(g) {
    const cone = new THREE.Group();
    const layers: [number, number][] = [
      [3.0, 0x3a2f2b],
      [2.3, 0x2d2523],
      [1.6, 0x3a2f2b],
      [1.0, 0x2d2523],
    ];
    layers.forEach(([w, c], k) => box(cone, w, 0.5, w * 0.8, c, 0, 0.25 + k * 0.5, 0));
    const lava = { emissive: 0xff4a0a, emissiveIntensity: 1.2 };
    box(cone, 0.6, 0.06, 0.45, 0xff6a12, 0, 2.02, 0, lava);
    for (let k = 0; k < 3; k++) box(cone, 0.22, 0.12, 0.14, 0xff6a12, 0.15, 1.8 - k * 0.5, 0.42 + k * 0.29, lava);
    cone.position.set(0, 0, -1.7);
    g.add(cone);
    const smoke: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const s = box(g, 0.35, 0.35, 0.35, 0x6b5d58, 0, 2.3, -1.7, { transparent: true, opacity: 0.75 });
      s.castShadow = false;
      smoke.push(s);
    }
    return (t) =>
      smoke.forEach((s, i) => {
        const k = (t * 0.3 + i / 3) % 1;
        s.position.set(k * 0.6, 2.2 + k * 1.4, -1.7);
        s.scale.setScalar(0.6 + k * 1.2);
      });
  },
};
