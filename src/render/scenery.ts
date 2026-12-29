import * as THREE from 'three';
import type { SceneryId } from '../data/environments';
import { CanalScenery } from './canalScenery';
import { DesertScenery } from './desertScenery';
import { JungleScenery } from './jungleScenery';
import { MarketScenery } from './marketScenery';
import { PlaygroundScenery } from './playgroundScenery';
import { RainScenery } from './rainScenery';
import { RooftopScenery } from './rooftopScenery';
import { WATER, type SeaView } from './seaView';
import { SnowScenery } from './snowScenery';

// Paisaje de cada ambiente (versión 1.1): agua, cielo, luces y decoración alrededor del ring.
// Todo de bloques y hecho con código. Solo decoración: no depende de las reglas.
// Ojo con la cámara: está arriba y al frente (z positivo). Lo alto va atrás y a los lados para no
// tapar el ring.

interface Look {
  sky: number;
  hemiSky: number;
  hemiGround: number;
  hemi: number;
  sun: number;
  sunPower: number;
  /** Colores del chapuzón al caer. */
  splash: [number, number];
}

/** Los paisajes de pelea, el interior del taller, el menú y el patio de los minijuegos. */
type LookId = SceneryId | 'taller' | 'estadio' | 'patio';

const LOOKS: Record<LookId, Look> = {
  // El menú de inicio: estadio al anochecer, con sus luces.
  estadio: { sky: 0x252c4c, hemiSky: 0xeef2ff, hemiGround: 0x3a3358, hemi: 1.5, sun: 0xfff1dc, sunPower: 2.1, splash: [0xeaf1f2, 0x7fa3c4] },
  // Los minijuegos de la espera: un patio de juegos de día. Se cae a una alberca de pelotas.
  patio: { sky: 0x9fdcf5, hemiSky: 0xf8fdff, hemiGround: 0x6f9a5a, hemi: 1.55, sun: 0xfff4d6, sunPower: 2.3, splash: [0xffd23f, 0xff5d8f] },
  taller: { sky: 0x4a4038, hemiSky: 0xfff0dc, hemiGround: 0x4a3b30, hemi: 1.25, sun: 0xffe3b8, sunPower: 1.6, splash: [0xeaf1f2, 0x7fa3c4] },
  mar: { sky: 0xefe4cc, hemiSky: 0xfff6e6, hemiGround: 0x2c4670, hemi: 1.35, sun: 0xfff1dc, sunPower: 2.2, splash: [0xeaf1f2, 0x7fa3c4] },
  bambu: { sky: 0xdde6cc, hemiSky: 0xf4f8e4, hemiGround: 0x2a4a30, hemi: 1.3, sun: 0xfff4d8, sunPower: 2.0, splash: [0xd9ead2, 0x5f9a77] },
  volcan: { sky: 0x4b2b26, hemiSky: 0xffd2b0, hemiGround: 0x5a1a0c, hemi: 1.15, sun: 0xffc08a, sunPower: 2.1, splash: [0xffc65a, 0xff5a12] },
  // Atardecer rosado sobre la ciudad; "caer" es caer al piso de la azotea (polvo gris).
  azotea: { sky: 0xf0c6b4, hemiSky: 0xffe6da, hemiGround: 0x4a3a52, hemi: 1.3, sun: 0xffd0a8, sunPower: 2.1, splash: [0xd8d4cc, 0x9a968e] },
  nevado: { sky: 0xdfe8ef, hemiSky: 0xf4f8ff, hemiGround: 0x5a7080, hemi: 1.45, sun: 0xfff6ea, sunPower: 2.0, splash: [0xffffff, 0x8fd6d0] },
  // México. En el mercado y el desierto "caer" es caer al piso: polvo en vez de agua.
  canal: { sky: 0xcfe3e8, hemiSky: 0xf6fbff, hemiGround: 0x2c5a4a, hemi: 1.35, sun: 0xfff1d8, sunPower: 2.1, splash: [0xd6efd8, 0x6fb59a] },
  mercado: { sky: 0xf3dcc0, hemiSky: 0xfff2e0, hemiGround: 0x6a3f2a, hemi: 1.3, sun: 0xffe8c4, sunPower: 2.1, splash: [0xe8cfa0, 0xb8864e] },
  desierto: { sky: 0xf2b680, hemiSky: 0xffe2c0, hemiGround: 0x7a4a2a, hemi: 1.25, sun: 0xffc890, sunPower: 2.3, splash: [0xe8d0a0, 0xc99a5c] },
  // Tarde de lluvia en la capital (gris azulado, pero el ring se sigue leyendo) y selva.
  lluvia: { sky: 0x78889c, hemiSky: 0xe4ecff, hemiGround: 0x3a3f52, hemi: 1.45, sun: 0xdde6ff, sunPower: 1.7, splash: [0xbfd6ea, 0x7f9ab8] },
  piramide: { sky: 0xbfdcc4, hemiSky: 0xf2fbe8, hemiGround: 0x2f4a26, hemi: 1.3, sun: 0xfff0c8, sunPower: 2.1, splash: [0xc9bfa6, 0x6a8a4a] },
};

/** Lugares sin agua: el piso lo pone el propio paisaje. */
const DRY: ReadonlySet<LookId> = new Set<LookId>(['estadio', 'taller', 'patio', 'azotea', 'mercado', 'desierto', 'lluvia', 'piramide']);

/** Azar fijo para que la decoración salga igual cada vez. */
function rand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class Scenery {
  current: LookId = 'mar';
  private readonly bamboo: BambooGrove;
  private readonly volcano: Volcano;
  readonly rooftop: RooftopScenery;
  private readonly snow: SnowScenery;
  private readonly canal: CanalScenery;
  private readonly market: MarketScenery;
  private readonly desert: DesertScenery;
  private readonly rain: RainScenery;
  private readonly jungle: JungleScenery;
  private readonly playground: PlaygroundScenery;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly sea: SeaView,
    private readonly hemi: THREE.HemisphereLight,
    private readonly sun: THREE.DirectionalLight,
    waterY: number,
  ) {
    this.bamboo = new BambooGrove(waterY);
    this.volcano = new Volcano(waterY);
    this.rooftop = new RooftopScenery(waterY);
    this.snow = new SnowScenery(waterY);
    this.canal = new CanalScenery(waterY);
    this.market = new MarketScenery(waterY);
    this.desert = new DesertScenery(waterY);
    scene.add(this.bamboo.group, this.volcano.group, this.rooftop.group, this.snow.group);
    this.rain = new RainScenery(waterY);
    this.jungle = new JungleScenery(waterY);
    this.playground = new PlaygroundScenery(waterY);
    scene.add(this.canal.group, this.market.group, this.desert.group, this.rain.group, this.jungle.group, this.playground.group);
    this.set('mar');
  }

  get splashColors(): [number, number] {
    return LOOKS[this.current].splash;
  }

  set(id: LookId): void {
    this.current = id;
    const look = LOOKS[id];
    (this.scene.background as THREE.Color).set(look.sky);
    (this.scene.fog as THREE.Fog).color.set(look.sky);
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    this.sun.color.set(look.sun);
    this.sun.intensity = look.sunPower;
    this.sea.setPalette(id === 'bambu' ? WATER.estanque : id === 'volcan' ? WATER.lava : id === 'nevado' ? WATER.termal : id === 'canal' ? WATER.canal : WATER.mar);
    this.sea.group.visible = !DRY.has(id);
    this.sea.decor.visible = id === 'mar';
    this.bamboo.group.visible = id === 'bambu';
    this.volcano.group.visible = id === 'volcan';
    this.rooftop.group.visible = id === 'azotea';
    this.snow.group.visible = id === 'nevado';
    this.canal.group.visible = id === 'canal';
    this.market.group.visible = id === 'mercado';
    this.desert.group.visible = id === 'desierto';
    this.rain.group.visible = id === 'lluvia';
    this.jungle.group.visible = id === 'piramide';
    this.playground.group.visible = id === 'patio';
  }

  update(dt: number, time: number): void {
    if (this.current === 'bambu') this.bamboo.update(time);
    if (this.current === 'volcan') this.volcano.update(dt, time);
    if (this.current === 'azotea') this.rooftop.update(dt, time);
    if (this.current === 'nevado') this.snow.update(dt, time);
    if (this.current === 'canal') this.canal.update(time);
    if (this.current === 'mercado') this.market.update(time);
    if (this.current === 'desierto') this.desert.update(time);
    if (this.current === 'lluvia') this.rain.update(dt, time);
    if (this.current === 'piramide') this.jungle.update(time);
    if (this.current === 'patio') this.playground.update(time);
  }
}

// --- Bosque de bambú ----------------------------------------------------------------------------

class BambooGrove {
  readonly group = new THREE.Group();
  private readonly leaves: THREE.Group[] = [];

  constructor(waterY: number) {
    this.group.name = 'bambu';
    const r = rand(17);
    const greens = [0x5f9a3a, 0x6fae44, 0x4f8a33, 0x86b84f];
    const stalks: { x: number; z: number; h: number; c: number }[] = [];
    // Atrás y a los lados del ring, nunca enfrente de la cámara.
    for (let i = 0; i < 70; i++) {
      const a = Math.PI * (0.92 + r() * 1.16); // de la izquierda, por atrás, a la derecha
      const d = 7.2 + r() * 9;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d * 0.85 + 1.5;
      if (z > 3.5 && Math.abs(x) < 9) continue;
      stalks.push({ x, z, h: 7 + r() * 8, c: greens[Math.floor(r() * greens.length)] });
    }
    // Segmentos y nudos como instancias: 2 dibujos para todo el bosque.
    const segH = 1.1;
    const segs: THREE.Matrix4[] = [];
    const segCols: number[] = [];
    const nodes: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    for (const s of stalks) {
      const n = Math.ceil(s.h / segH);
      for (let k = 0; k < n; k++) {
        const y = waterY + k * segH + segH / 2;
        segs.push(m.clone().makeTranslation(s.x, y, s.z));
        segCols.push(k % 2 ? s.c : new THREE.Color(s.c).multiplyScalar(0.9).getHex());
        nodes.push(m.clone().makeTranslation(s.x, y + segH / 2, s.z));
      }
    }
    const seg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, segH, 0.34), new THREE.MeshStandardMaterial({ roughness: 0.6 }), segs.length);
    const node = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0x3f6b28, roughness: 0.7 }), nodes.length);
    const col = new THREE.Color();
    segs.forEach((mm, i) => {
      seg.setMatrixAt(i, mm);
      seg.setColorAt(i, col.set(segCols[i]));
    });
    nodes.forEach((mm, i) => node.setMatrixAt(i, mm));
    seg.castShadow = true;
    this.group.add(seg, node);

    // Hojas: racimos de bloques verdes arriba de algunos tallos (se mecen).
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x7cb54a, roughness: 0.8 });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x4e8a34, roughness: 0.8 });
    const leafGeo = new THREE.BoxGeometry(1.4, 0.18, 0.5);
    stalks.forEach((s, i) => {
      if (i % 2) return;
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const leaf = new THREE.Mesh(leafGeo, k % 2 ? leafMat : leafDark);
        leaf.position.set((k - 1.5) * 0.3, k * 0.25, (k % 2) * 0.3 - 0.15);
        leaf.rotation.set(0.2, k * 1.3, (k % 2 ? 1 : -1) * 0.35);
        g.add(leaf);
      }
      g.position.set(s.x, waterY + s.h, s.z);
      this.group.add(g);
      this.leaves.push(g);
    });

    // Islitas de piedra con musgo de donde salen los tallos, y dos linternas de piedra.
    const stone = new THREE.MeshStandardMaterial({ color: 0x6d6a60, roughness: 0.9 });
    const moss = new THREE.MeshStandardMaterial({ color: 0x5d7f3c, roughness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + (i / 8) * 1.1);
      const d = 8.5 + r() * 5;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6 + r() * 2, 0.8, 2 + r() * 1.5), stone);
      base.position.set(Math.cos(a) * d, waterY + 0.25, Math.sin(a) * d * 0.85 + 1.5);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 1.6), moss);
      top.position.copy(base.position).y += 0.5;
      base.receiveShadow = top.receiveShadow = true;
      this.group.add(base, top);
    }
    this.lantern(stone, -6.8, -4.8, waterY);
    this.lantern(stone, 7.2, -3.4, waterY);
  }

  /** Linterna de piedra de bloques (tōrō). */
  private lantern(stone: THREE.Material, x: number, z: number, waterY: number): void {
    const g = new THREE.Group();
    const glow = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 0.9 });
    const box = (w: number, h: number, d: number, y: number, m: THREE.Material) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.y = y;
      b.castShadow = true;
      g.add(b);
    };
    box(1.2, 0.5, 1.2, 0.25, stone);
    box(0.4, 1.4, 0.4, 1.2, stone);
    box(0.9, 0.2, 0.9, 2.0, stone);
    box(0.6, 0.55, 0.6, 2.38, glow);
    box(1.3, 0.25, 1.3, 2.78, stone);
    box(0.5, 0.3, 0.5, 3.05, stone);
    g.position.set(x, waterY + 0.6, z);
    this.group.add(g);
  }

  update(time: number): void {
    this.leaves.forEach((g, i) => {
      g.rotation.z = Math.sin(time * 0.8 + i) * 0.06;
      g.rotation.x = Math.cos(time * 0.6 + i * 1.7) * 0.04;
    });
  }
}

// --- Volcán -------------------------------------------------------------------------------------
// El ring está dentro del cráter: un lago de lava rodeado de paredes de basalto en escalones, con
// ríos de lava, fumarolas y chispas que suben. (Un cono atrás no se vería: la cámara mira hacia abajo.)

class Volcano {
  readonly group = new THREE.Group();
  private readonly smoke: { mesh: THREE.Mesh; t: number; speed: number; x: number; z: number; y: number }[] = [];
  private readonly embers: THREE.InstancedMesh;
  private readonly emberData: { x: number; y: number; z: number; v: number }[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly lavaMat: THREE.MeshStandardMaterial;

  constructor(private readonly waterY: number) {
    this.group.name = 'volcan';
    const r = rand(29);
    const basalt = [0x2d2523, 0x3a2f2b, 0x241d1b, 0x453832];
    const mats = basalt.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
    const lava = (this.lavaMat = new THREE.MeshStandardMaterial({ color: 0xff6a12, emissive: 0xff4a0a, emissiveIntensity: 1.3 }));

    // Paredes del cráter: bloques en círculo, más altos entre más lejos (escalones).
    const m = new THREE.Matrix4();
    const walls: { matrix: THREE.Matrix4; mat: number }[] = [];
    const vents: { x: number; z: number; y: number }[] = [];
    for (let ring = 0; ring < 4; ring++) {
      const radius = 8.6 + ring * 1.6;
      const count = Math.round(radius * 3.2);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.37;
        const x = Math.cos(a) * radius * 1.15; // un poco ovalado: la pantalla es ancha
        const z = Math.sin(a) * radius;
        // Más bajo enfrente (cerca de la cámara), más alto atrás.
        const back = (1 - Math.sin(a)) / 2; // 1 atrás, 0 enfrente
        const top = waterY + 0.6 + ring * (0.7 + back * 0.9) + r() * 0.8;
        const h = top - (waterY - 1.5);
        const w = 1.8 + r() * 0.8;
        m.compose(
          new THREE.Vector3(x, waterY - 1.5 + h / 2, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + (r() - 0.5) * 0.3, 0)),
          new THREE.Vector3(1.4, h, w),
        );
        walls.push({ matrix: m.clone(), mat: Math.floor(r() * mats.length) });
        if (ring === 3 && r() < 0.18) vents.push({ x, z, y: top });
      }
    }
    // Un grupo de instancias por color de roca: 4 dibujos para todo el cráter.
    const geo = new THREE.BoxGeometry(1, 1, 1);
    mats.forEach((mat, k) => {
      const mine = walls.filter((w) => w.mat === k);
      const inst = new THREE.InstancedMesh(geo, mat, mine.length);
      mine.forEach((w, i) => inst.setMatrixAt(i, w.matrix));
      inst.receiveShadow = true;
      this.group.add(inst);
    });

    // Ríos de lava que bajan por las paredes hasta el lago.
    for (const a of [-2.3, -1.6, -0.6, 0.5, 2.6, 3.4]) {
      for (let k = 0; k < 4; k++) {
        const radius = 8.4 + k * 1.6;
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 1.5), lava);
        const back = (1 - Math.sin(a)) / 2;
        step.position.set(Math.cos(a) * radius * 1.15, waterY + 0.75 + k * (0.7 + back * 0.9), Math.sin(a) * radius);
        step.rotation.y = -a;
        this.group.add(step);
      }
    }

    // Fumarolas: humo gris que sale de algunas grietas de la pared.
    const smokeMat = new THREE.MeshStandardMaterial({ color: 0x5e524e, roughness: 1, transparent: true, opacity: 0.7 });
    for (const v of vents.slice(0, 6)) {
      for (let i = 0; i < 3; i++) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), smokeMat);
        this.group.add(mesh);
        this.smoke.push({ mesh, t: i / 3 + r() * 0.1, speed: 0.12 + r() * 0.06, x: v.x, z: v.z, y: v.y });
      }
    }

    // Chispas que suben del lago de lava alrededor del ring.
    const count = 40;
    this.embers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }), count);
    this.embers.frustumCulled = false;
    for (let i = 0; i < count; i++) this.emberData.push(this.newEmber(r, true));
    this.group.add(this.embers);
  }

  private newEmber(r: () => number = Math.random, spread = false): { x: number; y: number; z: number; v: number } {
    const a = r() * Math.PI * 2;
    const d = 5.5 + r() * 3;
    return { x: Math.cos(a) * d, y: this.waterY + (spread ? r() * 6 : 0), z: Math.sin(a) * d, v: 0.6 + r() * 0.9 };
  }

  update(dt: number, time: number): void {
    this.lavaMat.emissiveIntensity = 1.2 + Math.sin(time * 2.2) * 0.2;
    for (const s of this.smoke) {
      s.t = (s.t + dt * s.speed) % 1;
      const k = s.t;
      s.mesh.position.set(s.x + k * 1.5, s.y + 0.3 + k * 4, s.z);
      s.mesh.scale.setScalar(0.6 + k * 2);
      s.mesh.rotation.set(k * 2, k * 3, 0);
    }
    this.emberData.forEach((e, i) => {
      e.y += e.v * dt;
      if (e.y > this.waterY + 6) Object.assign(e, this.newEmber());
      this.dummy.position.set(e.x + Math.sin(e.y * 2 + i) * 0.2, e.y, e.z);
      this.dummy.scale.setScalar(Math.max(0.01, 1 - (e.y - this.waterY) / 6));
      this.dummy.updateMatrix();
      this.embers.setMatrixAt(i, this.dummy.matrix);
    });
    this.embers.instanceMatrix.needsUpdate = true;
  }
}
