import * as THREE from 'three';
import type { HazardState } from '../rules/hazards';
import { DIR_VECTORS, type Arena, type Cell } from '../rules/types';
import { toWorld } from './arenaView';
import { BoxBatch } from './boxBatch';

// Dibujo de los peligros que no son casillas:
// - "Cosas que caen": sombra con borde amarillo en las casillas avisadas y, parado en la punta de la
//   fila, un tallo de bambú (o una torre de cajas de fruta) que se tambalea y se vence sobre ellas.
//   Lo que cae se queda como bloques que estorban (tallos cruzados o cajas apiladas) y parpadea antes
//   de desaparecer.
// - "Empujón" (viento): flechas que corren por el ring hacia donde va a soplar y la orilla de ese lado
//   marcada con el borde amarillo (de ahí te saca la ráfaga). En el desierto las flechas son de arena y
//   un remolino se forma del lado contrario y cruza el ring con la ráfaga.
// La lava y el hielo los dibuja ArenaView (son casillas).
// Solo lee el estado de las reglas.

const MAX_CELLS = 16;
const MAX_ARROWS = 100;
/** Sin bloques que dejar, lo que cayó se queda tirado un momento y se hunde. */
const LIE_TICKS = 36;
const SINK_TICKS = 24;
/** Pasos que tarda el remolino en cruzar el ring después de la ráfaga. */
const SWEEP_TICKS = 24;
const MAX_BLOCKS = 12;
/** Pasos antes de desaparecer en que las cajas apiladas parpadean. */
const BLINK_TICKS = 36;

export class HazardView {
  readonly group = new THREE.Group();
  private readonly shadows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  /** Gira hacia la fila (vista desde arriba). */
  private readonly pivot = new THREE.Group();
  /** Bisagra en la base: de parado (90°) a acostado (0°). */
  private readonly hinge = new THREE.Group();
  private readonly stalk = new THREE.Group();
  private readonly crates = new THREE.Group();
  /** Remolino de arena del desierto. */
  private readonly whirl = new THREE.Group();
  private readonly arrowMat: THREE.MeshBasicMaterial;
  /** Flechas del viento, una por casilla (un solo dibujo). */
  private readonly arrows: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  /** Lo que estorba después del golpe, un montón por casilla: cajas o tallos según el lugar. */
  private readonly blocks: Record<'cajas' | 'bambu', THREE.Object3D[]> = { cajas: [], bambu: [] };

  constructor() {
    this.group.name = 'peligro';
    const geo = new THREE.PlaneGeometry(0.96, 0.96);
    geo.rotateX(-Math.PI / 2);
    const map = shadowTexture();
    for (let i = 0; i < MAX_CELLS; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false }));
      m.renderOrder = 2;
      m.visible = false;
      this.shadows.push(m);
      this.group.add(m);
    }
    this.buildStalk(3);
    this.buildCrates(3);
    this.stalk.position.x = this.crates.position.x = 1.5; // van de la bisagra (0) a la punta (3)
    this.hinge.add(this.stalk, this.crates);
    this.buildWhirl();
    this.group.add(this.whirl);
    this.buildBlocks();
    this.buildCanePiles();
    this.pivot.add(this.hinge);
    this.group.add(this.pivot);
    this.pivot.visible = false;

    const arrowGeo = new THREE.PlaneGeometry(0.8, 0.8);
    arrowGeo.rotateX(-Math.PI / 2);
    this.arrowMat = new THREE.MeshBasicMaterial({ map: arrowTexture(), transparent: true, opacity: 0.9, depthWrite: false });
    this.arrows = new THREE.InstancedMesh(arrowGeo, this.arrowMat, MAX_ARROWS);
    this.arrows.renderOrder = 3;
    this.arrows.frustumCulled = false;
    this.arrows.count = 0;
    this.group.add(this.arrows);
  }

  /** Tallo acostado a lo largo del eje x, centrado. */
  private buildStalk(length: number): void {
    // Bambú seco (dorado): se distingue del bosque verde de atrás.
    const green = new THREE.MeshStandardMaterial({ color: 0xe0c45a, roughness: 0.55 });
    const pale = new THREE.MeshStandardMaterial({ color: 0xcdaa45, roughness: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x7a5a22, roughness: 0.7 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x9fbf4f, roughness: 0.8 });
    const segs = length * 2;
    for (let i = 0; i < segs; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.36), i % 2 ? green : pale);
      s.position.x = -length / 2 + 0.25 + i * 0.5;
      s.castShadow = true;
      this.stalk.add(s);
      if (i % 2) {
        const n = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.42), dark);
        n.position.x = s.position.x + 0.25;
        this.stalk.add(n);
      }
    }
    for (const [x, z, ry] of [
      [length / 2 - 0.2, 0.3, 0.6],
      [length / 2 - 0.4, -0.35, -0.5],
    ]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.3), leaf);
      l.position.set(x, 0.12, z);
      l.rotation.y = ry;
      this.stalk.add(l);
    }
  }

  /** Torre de cajas de fruta, acostada a lo largo del eje x y centrada (una caja por casilla). */
  private buildCrates(length: number): void {
    const b = new BoxBatch();
    const fruit = [0xf06a1a, 0xd3262e, 0xffd23f];
    for (let i = 0; i < length; i++) {
      const x = -length / 2 + 0.5 + i;
      b.add(0.86, 0.34, 0.72, x, 0, 0, i % 2 ? 0xc19159 : 0xb0804a);
      for (const z of [-0.37, 0.37]) b.add(0.88, 0.07, 0.04, x, 0, z, 0x7a5230);
      for (const dx of [-0.44, 0.44]) b.add(0.05, 0.4, 0.76, x + dx, 0, 0, 0x7a5230);
      for (let k = 0; k < 6; k++) b.add(0.22, 0.18, 0.22, x - 0.24 + (k % 3) * 0.24, 0.24, k < 3 ? -0.16 : 0.16, fruit[i % fruit.length]);
    }
    this.crates.add(b.build());
  }

  /** Un montón por casilla: dos cajas encimadas (la de arriba chueca) y fruta. */
  private buildBlocks(): void {
    const fruit = [0xf06a1a, 0xd3262e, 0xffd23f];
    for (let i = 0; i < MAX_BLOCKS; i++) {
      const b = new BoxBatch();
      for (const [y, turn] of [
        [0.22, 0],
        [0.6, i % 2 ? 0.22 : -0.18],
      ]) {
        const at = b.at(0, y, 0, turn);
        const size = y > 0.3 ? 0.72 : 0.9;
        at(size, 0.36, size, 0, 0, 0, y > 0.3 ? 0xc19159 : 0xb0804a);
        for (const side of [-1, 1]) {
          at(size + 0.04, 0.07, 0.04, 0, 0, side * (size / 2), 0x7a5230);
          at(0.04, 0.07, size + 0.04, side * (size / 2), 0, 0, 0x7a5230);
        }
      }
      for (let k = 0; k < 5; k++) b.add(0.2, 0.17, 0.2, -0.22 + (k % 3) * 0.22, 0.85, k < 3 ? -0.12 : 0.12, fruit[i % fruit.length]);
      const pile = b.build();
      pile.visible = false;
      this.blocks.cajas.push(pile);
      this.group.add(pile);
    }
  }

  /** Bambú que quedó tirado: tallos cruzados en capas, con hojas. Se ve como un estorbo sólido. */
  private buildCanePiles(): void {
    for (let i = 0; i < MAX_BLOCKS; i++) {
      const b = new BoxBatch();
      const at = b.at(0, 0, 0, i % 2 ? 0.2 : -0.14);
      for (let layer = 0; layer < 3; layer++) {
        const alongX = layer % 2 === 0;
        for (const off of [-0.24, 0.24]) {
          const y = 0.15 + layer * 0.27;
          const color = layer === 1 ? 0xcdaa45 : 0xe0c45a;
          at(alongX ? 0.94 : 0.26, 0.26, alongX ? 0.26 : 0.94, alongX ? 0 : off, y, alongX ? off : 0, color);
          // Nudos del bambú.
          for (const k of [-0.22, 0.22]) at(alongX ? 0.06 : 0.3, 0.3, alongX ? 0.3 : 0.06, alongX ? k : off, y, alongX ? off : k, 0x7a5a22);
        }
      }
      at(0.5, 0.07, 0.2, 0.18, 0.86, 0.14, 0x9fbf4f);
      at(0.2, 0.07, 0.44, -0.2, 0.87, -0.08, 0x87a83f);
      const pile = b.build();
      pile.visible = false;
      this.blocks.bambu.push(pile);
      this.group.add(pile);
    }
  }

  private updateBlocks(h: HazardState, arena: Arena, now: number): void {
    const life = h.def?.kind === 'falling' ? (h.def.blockTicks ?? 0) : 0;
    const look = h.def?.kind === 'falling' && h.def.look === 'cajas' ? 'cajas' : 'bambu';
    for (const pile of this.blocks[look === 'cajas' ? 'bambu' : 'cajas']) pile.visible = false;
    this.blocks[look].forEach((pile, i) => {
      const c = h.blocks[i];
      const left = c ? c.until - now : 0;
      pile.visible = !!c && (left > BLINK_TICKS || Math.floor(now / 4) % 2 === 0);
      if (!c) return;
      const w = toWorld(arena, c.x, c.y);
      pile.position.set(w.x, 0, w.z);
      // Caen de golpe: un rebote al aparecer.
      const pop = Math.max(0, 1 - (life - left) / 8);
      pile.scale.set(1 + 0.2 * pop, 1 - 0.25 * pop, 1 + 0.2 * pop);
    });
  }

  /** Remolino: anillos de bloques de arena, cada vez más anchos hacia arriba. */
  private buildWhirl(): void {
    for (let k = 0; k < 6; k++) {
      const b = new BoxBatch();
      const radius = 0.14 + k * 0.13;
      const n = 5 + k * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const s = 0.14 + ((i * 7 + k) % 3) * 0.04;
        b.add(s * 1.5, s * 0.7, s, Math.cos(a) * radius, 0, Math.sin(a) * radius, i % 3 ? 0xd9a866 : 0xa8743f, -a + Math.PI / 2);
      }
      const ring = b.build(false, new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
      ring.position.y = 0.2 + k * 0.28;
      this.whirl.add(ring);
    }
    this.whirl.visible = false;
  }

  /**
   * `clock` = pasos del asalto (con `alpha`, la fracción del siguiente paso, para que se vea suave).
   * Sin peligro de cosas que caen, no dibuja nada.
   */
  update(h: HazardState, arena: Arena, clock: number, alpha: number): void {
    const def = h.def;
    if (!def || (def.kind !== 'falling' && def.kind !== 'wind')) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const now = clock + alpha;
    this.updateBlocks(h, arena, now);
    if (def.kind === 'wind') {
      this.pivot.visible = false;
      const sand = def.look === 'remolino';
      this.arrowMat.color.set(sand ? 0xffd08a : 0xffffff);
      this.updateWind(h, arena, now, def.warnTicks);
      this.updateWhirl(h, arena, now, def.warnTicks, sand);
      return;
    }
    this.arrows.count = 0;
    this.whirl.visible = false;
    this.crates.visible = def.look === 'cajas';
    this.stalk.visible = !this.crates.visible;

    // Sombra: se oscurece y se agranda mientras el tallo baja.
    const warn = h.warning;
    const p = warn.length ? THREE.MathUtils.clamp(1 - (h.strikeAt - now) / def.warnTicks, 0, 1) : 0;
    this.shadows.forEach((m, i) => {
      const c = warn[i];
      m.visible = !!c;
      if (!c) return;
      const w = toWorld(arena, c.x, c.y);
      m.position.set(w.x, 0.012, w.z);
      m.material.opacity = 0.45 + 0.55 * p;
      m.scale.setScalar(0.6 + 0.4 * p);
    });

    if (warn.length) {
      // Parado en la punta de la fila: se tambalea y luego se vence, cada vez más rápido.
      const q = THREE.MathUtils.clamp((p - 0.45) / 0.55, 0, 1);
      const wobble = q === 0 ? Math.sin(now * 0.9) * 0.06 * p : 0;
      this.place(warn, arena, 0.16, (Math.PI / 2) * (1 - q * q) + wobble);
      return;
    }
    const last = h.lastStrike;
    const since = last ? now - last.at : Infinity;
    // Los bloques que estorban ya son lo que quedó: la torre o el tallo tirado no se dibuja.
    if (last && !def.blockTicks && since < LIE_TICKS + SINK_TICKS) {
      const sink = Math.max(0, since - LIE_TICKS) / SINK_TICKS;
      const bounce = since < 8 ? Math.sin((since / 8) * Math.PI) * 0.06 : 0;
      this.place(last.cells, arena, 0.16 - sink * 1.2, bounce);
      return;
    }
    this.pivot.visible = false;
  }

  /** Viento: flechas que corren hacia donde va a soplar y la orilla de ese lado marcada. */
  private updateWind(h: HazardState, arena: Arena, now: number, warnTicks: number): void {
    const warn = h.warning;
    const dir = h.windDir;
    const p = warn.length ? THREE.MathUtils.clamp(1 - (h.strikeAt - now) / warnTicks, 0, 1) : 0;
    this.shadows.forEach((m, i) => {
      const c = warn[i];
      m.visible = !!c;
      if (!c) return;
      const w = toWorld(arena, c.x, c.y);
      m.position.set(w.x, 0.012, w.z);
      m.material.opacity = 0.35 + 0.45 * p;
      m.scale.setScalar(0.9);
    });
    if (!warn.length || !dir) {
      this.arrows.count = 0;
      return;
    }
    const v = DIR_VECTORS[dir];
    const angle = Math.atan2(-v.dy, v.dx); // la flecha de la textura apunta a +x
    // Cada flecha avanza un poco dentro de su casilla, en ola, cada vez más rápido.
    let n = 0;
    for (let y = 0; y < arena.height && n < MAX_ARROWS; y++)
      for (let x = 0; x < arena.width && n < MAX_ARROWS; x++) {
        if (!arena.tiles[y][x] || warn.some((c) => c.x === x && c.y === y)) continue;
        const w = toWorld(arena, x, y);
        const phase = ((now * (0.06 + p * 0.08) - (x * v.dx + y * v.dy) * 0.25) % 1 + 1) % 1;
        const shift = (phase - 0.5) * 0.5;
        this.dummy.position.set(w.x + v.dx * shift, 0.02, w.z + v.dy * shift);
        this.dummy.rotation.set(0, angle, 0);
        this.dummy.scale.setScalar(0.5 + 0.3 * Math.sin(phase * Math.PI));
        this.dummy.updateMatrix();
        this.arrows.setMatrixAt(n++, this.dummy.matrix);
      }
    this.arrows.count = n;
    this.arrows.instanceMatrix.needsUpdate = true;
  }

  /** El remolino crece del lado de donde va a soplar y, con la ráfaga, cruza todo el ring. */
  private updateWhirl(h: HazardState, arena: Arena, now: number, warnTicks: number, on: boolean): void {
    const dir = h.windDir;
    const since = h.lastStrike ? now - h.lastStrike.at : Infinity;
    const warning = h.warning.length > 0;
    this.whirl.visible = on && !!dir && (warning || since < SWEEP_TICKS);
    if (!this.whirl.visible || !dir) return;
    const v = DIR_VECTORS[dir];
    const half = (Math.max(arena.width, arena.height) + 1) / 2;
    const p = warning ? THREE.MathUtils.clamp(1 - (h.strikeAt - now) / warnTicks, 0, 1) : 1;
    // Se forma sobre la primera fila del lado de donde sopla (para que se vea) y luego cruza el ring.
    const from = 1 - half;
    const travel = warning ? from : from + (since / SWEEP_TICKS) * half * 2.4;
    this.whirl.position.set(v.dx * travel, 0, v.dy * travel);
    this.whirl.scale.setScalar(warning ? 0.35 + 0.8 * p : 1.15);
    this.whirl.children.forEach((ring, k) => {
      ring.rotation.y = now * (0.35 - k * 0.025);
      ring.position.x = Math.sin(now * 0.2 + k * 0.9) * 0.08 * k;
    });
  }

  /** Pone el tallo con la base en la punta de la fila más cercana a la orilla, mirando hacia la otra punta. */
  private place(cells: readonly Cell[], arena: Arena, y: number, angle: number): void {
    const a = toWorld(arena, cells[0].x, cells[0].y);
    const b = toWorld(arena, cells[cells.length - 1].x, cells[cells.length - 1].y);
    const [base, tip] = Math.hypot(a.x, a.z) >= Math.hypot(b.x, b.z) ? [a, b] : [b, a];
    const len = Math.hypot(tip.x - base.x, tip.z - base.z) || 1;
    const dx = (tip.x - base.x) / len;
    const dz = (tip.z - base.z) / len;
    this.pivot.visible = true;
    this.pivot.position.set(base.x - dx * 0.5, y, base.z - dz * 0.5);
    this.pivot.rotation.set(0, Math.atan2(-dz, dx), 0);
    this.hinge.rotation.set(0, 0, angle);
  }
}

/** Sombra con borde amarillo de aviso: se distingue sobre las casillas oscuras y sobre la orilla blanca. */
function shadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(6, 14, 6, 0.8)';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 56, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Flecha blanca con borde oscuro, apuntando a +x. */
function arrowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.beginPath();
  ctx.moveTo(8, 24);
  ctx.lineTo(34, 24);
  ctx.lineTo(34, 10);
  ctx.lineTo(58, 32);
  ctx.lineTo(34, 54);
  ctx.lineTo(34, 40);
  ctx.lineTo(8, 40);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = 'rgba(20, 24, 40, 0.8)';
  ctx.lineWidth = 4;
  ctx.fill();
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
