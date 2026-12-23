import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { Build, Slot } from '../data/parts';
import { disposeObject3D } from './dispose';
import { buildLook, type BuiltRobot } from './models';
import { PLAYER_COLORS } from './robotView';

// Robot grande que gira sobre el ring en la pantalla de elegir robot.

export class PreviewView {
  readonly root = new THREE.Group();
  private model: BuiltRobot | null = null;
  private current = '';
  private spin = 0;
  private pulse = 0;

  constructor(player: number, x: number, z: number) {
    this.root.position.set(x, 0, z);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: PLAYER_COLORS[player], roughness: 0.6 }),
    );
    disc.position.y = 0.025;
    disc.receiveShadow = true;
    this.root.add(disc);
    this.spin = player === 0 ? 0.6 : -0.6;
    this.root.visible = false;
  }

  /** Las cuchillas laterales, si las trae, se muestran guardadas, como torres. */
  setRobot(build: Build, paint: PaintId = 'original', only?: Slot[]): void {
    const key = `${build.carcasa}:${JSON.stringify(build)}:${paint}:${only?.join() ?? ''}`;
    if (key === this.current) return;
    const sameRobot = this.current.startsWith(`${build.carcasa}:`);
    if (this.model) {
      this.root.remove(this.model.root);
      disposeObject3D(this.model.root);
    }
    this.current = key;
    this.model = buildLook(build, paint);
    this.model.root.scale.setScalar(2);
    this.model.root.position.y = 0.05;
    // De un rival incompleto solo se ven las piezas ganadas.
    const has = (slot: Slot) => !only || only.includes(slot);
    for (const [slot, name] of [['carcasa', 'cuerpo'], ['motores', 'motores'], ['llantas', 'ruedas'], ['cuchilla', 'cuchilla-central']] as const) {
      const part = this.model.root.getObjectByName(name);
      if (part) part.visible = has(slot);
    }
    if (build.laterales && has('laterales')) this.model.addSideBlades();
    this.root.add(this.model.root);
    if (!sameRobot) this.pulse = 1; // pequeño salto al cambiar de robot (no al cambiar de pintura)
  }

  update(dt: number, time: number): void {
    if (!this.model) return;
    this.spin += dt * 0.8;
    this.model.root.rotation.y = this.spin;
    this.model.spinWheels(time * 6);
    this.pulse = Math.max(0, this.pulse - dt * 4);
    const s = 2 * (1 + 0.12 * Math.sin(this.pulse * Math.PI));
    this.model.root.scale.setScalar(s);
  }
}
