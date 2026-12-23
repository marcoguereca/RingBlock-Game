import * as THREE from 'three';
import { RIVALS } from '../data/tournament';
import type { Progress } from '../save/progress';
import { disposeObject3D } from './dispose';
import { buildLand } from './islandView';
import { makeTag } from './label';
import { buildRobotModel } from './models';
import { WATER_Y } from './arenaView';

// Torneo como cadena de islitas (etapa 8): una islita por rival, unidas por piedras sobre el agua.
// Las vencidas llevan banderín, la que sigue brilla y las bloqueadas se esconden en la niebla.

/** Centro de cada islita, de izquierda a derecha, en zigzag. */
export const ISLETS: readonly [number, number][] = [
  [-7.6, 0.2],
  [-3.8, -2.4],
  [0, 0.2],
  [3.8, -2.4],
  [7.6, 0.2],
];

type State = 'beaten' | 'current' | 'locked';

interface IsletView {
  root: THREE.Group;
  pad: THREE.MeshStandardMaterial;
  robot: THREE.Group | null;
  tag: THREE.Sprite | null;
  fog: THREE.Group | null;
  state: State;
}

const mats = new Map<number, THREE.MeshStandardMaterial>();
const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const key = color + (extra.transparent ? 0.5 : 0);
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

/** Celdas de una islita: un cuadro de 3×3 con una casilla más a cada lado. */
const ISLET_CELLS: [number, number][] = [];
for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(z) <= 2 || (Math.abs(x) <= 1 && Math.abs(z) <= 1)) ISLET_CELLS.push([x, z]);

export class TourView {
  readonly group = new THREE.Group();
  private islets: IsletView[] = [];
  private selected = 0;
  private time = 0;

  constructor() {
    this.group.name = 'torneo';
    // Piedras para cruzar de una islita a la siguiente.
    for (let i = 0; i < ISLETS.length - 1; i++) {
      const [ax, az] = ISLETS[i];
      const [bx, bz] = ISLETS[i + 1];
      for (const t of [0.42, 0.58]) {
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        // De bajo el agua hasta un poco por debajo del pasto.
        const bottom = WATER_Y - 0.4;
        const top = -0.25;
        box(this.group, 0.6, top - bottom, 0.6, 0xb8ad97, x, (top + bottom) / 2, z);
      }
    }
  }

  /** Rehace las islitas según el progreso (se llama al entrar al torneo). */
  build(progress: Progress): void {
    for (const v of this.islets) {
      this.group.remove(v.root);
      disposeObject3D(v.root);
    }
    this.islets = ISLETS.map(([cx, cz], i) => {
      const state: State = i < progress.beaten ? 'beaten' : i === progress.beaten ? 'current' : 'locked';
      const root = new THREE.Group();
      root.position.set(cx, 0, cz);
      root.userData.rival = i;
      const grass = state === 'locked' ? 0x9aa09a : 0x7fb069;
      const sand = state === 'locked' ? 0xc9c4b6 : 0xe8d6a8;
      root.add(buildLand(ISLET_CELLS.map(([x, z]) => ({ x, z, color: Math.abs(x) + Math.abs(z) >= 2 ? sand : grass }))));
      // Ring de práctica: base oscura con orilla blanca.
      const pad = new THREE.MeshStandardMaterial({ color: 0x2a2d35, emissive: 0xffd23f, emissiveIntensity: 0, roughness: 0.7 });
      const ring = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5), mat(0xf3ecdc));
      ring.position.y = 0.04;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 1.25), pad);
      top.position.y = 0.06;
      ring.receiveShadow = top.receiveShadow = true;
      root.add(ring, top);
      // Número del rival en una estaca.
      box(root, 0.08, 0.8, 0.08, 0x9a6b3f, -1.1, 0.4, -0.9);

      let robot: THREE.Group | null = null;
      let tag: THREE.Sprite | null = null;
      let fog: THREE.Group | null = null;
      const r = RIVALS[i];
      if (state === 'locked') {
        // Niebla: nube de bloques que tapa la islita.
        fog = new THREE.Group();
        const cloud = { transparent: true, opacity: 0.88 };
        const puffs: [number, number, number, number][] = [
          [0, 0.9, 0, 1.6],
          [-0.9, 0.7, 0.4, 1.1],
          [0.9, 0.75, -0.3, 1.2],
          [0.3, 1.5, 0.2, 1.0],
          [-0.5, 1.35, -0.5, 0.9],
        ];
        for (const [x, y, z, s] of puffs) box(fog, s, s * 0.75, s, 0xf5f1e8, x, y, z, cloud).castShadow = false;
        root.add(fog);
        tag = makeTag('???', 0xd8d2c4, '#5d6474', 0.62);
        tag.position.set(0, 2.6, 0);
      } else {
        robot = buildRobotModel(r.robot, undefined, r.paint).root;
        robot.position.y = 0.11;
        robot.scale.setScalar(1.15);
        root.add(robot);
        tag = makeTag(state === 'beaten' ? `✓ ${r.name}` : r.name, state === 'beaten' ? 0xbfe3b0 : 0xffd23f, '#10131a', 0.66);
        tag.position.set(0, 1.95, 0);
        if (state === 'beaten') {
          // Banderín de victoria.
          box(root, 0.06, 1.1, 0.06, 0x1d2330, 1.15, 0.55, -0.85);
          box(root, 0.42, 0.28, 0.04, 0xd3262e, 1.38, 0.95, -0.85);
        }
      }
      root.add(tag);
      this.group.add(root);
      return { root, pad, robot, tag, fog, state };
    });
    this.select(this.selected);
  }

  select(index: number): void {
    this.selected = Math.max(0, Math.min(ISLETS.length - 1, index));
  }

  /** Islita bajo un punto de la pantalla (coordenadas -1..1), o null. */
  hit(ndc: THREE.Vector2, camera: THREE.Camera): number | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(this.islets.map((v) => v.root), true)) {
      let o: THREE.Object3D | null = h.object;
      while (o && typeof o.userData.rival !== 'number') o = o.parent;
      if (o) return o.userData.rival as number;
    }
    return null;
  }

  update(dt: number): void {
    this.time += dt;
    const t = this.time;
    this.islets.forEach((v, i) => {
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
        v.fog.position.x = Math.sin(t * 0.6 + i) * 0.15;
        v.fog.position.y = Math.sin(t * 0.8 + i * 2) * 0.08;
      }
    });
  }

  dispose(): void {
    disposeObject3D(this.group);
  }
}
