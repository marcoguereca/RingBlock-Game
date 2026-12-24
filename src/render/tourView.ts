import * as THREE from 'three';
import type { Country } from '../data/environments';
import { RIVALS, type Phase } from '../data/tournament';
import type { Progress } from '../save/progress';
import { disposeObject3D } from './dispose';
import { buildLand } from './islandView';
import { makeTag } from './label';
import { stockBuild } from '../data/parts';
import { buildLook } from './models';
import { WATER_Y } from './arenaView';
import { t } from '../i18n';

// Torneo como mapa del país hecho de bloques (una fase por país). Cada rival tiene su parada en el
// lugar donde pelea, con una miniatura del paisaje: así se ve el lugar desde antes de entrar.
// Lugares *inspirados* en sitios reales, sin sus nombres (ARQUITECTURA.md §9).
// Japón (ruta corta, decisión de Marco): mar con torii (suroeste) → bambú → azotea de la torre roja →
// monte nevado → volcán. México: trajinera en los canales (centro) → mercado (sur) → desierto (norte)
// → azotea con lluvia (la capital) → pirámide en la selva (península del este).
// Las vencidas llevan banderín, la que sigue brilla y las bloqueadas tienen niebla sobre el ring,
// pero su paisaje se alcanza a ver. Las que aún no existen dicen "Pronto".

export type Biome = 'mar' | 'bambu' | 'azotea' | 'nevado' | 'volcan' | 'trajinera' | 'mercado' | 'desierto' | 'lluvia' | 'piramide';

export interface Spot {
  x: number;
  z: number;
  biome: Biome;
}

/** Forma del país: columna vertebral (x, z, medio ancho) por tramos, más islas/penínsulas como óvalos. */
export interface CountryMap {
  spines: readonly (readonly [number, number, number])[][];
  blobs: readonly [number, number, number, number][];
  spots: readonly Spot[];
  /** Corrimiento del mapa para que quede centrado arriba de la tarjeta. */
  offset: [number, number];
  /** Color de la tierra según dónde está (desierto al norte en México, por ejemplo). */
  ground: (x: number, z: number) => number | null;
}

const C = {
  sand: 0xe8d6a8,
  grass: 0x7fb069,
  grassDark: 0x6a9c58,
  forest: 0x5a8a4a,
  road: 0xf6ead0,
  stone: 0xb8ad97,
  dry: 0xdcc28a,
  dryDark: 0xcfb47a,
};

export const MAPS: Record<Country, CountryMap> = {
  japon: {
    spines: [
      [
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
      ],
    ],
    blobs: [
      [-12, 5.6, 1.4, 2.0], // isla del sur
      [-5.5, 4.6, 2.3, 0.85], // isla de enfrente, al otro lado del mar interior
      [10.2, -12, 2.6, 1.5], // isla del norte
    ],
    spots: [
      { x: -9, z: 4, biome: 'mar' }, // islita en el mar interior del suroeste
      { x: -4, z: 1, biome: 'bambu' },
      { x: 6, z: 2, biome: 'azotea' }, // costa del este
      { x: 1, z: -3, biome: 'nevado' }, // montañas del centro
      { x: 2.5, z: 4, biome: 'volcan' }, // al sur de las montañas
    ],
    offset: [2.2, -1],
    ground: () => null,
  },
  mexico: {
    spines: [
      // Península larga del oeste.
      [
        [-13.5, -8.5, 0.8],
        [-12, -4.5, 0.9],
        [-10, -0.5, 0.8],
        [-8.6, 2.2, 0.6],
      ],
      // Tierra grande: ancha al norte, se angosta hacia el sur y da vuelta al este.
      [
        [-9, -8.5, 2.6],
        [-5, -6.5, 3.4],
        [-1, -4, 3.2],
        [1, -0.5, 2.8],
        [3, 2, 2.2],
        [5.5, 4, 1.8],
        [7, 4.6, 1.3], // la parte angosta
        [9, 4.4, 1.7],
      ],
      // Península del este, apuntando al norte.
      [
        [9, 4.4, 1.6],
        [10.2, 1.5, 1.9],
        [11, -1.5, 1.9],
      ],
    ],
    blobs: [[11.2, -0.5, 2.0, 2.2]],
    spots: [
      { x: 3, z: 2.5, biome: 'trajinera' }, // canales al sur de la capital
      { x: 7.3, z: 4.6, biome: 'mercado' }, // el sur
      { x: -6, z: -6, biome: 'desierto' }, // el norte
      { x: -0.5, z: -1, biome: 'lluvia' }, // la capital
      { x: 10.8, z: 0.2, biome: 'piramide' }, // la selva de la península
    ],
    offset: [1, -0.8],
    ground: (x, z) => (z < -2.5 ? ((x + z) % 2 ? C.dry : C.dryDark) : null),
  },
};

function distToSegment(px: number, pz: number, a: readonly [number, number, number], b: readonly [number, number, number]): { d: number; w: number } {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return { d: Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t)), w: a[2] + (b[2] - a[2]) * t };
}

/** ¿Hay tierra en la casilla (x, z) de ese mapa? */
export function isLand(map: CountryMap, x: number, z: number): boolean {
  for (const spine of map.spines)
    for (let i = 0; i < spine.length - 1; i++) {
      const { d, w } = distToSegment(x, z, spine[i], spine[i + 1]);
      if (d <= w) return true;
    }
  return map.blobs.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1);
}

/** Casillas de tierra del mapa. */
export function mapCells(map: CountryMap): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = -15; z <= 9; z++) for (let x = -16; x <= 15; x++) if (isLand(map, x, z)) out.push({ x, z });
  return out;
}

// Atajos de Japón (los usan las pruebas de la etapa 9).
export const SPOTS = MAPS.japon.spots;
export const isJapanLand = (x: number, z: number) => isLand(MAPS.japon, x, z);
export const japanCells = () => mapCells(MAPS.japon);

type State = 'beaten' | 'current' | 'locked' | 'soon';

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


export class TourView {
  readonly group = new THREE.Group();
  private spots: SpotView[] = [];
  private selected = 0;
  private time = 0;
  private phase: Phase | null = null;
  /** Tierra y caminos de cada país (se hacen una vez y se muestran según la fase). */
  private readonly lands = new Map<Country, THREE.Group>();

  constructor() {
    this.group.name = 'torneo';
  }

  /** Tierra del país (fija) y el camino punteado entre paradas. */
  private landOf(country: Country): THREE.Group {
    let g = this.lands.get(country);
    if (g) return g;
    g = new THREE.Group();
    this.lands.set(country, g);
    this.group.add(g);
    const map = MAPS[country];
    const SPOTS = map.spots;
    const land = mapCells(map);
    const has = new Set(land.map((c) => `${c.x},${c.z}`));
    const coast = (x: number, z: number) => !has.has(`${x + 1},${z}`) || !has.has(`${x - 1},${z}`) || !has.has(`${x},${z + 1}`) || !has.has(`${x},${z - 1}`);
    // Manchas de bosque fijas (sin azar): se ven como un mapa ilustrado.
    const forest = (x: number, z: number) => (Math.sin(x * 1.7 + z * 0.9) + Math.cos(x * 0.6 - z * 1.3)) > 1.1;
    g.add(
      buildLand(
        land.map(({ x, z }) => ({
          x,
          z,
          color: coast(x, z) ? C.sand : (map.ground(x, z) ?? (forest(x, z) ? C.forest : (x + z) % 2 ? C.grass : C.grassDark)),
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
        if (isLand(map, Math.round(x), Math.round(z))) box(g, 0.32, 0.06, 0.32, C.road, x, 0.03, z).castShadow = false;
        else box(g, 0.5, -0.25 - (WATER_Y - 0.4), 0.5, C.stone, x, (-0.25 + WATER_Y - 0.4) / 2, z);
      }
    }
    return g;
  }

  /** Rehace las paradas del país según el progreso (al entrar al torneo o al cambiar de país). */
  build(progress: Progress, phase: Phase): void {
    for (const v of this.spots) {
      this.group.remove(v.root);
      disposeObject3D(v.root);
    }
    this.phase = phase;
    const map = MAPS[phase.id];
    for (const [id, g] of this.lands) g.visible = id === phase.id;
    this.landOf(phase.id).visible = true;
    this.group.position.set(map.offset[0], 0, map.offset[1]);
    this.spots = map.spots.map((spot, k) => {
      const i = phase.from + k; // índice en RIVALS
      const exists = i < RIVALS.length;
      const state: State = !exists ? 'soon' : i < progress.beaten ? 'beaten' : i === progress.beaten ? 'current' : 'locked';
      const root = new THREE.Group();
      root.position.set(spot.x, 0, spot.z);
      if (exists) root.userData.rival = i;
      // El mar con torii está en el agua: su propia islita de arena.
      if (spot.biome === 'mar') {
        const cells: { x: number; z: number; color: number }[] = [];
        for (let z = -1; z <= 1; z++)
          for (let x = -1; x <= 1; x++)
            if ((Math.abs(x) + Math.abs(z) < 2 || x === 0 || z === 0) && !isLand(map, spot.x + x, spot.z + z)) cells.push({ x, z, color: C.sand });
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
      if (state === 'soon') {
        tag = makeTag(t('tour.soon'), 0xd8d2c4, '#5d6474', 0.55);
      } else if (state === 'locked') {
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
        robot = buildLook(stockBuild(r.id)).root;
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

  /** Resalta el rival `index` (índice en RIVALS) si es de este país. */
  select(index: number): void {
    this.selected = this.phase ? index - this.phase.from : index;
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

  // --- México ---

  /** Canal verde con una trajinera de colores (arco con letrero de colores, sin texto). */
  trajinera(g) {
    box(g, 3.4, 0.12, 1.0, 0x3f8f7a, 0, 0.02, -1.5, { emissive: 0x0f3a30 }); // canal
    const boat = new THREE.Group();
    const colors = [0xe4007c, 0xffd23f, 0x13a8a0, 0xf06a1a];
    colors.forEach((c, k) => box(boat, 0.5, 0.25, 0.7, c, -0.75 + k * 0.5, 0.2, 0));
    box(boat, 0.1, 0.6, 0.1, 0x6b4423, -1.0, 0.6, -0.3);
    box(boat, 0.1, 0.6, 0.1, 0x6b4423, -1.0, 0.6, 0.3);
    box(boat, 0.16, 0.3, 0.85, 0xe4007c, -1.0, 1.0, 0); // arco del frente
    box(boat, 1.8, 0.08, 0.8, 0xf6ead0, 0, 0.85, 0); // techito
    for (let k = 0; k < 4; k++) box(boat, 0.12, 0.12, 0.12, colors[(k + 1) % 4], -0.6 + k * 0.4, 0.95, 0.38); // flores
    boat.position.set(0, 0, -1.5);
    g.add(boat);
    // Árboles altos y delgados de la orilla.
    for (const x of [-1.6, 1.6]) {
      box(g, 0.14, 1.6, 0.14, 0x6b4423, x, 0.8, -2.2);
      box(g, 0.4, 1.4, 0.4, 0x3f7a3a, x, 1.9, -2.2);
    }
    return (t) => {
      boat.position.y = Math.sin(t * 1.6) * 0.04;
      boat.rotation.z = Math.sin(t * 1.2) * 0.04;
    };
  },

  /** Puesto de mercado: toldo de rayas, cajas de fruta y papel picado. */
  mercado(g) {
    for (const [x, z] of [
      [-1.1, -0.9],
      [1.1, -0.9],
      [-1.1, -2.1],
      [1.1, -2.1],
    ]) box(g, 0.1, 1.3, 0.1, 0x6b4423, x, 0.65, z);
    for (let k = 0; k < 6; k++) box(g, 0.42, 0.1, 1.5, k % 2 ? 0xffd23f : 0xe4007c, -1.05 + k * 0.42, 1.35, -1.5);
    box(g, 2.0, 0.4, 0.8, 0x9a6b3f, 0, 0.2, -1.7); // mesa
    const fruit = [0xf06a1a, 0xd3262e, 0x7fb069, 0xffd23f];
    fruit.forEach((c, k) => {
      box(g, 0.42, 0.25, 0.42, 0xb8864e, -0.7 + k * 0.46, 0.53, -1.7);
      box(g, 0.32, 0.12, 0.32, c, -0.7 + k * 0.46, 0.7, -1.7);
    });
    const flags: THREE.Mesh[] = [];
    [0xe4007c, 0x13a8a0, 0xffd23f, 0xf06a1a, 0x7a4fc9].forEach((c, k) => {
      flags.push(box(g, 0.3, 0.3, 0.03, c, -1.2 + k * 0.6, 1.75, -0.9));
    });
    box(g, 2.6, 0.03, 0.03, 0x1d2330, 0, 1.92, -0.9);
    return (t) => flags.forEach((f, k) => (f.rotation.x = Math.sin(t * 2 + k) * 0.25));
  },

  /** Desierto: sahuaro, nopal y una meseta rojiza. */
  desierto(g) {
    box(g, 3.2, 0.06, 1.6, 0xe2c792, 0, 0.03, -1.6);
    // Sahuaro.
    box(g, 0.35, 2.0, 0.35, 0x4f8a4a, 0.9, 1.0, -1.8);
    box(g, 0.5, 0.25, 0.25, 0x4f8a4a, 1.25, 1.0, -1.8);
    box(g, 0.25, 0.7, 0.25, 0x4f8a4a, 1.4, 1.35, -1.8);
    box(g, 0.5, 0.25, 0.25, 0x4f8a4a, 0.55, 1.3, -1.8);
    box(g, 0.25, 0.6, 0.25, 0x4f8a4a, 0.4, 1.6, -1.8);
    // Nopal: pencas planas.
    box(g, 0.55, 0.65, 0.12, 0x5f9a3a, -0.8, 0.33, -1.3);
    box(g, 0.45, 0.55, 0.12, 0x6fae44, -1.05, 0.85, -1.3).rotation.z = 0.4;
    box(g, 0.45, 0.55, 0.12, 0x6fae44, -0.5, 0.85, -1.3).rotation.z = -0.4;
    box(g, 0.1, 0.1, 0.1, 0xe4007c, -0.5, 1.15, -1.3); // tuna
    // Meseta.
    box(g, 1.5, 1.2, 0.9, 0xb5653a, -0.6, 0.6, -2.4);
    box(g, 1.2, 0.3, 0.8, 0xc97a48, -0.6, 1.35, -2.4);
    return null;
  },

  /** Azotea de la capital con nube de lluvia. */
  lluvia(g) {
    box(g, 2.2, 0.9, 1.3, 0x8e8a92, 0, 0.45, -1.8);
    box(g, 0.6, 0.6, 0.6, 0x5d7fa8, 0.6, 1.2, -1.9); // tinaco
    box(g, 0.1, 0.8, 0.1, 0x3b3f48, -0.7, 1.3, -1.9); // antena
    const cloud = new THREE.Group();
    box(cloud, 1.6, 0.5, 0.9, 0x8a919c, 0, 0, 0);
    box(cloud, 1.0, 0.45, 0.7, 0x9aa1ab, 0.3, 0.35, 0);
    cloud.position.set(-0.2, 2.6, -1.6);
    g.add(cloud);
    const drops: THREE.Mesh[] = [];
    for (let k = 0; k < 6; k++) drops.push(box(g, 0.05, 0.22, 0.05, 0x7fb8e8, -0.8 + k * 0.3, 2, -1.6));
    return (t) =>
      drops.forEach((d, k) => {
        const q = (t * 0.9 + k * 0.17) % 1;
        d.position.y = 2.3 - q * 1.5;
      });
  },

  /** Pirámide escalonada en la selva. */
  piramide(g) {
    const steps = [2.6, 2.0, 1.45, 0.95];
    steps.forEach((w, k) => box(g, w, 0.45, w, k % 2 ? 0xa59c86 : 0xb8ae96, 0, 0.23 + k * 0.45, -1.9));
    box(g, 0.5, 0.45, 0.5, 0x8a7f6a, 0, 2.03, -1.9); // templo de arriba
    box(g, 0.5, 1.8, 0.12, 0xc9bfa6, 0, 0.9, -0.62).rotation.x = -0.75; // escalera
    for (const [x, z] of [
      [-1.8, -1.2],
      [1.8, -1.4],
      [-1.5, -2.8],
      [1.6, -2.7],
    ]) {
      box(g, 0.16, 0.9, 0.16, 0x6b4423, x, 0.45, z);
      box(g, 0.9, 0.7, 0.9, 0x2f7a3a, x, 1.1, z);
    }
    return null;
  },
};
