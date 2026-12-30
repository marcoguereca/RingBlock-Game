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

/** El ring de los minijuegos: piso de hule morado con orilla crema, sobre columnas de colores. */
const PLAY: typeof COLORS = { ...COLORS, tileA: 0x46325e, tileB: 0x523c6c, edge: 0xfff1c9, base: 0xff7a45, baseDark: 0x35b6e6 };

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
  /** Desapareció un rato (lava del volcán o losa hundida de la pirámide); luego vuelve. */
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
  /** La casilla que desaparece se hunde en un hueco (pirámide) en vez de volverse lava. */
  sink?: boolean;
  /** El hielo es lámina mojada (azotea con lluvia). */
  wet?: boolean;
}

const NO_HAZARDS: TileHazards = { hot: [], gone: [] };

export class ArenaView {
  readonly group = new THREE.Group();
  private readonly tiles: TileView[] = [];
  private blinkSpeed = 18;
  private readonly mats: Record<keyof typeof COLORS, THREE.MeshStandardMaterial>;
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
  /** Losa de la pirámide que va a hundirse: piedra clara agrietada que tiembla. */
  private readonly crackMat = new THREE.MeshStandardMaterial({ color: 0xc9a86a, emissive: 0x7a4a10, emissiveIntensity: 0.5, roughness: 0.9 });
  /** Losa hundida: casi negra, en el fondo del hueco. */
  private readonly pitMat = new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 1 });
  /** Lámina que se está mojando (aviso): azul oscuro que late. */
  private readonly dripMat = new THREE.MeshStandardMaterial({ color: 0x3f6a8c, emissive: 0x2a5f8a, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.3 });
  /** Lámina mojada: acanalada y brillante. */
  private readonly sheetMat = new THREE.MeshStandardMaterial({ map: corrugatedTexture(), emissive: 0x35607e, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0.45 });
  private readonly warnMat = new THREE.MeshStandardMaterial({
    color: COLORS.warn,
    emissive: COLORS.warn,
    emissiveIntensity: 0.6,
    roughness: 0.6,
  });

  /** «Pinta el piso»: de quién es cada casilla y el color de cada quien. null = ring normal. */
  private owner: readonly (readonly (0 | 1 | null)[])[] | null = null;
  private readonly ownerMats = [0, 1].map(() => new THREE.MeshStandardMaterial({ emissiveIntensity: 0.35, roughness: 0.6 }));

  constructor(private readonly base: Arena) {
    this.group.name = 'arena';
    const tileGeo = new THREE.BoxGeometry(0.98, TILE_HEIGHT, 0.98);
    // Columna bajo cada casilla: una franja de piedra clara y debajo piedra oscura hasta el agua.
    const upperH = 1.2;
    const lowerH = -WATER_Y - TILE_HEIGHT - upperH + 1.5; // se hunde un poco bajo el agua
    const upperGeo = new THREE.BoxGeometry(1, upperH, 1);
    const lowerGeo = new THREE.BoxGeometry(1, lowerH, 1);
    const mat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05 });
    const mats = (this.mats = { tileA: mat(COLORS.tileA), tileB: mat(COLORS.tileB), edge: mat(COLORS.edge), warn: this.warnMat, base: mat(COLORS.base), baseDark: mat(COLORS.baseDark) });

    let count = 0;
    for (let y = 0; y < base.height; y++) for (let x = 0; x < base.width; x++) if (isTile(base, x, y)) count++;
    this.upper = new THREE.InstancedMesh(upperGeo, mats.base, count);
    this.lower = new THREE.InstancedMesh(lowerGeo, mats.baseDark, count);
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
        const baseMat = edge ? mats.edge : (x + y) % 2 ? mats.tileA : mats.tileB;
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

  /** Los colores del patio de juegos (minijuegos) o los de siempre. */
  setPlayground(on: boolean): void {
    const colors = on ? PLAY : COLORS;
    for (const k of ['tileA', 'tileB', 'edge', 'base', 'baseDark'] as const) this.mats[k].color.setHex(colors[k]);
  }

  setOwners(owner: typeof this.owner, colors: readonly [number, number] = [0, 0]): void {
    this.owner = owner;
    this.ownerMats.forEach((m, i) => {
      m.color.setHex(colors[i]);
      m.emissive.setHex(colors[i]);
    });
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
        // La losa que va a hundirse tiembla; al pasar el aviso se endereza.
        const shake = hazards.sink && hot.has(k) ? Math.sin(time * 38 + k) * 0.035 : 0;
        if (shake !== t.mesh.rotation.z) {
          t.mesh.rotation.z = shake;
          this.syncColumn(t);
        }
        t.mesh.material =
          warned.has(k) && blinkOn
            ? this.warnMat
            : hot.has(k) && (hotOn || hazards.sink)
              ? hazards.sink
                ? this.crackMat
                : this.hotMat
              : ice.has(k)
                ? hazards.wet
                  ? this.sheetMat
                  : this.iceMat
                : frost.has(k) && frostOn
                  ? hazards.wet
                    ? this.dripMat
                    : this.frostMat
                  : this.materialOf(t);
        continue;
      }
      if (gone.has(k)) {
        // Lava: la casilla se hunde un poco y brilla; su columna se queda. Losa: se hunde en el hueco.
        if (!t.lava) {
          t.lava = true;
          t.mesh.material = hazards.sink ? this.pitMat : this.lavaMat;
          t.mesh.rotation.z = 0;
          t.mesh.position.y = -TILE_HEIGHT / 2 - (hazards.sink ? 1.5 : 0.3);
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

  private materialOf(t: TileView): THREE.Material {
    const o = this.owner?.[t.y]?.[t.x] ?? null;
    return o === null ? t.baseMat : this.ownerMats[o];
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

/** Lámina acanalada: franjas claras y oscuras. */
function corrugatedTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < 64; x += 16) {
    ctx.fillStyle = '#c3d6e6';
    ctx.fillRect(x, 0, 8, 64);
    ctx.fillStyle = '#6c8aa4';
    ctx.fillRect(x + 8, 0, 8, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
