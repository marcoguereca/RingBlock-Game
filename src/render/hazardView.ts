import * as THREE from 'three';
import type { HazardState } from '../rules/hazards';
import type { Arena, Cell } from '../rules/types';
import { toWorld } from './arenaView';

// Dibujo del peligro "cosas que caen": sombra con borde amarillo en las casillas avisadas y un tallo
// de bambú parado en la punta de la fila que se tambalea, se vence como árbol cortado sobre ellas y
// queda tirado un momento. Las casillas de lava las dibuja ArenaView.
// Solo lee el estado de las reglas.

const MAX_CELLS = 4;
/** Pasos que el tallo se queda tirado después del golpe antes de hundirse. */
const LIE_TICKS = 36;
const SINK_TICKS = 24;

export class HazardView {
  readonly group = new THREE.Group();
  private readonly shadows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  /** Gira hacia la fila (vista desde arriba). */
  private readonly pivot = new THREE.Group();
  /** Bisagra en la base: de parado (90°) a acostado (0°). */
  private readonly hinge = new THREE.Group();
  private readonly stalk = new THREE.Group();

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
    this.stalk.position.x = 1.5; // el tallo va de la bisagra (0) a la punta (3)
    this.hinge.add(this.stalk);
    this.pivot.add(this.hinge);
    this.group.add(this.pivot);
    this.pivot.visible = false;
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

  /**
   * `clock` = pasos del asalto (con `alpha`, la fracción del siguiente paso, para que se vea suave).
   * Sin peligro de cosas que caen, no dibuja nada.
   */
  update(h: HazardState, arena: Arena, clock: number, alpha: number): void {
    const def = h.def;
    if (!def || def.kind !== 'falling') {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const now = clock + alpha;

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
    if (last && since < LIE_TICKS + SINK_TICKS) {
      const sink = Math.max(0, since - LIE_TICKS) / SINK_TICKS;
      const bounce = since < 8 ? Math.sin((since / 8) * Math.PI) * 0.06 : 0;
      this.place(last.cells, arena, 0.16 - sink * 1.2, bounce);
      return;
    }
    this.pivot.visible = false;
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
