import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { RobotId } from '../data/robots';
import { disposeObject3D } from './dispose';
import { buildRobotModel, type RobotModel } from './models';
import { Blades } from './models/blades';
import { PLAYER_COLORS } from './robotView';

// Robot grande que gira sobre el ring en la pantalla de elegir robot.

export class PreviewView {
  readonly root = new THREE.Group();
  private model: RobotModel | null = null;
  private blades: Blades | null = null;
  private bladesDown = false;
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

  /** `blades` = trae cuchillas laterales; `down` = se muestran abajo (para lucirlas en el garaje). */
  setRobot(id: RobotId, paint: PaintId = 'original', blades = false, down = false): void {
    this.bladesDown = down;
    const key = `${id}:${paint}:${blades}`;
    if (key === this.current) return;
    const sameRobot = this.current.startsWith(`${id}:`);
    if (this.model) {
      this.root.remove(this.model.root);
      disposeObject3D(this.model.root);
    }
    this.current = key;
    this.model = buildRobotModel(id, undefined, paint);
    this.model.root.scale.setScalar(2);
    this.model.root.position.y = 0.05;
    this.blades = blades ? new Blades() : null;
    if (this.blades) this.model.root.add(this.blades.root);
    this.root.add(this.model.root);
    if (!sameRobot) this.pulse = 1; // pequeño salto al cambiar de robot (no al cambiar de pintura)
  }

  update(dt: number, time: number): void {
    if (!this.model) return;
    this.spin += dt * 0.8;
    this.model.root.rotation.y = this.spin;
    this.model.spinWheels(time * 6);
    this.blades?.update(this.bladesDown, [], Math.min(1, dt * 10));
    this.pulse = Math.max(0, this.pulse - dt * 4);
    const s = 2 * (1 + 0.12 * Math.sin(this.pulse * Math.PI));
    this.model.root.scale.setScalar(s);
  }
}
