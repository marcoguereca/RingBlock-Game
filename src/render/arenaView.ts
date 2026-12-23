import * as THREE from 'three';
import { isTile } from '../rules/arena';
import type { Arena } from '../rules/types';

// Ring de bloques: superficie oscura con orilla blanca, como un mini-sumo. Cada casilla está sobre su
// propia columna de piedra que baja hasta el agua: cuando la casilla se cae, cae con su columna y
// queda un hueco por el que se ve el mar. Solo lee el estado de las reglas.

const COLORS = {
  tileA: 0x2c3038,
  tileB: 0x343944,
  edge: 0xf3efe4,
  warn: 0xff4d3d,
  base: 0x8a857a, // piedra
  baseDark: 0x5f5a52,
};

export const TILE_HEIGHT = 0.5;
export const WATER_Y = -3.2;

export function toWorld(arena: Arena, x: number, y: number): { x: number; z: number } {
  return { x: x - (arena.width - 1) / 2, z: y - (arena.height - 1) / 2 };
}

interface TileView {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  baseMat: THREE.Material;
  fallSpeed: number;
  falling: boolean;
  /** Índice de su columna en las instancias de piedra. */
  index: number;
  /** Dirección hacia afuera del ring (para ladear la columna al caer). */
  tiltX: number;
  tiltZ: number;
  /** Se volvió lava (peligro del volcán): está hundida y brilla; luego vuelve. */
  lava: boolean;
}

/** Lo que el peligro del ambiente le hace al ring este cuadro. */
export interface TileHazards {
  /** Casillas que brillan porque van a desaparecer. */
  hot: readonly { x: number; y: number }[];
  /** Casillas que ahora son lava (van a volver). */
  gone: readonly { x: number; y: number }[];
  /** Escarcha: van a congelarse (aviso del hielo). */
  frost?: readonly { x: number; y: number }[];
  /** Hielo: quien llega aquí se resbala. */
  ice?: readonly { x: number; y: number }[];
}

const NO_HAZARDS: TileHazards = { hot: [], gone: [] };

export class ArenaView {
  readonly group = new THREE.Group();
  private readonly tiles: TileView[] = [];
  private blinkSpeed = 18;
  /** Columnas de piedra bajo las casillas: dos grupos de instancias (2 dibujos en vez de uno por casilla). */
  private readonly upper: THREE.InstancedMesh;
  private readonly lower: THREE.InstancedMesh;
  private readonly upperOffset: THREE.Matrix4;
  private readonly lowerOffset: THREE.Matrix4;
  private readonly tmp = new THREE.Matrix4();
  private static readonly HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Casilla que se calienta (aviso): rojo oscuro que late. */
  private readonly hotMat = new THREE.MeshStandardMaterial({ color: 0x8a2410, emissive: 0xc8300c, emissiveIntensity: 0.8, roughness: 0.6 });
  /** Lava: amarillo-naranja brillante, hundida. */
  private readonly lavaMat = new THREE.MeshStandardMaterial({ color: 0xffb02e, emissive: 0xff7a12, emissiveIntensity: 1.2, roughness: 0.4 });
  /** Escarcha (aviso): azul pálido que late. */
  private readonly frostMat = new THREE.MeshStandardMaterial({ color: 0x6f9cb8, emissive: 0x3f86b8, emissiveIntensity: 0.4, roughness: 0.5 });
  /** Hielo: casi blanco, liso y brillante. */
  private readonly iceMat = new THREE.MeshStandardMaterial({ color: 0x9fdcf5, emissive: 0x5fc0ee, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0.15 });
  private readonly warnMat = new THREE.MeshStandardMaterial({
    color: COLORS.warn,
    emissive: COLORS.warn,
    emissiveIntensity: 0.6,
    roughness: 0.6,
  });

  constructor(private readonly base: Arena) {
    this.group.name = 'arena';
    const tileGeo = new THREE.BoxGeometry(0.98, TILE_HEIGHT, 0.98);
    // Columna bajo cada casilla: una franja de piedra clara y debajo piedra oscura hasta el agua.
    const upperH = 1.2;
    const lowerH = -WATER_Y - TILE_HEIGHT - upperH + 1.5; // se hunde un poco bajo el agua
    const upperGeo = new THREE.BoxGeometry(1, upperH, 1);
    const lowerGeo = new THREE.BoxGeometry(1, lowerH, 1);
    const mats = new Map<number, THREE.MeshStandardMaterial>();
    const mat = (color: number) => {
      let m = mats.get(color);
      if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05 });
        mats.set(color, m);
      }
      return m;
    };

    let count = 0;
    for (let y = 0; y < base.height; y++) for (let x = 0; x < base.width; x++) if (isTile(base, x, y)) count++;
    this.upper = new THREE.InstancedMesh(upperGeo, mat(COLORS.base), count);
    this.lower = new THREE.InstancedMesh(lowerGeo, mat(COLORS.baseDark), count);
    for (const m of [this.upper, this.lower]) {
      m.receiveShadow = true;
      m.frustumCulled = false; // las instancias se mueven al caer
      this.group.add(m);
    }
    this.upperOffset = new THREE.Matrix4().makeTranslation(0, -TILE_HEIGHT / 2 - upperH / 2, 0);
    this.lowerOffset = new THREE.Matrix4().makeTranslation(0, -TILE_HEIGHT / 2 - upperH - lowerH / 2, 0);

    for (let y = 0; y < base.height; y++) {
      for (let x = 0; x < base.width; x++) {
        if (!isTile(base, x, y)) continue;
        const edge = !isTile(base, x + 1, y) || !isTile(base, x - 1, y) || !isTile(base, x, y + 1) || !isTile(base, x, y - 1);
        const baseMat = mat(edge ? COLORS.edge : (x + y) % 2 ? COLORS.tileA : COLORS.tileB);
        const mesh = new THREE.Mesh(tileGeo, baseMat);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.group.add(mesh);
        const w = toWorld(base, x, y);
        const len = Math.hypot(w.x, w.z) || 1;
        const t: TileView = { mesh, x, y, baseMat, fallSpeed: 0, falling: false, index: this.tiles.length, tiltX: w.x / len, tiltZ: w.z / len, lava: false };
        this.placeTile(t);
        this.tiles.push(t);
      }
    }

    // El agua la dibuja SeaView.
  }

  /** Con "reducir movimiento" la orilla que va a caerse parpadea más despacio. */
  setReducedMotion(on: boolean): void {
    this.blinkSpeed = on ? 5 : 18;
  }

  /** `current` = casillas que siguen en pie este asalto; `warning` = las que van a caerse. */
  update(current: Arena, warning: readonly { x: number; y: number }[], time: number, dt: number, hazards: TileHazards = NO_HAZARDS): void {
    const key = (c: { x: number; y: number }) => c.y * current.width + c.x;
    const warned = new Set(warning.map(key));
    const hot = new Set(hazards.hot.map(key));
    const gone = new Set(hazards.gone.map(key));
    const frost = new Set((hazards.frost ?? []).map(key));
    const ice = new Set((hazards.ice ?? []).map(key));
    const frostOn = Math.sin(time * this.blinkSpeed * 0.5) > -0.5;
    const blinkOn = Math.sin(time * this.blinkSpeed) > 0;
    const hotOn = Math.sin(time * this.blinkSpeed * 0.7) > -0.3;
    this.lavaMat.emissiveIntensity = 1 + Math.sin(time * 3) * 0.25;
    for (const t of this.tiles) {
      const k = t.y * current.width + t.x;
      const standing = isTile(current, t.x, t.y);
      if (standing) {
        if (t.falling || t.lava) this.placeTile(t); // nuevo asalto o la lava se enfrió: la casilla vuelve
        t.mesh.material =
          warned.has(k) && blinkOn
            ? this.warnMat
            : hot.has(k) && hotOn
              ? this.hotMat
              : ice.has(k)
                ? this.iceMat
                : frost.has(k) && frostOn
                  ? this.frostMat
                  : t.baseMat;
        continue;
      }
      if (gone.has(k)) {
        // Lava: la casilla se hunde un poco y brilla; su columna se queda.
        if (!t.lava) {
          t.lava = true;
          t.mesh.material = this.lavaMat;
          t.mesh.position.y = -TILE_HEIGHT / 2 - 0.3;
          this.syncColumn(t);
        }
        continue;
      }
      t.lava = false;
      if (!t.falling) {
        t.falling = true;
        t.fallSpeed = 0;
        t.mesh.material = this.warnMat;
      }
      if (!t.mesh.visible) continue;
      // La columna entera se hunde con un ligero ladeo hacia afuera del ring.
      t.fallSpeed += 14 * dt;
      t.mesh.position.y -= t.fallSpeed * dt;
      t.mesh.rotation.x += dt * 0.25 * t.tiltZ;
      t.mesh.rotation.z -= dt * 0.25 * t.tiltX;
      if (t.mesh.position.y < WATER_Y - 6) t.mesh.visible = false;
      this.syncColumn(t);
    }
  }

  /** Pone la columna de piedra de la casilla justo debajo de ella (o la esconde si ya se hundió). */
  private syncColumn(t: TileView): void {
    if (!t.mesh.visible) {
      this.upper.setMatrixAt(t.index, ArenaView.HIDDEN);
      this.lower.setMatrixAt(t.index, ArenaView.HIDDEN);
    } else {
      t.mesh.updateMatrix();
      this.upper.setMatrixAt(t.index, this.tmp.multiplyMatrices(t.mesh.matrix, this.upperOffset));
      this.lower.setMatrixAt(t.index, this.tmp.multiplyMatrices(t.mesh.matrix, this.lowerOffset));
    }
    this.upper.instanceMatrix.needsUpdate = true;
    this.lower.instanceMatrix.needsUpdate = true;
  }

  private placeTile(t: TileView): void {
    const w = toWorld(this.base, t.x, t.y);
    t.mesh.position.set(w.x, -TILE_HEIGHT / 2, w.z);
    t.mesh.rotation.set(0, 0, 0);
    t.mesh.material = t.baseMat;
    t.mesh.visible = true;
    t.falling = false;
    t.lava = false;
    t.fallSpeed = 0;
    this.syncColumn(t);
  }
}
