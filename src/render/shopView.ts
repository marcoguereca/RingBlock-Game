import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import { stockBuild, type Build, type Slot } from '../data/parts';
import type { SkinId } from '../data/skins';
import { BoxBatch } from './boxBatch';
import { disposeObject3D } from './dispose';
import { buildLook, type BuiltRobot } from './models';
import { banner } from './models/nuevos/skins';

// La tienda del torneo por dentro: el fondo del reto semanal. Tu robot está en una vitrina; las piezas
// de la skin que faltan se ven como una silueta transparente y, al ganar una, cae en su lugar.

const C = {
  wall: 0x2b4a8c, stripe: 0x3359a4, floor: 0xa9793f, floorDark: 0x9a6d38, wood: 0x9a6432, red: 0xd8432f,
  top: 0x2a3566, yellow: 0xffd23f, cream: 0xf6efe0,
};
const COLORS = [0xe8483f, 0x2f8cff, 0xffd23f, 0x3fbf77, 0xf3ecdc, 0xa56be0, 0xf07a1a];
const GROUP: Record<Exclude<Slot, 'laterales'>, string> = { carcasa: 'cuerpo', motores: 'motores', llantas: 'ruedas', cuchilla: 'cuchilla-central' };
/** Alto de la vitrina donde se para el robot. */
const PEDESTAL = 0.44;
const DROP_SECONDS = 0.7;
/** Las laterales se enseñan a medio abrir: se ven bien sin salirse de la vitrina. */
const WINGS = 0.65;

export interface ShopLook {
  build: Build;
  paint: PaintId;
  skin: SkinId;
  /** Piezas de esta semana que faltan: se dibujan como silueta. */
  ghosts: Slot[];
  /** Color de la bandera que falta, o null si ya está o no toca esta semana. */
  ghostFlag: number | null;
}

export class ShopView {
  readonly group = new THREE.Group();
  private readonly holder = new THREE.Group();
  private model: BuiltRobot | null = null;
  private ghosts: THREE.Group | null = null;
  private drop: { part: THREE.Object3D; y: number; left: number } | null = null;
  private readonly confetti: THREE.Mesh[] = [];
  private readonly speed: THREE.Vector3[] = [];
  private confettiLeft = 0;
  private time = 0;
  private readonly fill = new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.14, depthWrite: false });
  private readonly line = new THREE.LineBasicMaterial({ color: 0xd4f5ff, transparent: true, opacity: 0.7 });

  constructor() {
    this.group.name = 'tienda';
    this.group.visible = false;
    const b = new BoxBatch();
    for (let x = -9; x <= 12; x++) for (let z = -3; z <= 6; z++) b.add(1, 0.2, 1, x, -0.11, z, (x + z) % 2 ? C.floor : C.floorDark);
    b.add(30, 8, 0.3, 1, 3.9, -3.4, C.wall);
    for (let i = 0; i < 40; i++) b.add(0.4, 8, 0.05, -11 + i * 0.62, 3.9, -3.2, C.stripe);
    // Repisas con cajas de regalo y banderines.
    for (const y of [1.0, 1.95]) {
      b.add(4.4, 0.12, 0.5, -0.4, y, -3.0, C.wood);
      for (let i = 0; i < 6; i++) {
        const color = COLORS[(i + Math.round(y * 3)) % COLORS.length];
        const x = -2.2 + i * 0.72;
        b.add(0.42, 0.44, 0.34, x, y + 0.28, -3.0, color).add(0.09, 0.46, 0.36, x, y + 0.28, -3.0, C.cream);
      }
    }
    for (let i = 0; i < 24; i++) b.add(0.28, 0.28, 0.05, -5.6 + i * 0.5, 3.55 - (i % 2) * 0.13, -3.0, COLORS[i % COLORS.length], 0, Math.PI / 4);
    b.add(2.0, 0.3, 2.0, 0, 0.15, 0, C.red).add(1.75, 0.14, 1.75, 0, 0.37, 0, C.top);
    for (let i = 0; i < 8; i++) b.add(0.1, 0.1, 0.04, -0.84 + i * 0.24, 0.15, 1.02, i % 2 ? C.yellow : C.cream);
    this.group.add(b.build());

    this.holder.position.y = PEDESTAL;
    this.holder.scale.setScalar(1.8);
    this.group.add(this.holder);
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: COLORS[i % COLORS.length] }));
      m.visible = false;
      this.confetti.push(m);
      this.speed.push(new THREE.Vector3());
      this.group.add(m);
    }
    const light = new THREE.PointLight(0xfff0c0, 10, 7, 1.5);
    light.position.set(0, 2.6, 1.2);
    this.group.add(light);
  }

  show(look: ShopLook): void {
    this.clear();
    this.model = buildLook(look.build, look.paint);
    if (look.build.laterales) this.model.addSideBlades().update(true, [], WINGS);
    this.holder.add(this.model.root);
    // Con las laterales abiertas el robot es mucho más ancho: se achica para que quepa.
    this.holder.scale.setScalar(look.build.laterales || look.ghosts.includes('laterales') ? 1.45 : 1.8);
    this.ghosts = new THREE.Group();
    for (const slot of look.ghosts) this.ghosts.add(this.ghost(this.skinPart(look.skin, slot)));
    if (look.ghostFlag !== null) this.ghosts.add(this.ghost(banner(look.ghostFlag)));
    this.holder.add(this.ghosts);
  }

  /** La pieza recién ganada cae desde arriba, con confeti. */
  celebrate(piece: Slot | null): void {
    const part = piece && this.model ? (piece === 'laterales' ? this.skinPartOnRobot() : this.model.root.getObjectByName(GROUP[piece])) : null;
    if (part) this.drop = { part, y: part.position.y, left: DROP_SECONDS };
    this.confettiLeft = 1.8;
    this.confetti.forEach((m, i) => {
      m.visible = true;
      m.position.set(0, PEDESTAL + 0.9, 0);
      this.speed[i].set(((i * 37) % 17) / 6 - 1.35, 1.4 + ((i * 53) % 13) / 6, ((i * 29) % 11) / 6 - 0.6);
    });
  }

  update(dt: number, calm: boolean): void {
    this.time += dt;
    this.holder.rotation.y = calm ? 0.6 : 0.6 + Math.sin(this.time * 0.6) * 0.45;
    this.fill.opacity = calm ? 0.14 : 0.14 + Math.sin(this.time * 3) * 0.07;
    if (this.drop) {
      this.drop.left = Math.max(0, this.drop.left - dt);
      const t = this.drop.left / DROP_SECONDS;
      this.drop.part.position.y = this.drop.y + (calm ? 0 : t * t * 0.9);
      if (!this.drop.left) this.drop = null;
    }
    if (this.confettiLeft > 0) {
      this.confettiLeft -= dt;
      this.confetti.forEach((m, i) => {
        this.speed[i].y -= 4.5 * dt;
        m.position.addScaledVector(this.speed[i], dt);
        m.rotation.x += dt * 6;
        m.visible = this.confettiLeft > 0 && m.position.y > 0 && !calm;
      });
    }
  }

  /**
   * El robot queda a la izquierda (los retos van a la derecha) y entre la tarjeta de arriba y los
   * botones de abajo; con la pantalla parada, al centro y arriba. Deja el zoom sin valor para que la
   * pelea lo recalcule.
   */
  applyCamera(camera: THREE.PerspectiveCamera): void {
    const tall = camera.aspect < 1;
    const height = tall ? 3.3 / Math.max(0.45, camera.aspect) : 3.7;
    const dist = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const x = tall ? 0 : height * camera.aspect * 0.25;
    const y = PEDESTAL + 0.45 + height * (tall ? -0.16 : 0.03);
    const pitch = THREE.MathUtils.degToRad(14);
    camera.position.set(x, y + dist * Math.sin(pitch), dist * Math.cos(pitch));
    camera.lookAt(x, y, 0);
    camera.userData.zoom = undefined;
  }

  private skinPartOnRobot(): THREE.Object3D | null {
    // Las laterales se agregan al final del robot (addSideBlades).
    const children = this.model!.root.children;
    return children[children.length - 1] ?? null;
  }

  private skinPart(skin: SkinId, slot: Slot): THREE.Object3D {
    const whole = buildLook(stockBuild(skin, true));
    let part: THREE.Object3D;
    if (slot === 'laterales') {
      const side = whole.addSideBlades();
      side.update(true, [], WINGS);
      part = side.root;
    } else part = whole.root.getObjectByName(GROUP[slot])!;
    part.removeFromParent();
    disposeObject3D(whole.root);
    return part;
  }

  /** La silueta de una pieza: caras casi transparentes y sus orillas marcadas. */
  private ghost(part: THREE.Object3D): THREE.Object3D {
    const meshes: THREE.Mesh[] = [];
    part.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    for (const mesh of meshes) {
      const old = mesh.material as THREE.Material;
      mesh.material = this.fill;
      old.dispose();
      mesh.castShadow = false;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), this.line));
    }
    part.scale.multiplyScalar(1.04);
    return part;
  }

  private clear(): void {
    this.drop = null;
    for (const object of [this.model?.root, this.ghosts]) {
      if (!object) continue;
      this.holder.remove(object);
      object.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const m = mesh.material as THREE.Material | undefined;
        if (m && m !== this.fill && m !== this.line) m.dispose();
      });
    }
    this.model = null;
    this.ghosts = null;
  }
}
