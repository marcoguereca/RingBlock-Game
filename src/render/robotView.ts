import type { PaintId } from '../data/paints';
import * as THREE from 'three';
import { isTile } from '../rules/arena';
import { bladeCells, bladesDown } from '../rules/match';
import type { Dir, MatchState, RobotState } from '../rules/types';
import { toWorld, WATER_Y } from './arenaView';
import { stockBuild, type Build } from '../data/parts';
import { buildLook, type BuiltRobot, type SideBlades } from './models';

// Dibuja un robot a partir del estado de las reglas. Solo lee; nunca decide nada.

const FACING_ANGLE: Record<Dir, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const DIR_OFFSET: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Color de cada jugador (aro y etiqueta): J1 azul, J2 amarillo (provisional). */
export const PLAYER_COLORS = [0x2f8cff, 0xffd23f, 0x3fcf6b, 0xd94ad0];

export function playerCss(id: number): string {
  return `#${PLAYER_COLORS[id % PLAYER_COLORS.length].toString(16).padStart(6, '0')}`;
}

export class RobotView {
  readonly root = new THREE.Group();
  private readonly tilt = new THREE.Group();
  private readonly model: BuiltRobot;
  private readonly ring: THREE.Mesh;
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly label: THREE.Sprite;
  /** Solo si el robot trae cuchillas laterales. */
  private blades: SideBlades | null = null;
  private angle = 0;
  private wheelSpin = 0;
  private lastX = 0;
  private lastZ = 0;

  constructor(readonly id: number, build: Build = stockBuild('speedy'), tag = `J${id + 1}`, paint: PaintId = 'original', color = PLAYER_COLORS[id % PLAYER_COLORS.length]) {
    this.model = buildLook(build, paint);
    this.tilt.add(this.model.root);
    this.root.add(this.tilt);

    // Aro de luz del jugador, pegado a la casilla.
    this.ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.7, 4, 1), this.ringMat);
    this.ring.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    this.ring.position.y = 0.012;
    this.root.add(this.ring);

    this.label = makeLabel(tag, color);
    this.label.position.y = 1.15;
    this.root.add(this.label);
    this.root.name = `robot-${id}`;
  }

  update(state: MatchState, r: RobotState, alpha: number, time: number): void {
    const m = r.motion;
    const p = Math.min(1, (m.elapsed + alpha) / m.total);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    let gx = r.x;
    let gy = r.y;
    let h = 0;
    let pitch = 0; // + = se inclina hacia el frente
    let roll = 0;
    let squash = 1;

    switch (m.kind) {
      case 'roll': {
        // Rueda: arranca suave y frena suave, sin brincar.
        const e = p * 0.4 + (p * p * (3 - 2 * p)) * 0.6;
        gx = lerp(m.fromX, m.toX, e);
        gy = lerp(m.fromY, m.toY, e);
        pitch = p < 0.5 ? -0.08 * Math.sin(Math.PI * p * 2) : 0.06 * Math.sin(Math.PI * (p - 0.5) * 2);
        break;
      }
      case 'bump': {
        const k = Math.sin(Math.PI * p) * 0.3;
        gx = lerp(m.fromX, m.toX, k);
        gy = lerp(m.fromY, m.toY, k);
        pitch = k * 0.5;
        break;
      }
      case 'push': {
        const e = 1 - (1 - p) * (1 - p);
        gx = lerp(m.fromX, m.toX, e);
        gy = lerp(m.fromY, m.toY, e);
        pitch = -0.3 * (1 - p);
        break;
      }
      case 'dash':
        gx = lerp(m.fromX, m.toX, p);
        gy = lerp(m.fromY, m.toY, p);
        pitch = 0.18;
        break;
      case 'launch': {
        // Sale volando en arco, dando una vuelta.
        gx = lerp(m.fromX, m.toX, p);
        gy = lerp(m.fromY, m.toY, p);
        h = Math.sin(Math.PI * p) * 2.6;
        pitch = p < 1 ? p * Math.PI * 2 : 0;
        break;
      }
      case 'fall': {
        const slide = Math.min(1, p / 0.25);
        gx = lerp(m.fromX, m.toX, slide);
        gy = lerp(m.fromY, m.toY, slide);
        const t = Math.max(0, p - 0.15) / 0.85;
        h = Math.max(WATER_Y - 1, 0.1 - t * t * 4.5);
        pitch = t * 2.4;
        break;
      }
      default:
        break;
    }

    if (r.mode === 'out') h = WATER_Y - 2;
    if (r.mode === 'teetering') {
      const [ox, oy] = DIR_OFFSET[r.teeterDir];
      gx += ox * 0.24;
      gy += oy * 0.24;
      roll = Math.sin(time * 24) * 0.22;
      pitch = 0.3;
    }

    let glow = 0;
    if (r.mode === 'charging') {
      const max = Math.round(r.stats.chargeMaxTicks * state.mode.chargeTimeMult);
      glow = Math.min(1, r.charge / max);
      squash = 1 - 0.12 * glow;
      gx += Math.sin(time * 60) * 0.02 * glow;
      pitch = -0.12 * glow;
    }
    if (r.mode === 'recovering') pitch = -0.1;
    if (r.mode === 'stunned') {
      // Aturdido: se bambolea y se aplasta un poco.
      roll = Math.sin(time * 18) * 0.14;
      squash = 0.9;
    }
    this.model.setGlow(glow);
    if (r.stats.blades) this.updateBlades(state, r);

    const w = toWorld(state.arena, gx, gy);
    this.root.position.set(w.x, h, w.z);

    // Las ruedas giran según lo que avanzó el robot.
    const moved = Math.hypot(w.x - this.lastX, w.z - this.lastZ);
    if (moved < 1) this.wheelSpin += moved / 0.17;
    this.lastX = w.x;
    this.lastZ = w.z;
    this.model.spinWheels(this.wheelSpin);

    let diff = FACING_ANGLE[r.facing] - this.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.angle += diff * 0.35;
    this.tilt.rotation.set(pitch, this.angle, roll, 'YXZ');
    this.tilt.scale.set(1, squash, 1);

    const out = r.mode === 'falling' || r.mode === 'out';
    this.ring.visible = !out;
    this.label.visible = r.mode !== 'out';
    this.ring.position.y = 0.012 - h; // el aro se queda en el piso
    this.ringMat.opacity = 0.75 + 0.25 * Math.sin(time * 4);
  }

  private updateBlades(state: MatchState, r: RobotState): void {
    if (!this.blades) {
      this.blades = this.model.addSideBlades();
      this.label.position.y = 1.45; // las torres guardadas son altas
    }
    // Roja si esa cuchilla está en la última casilla (o ya quedaría fuera al bajarla).
    const danger = bladeCells(r.x, r.y, r.facing).map(
      (c) => !isTile(state.arena, c.x, c.y) || !isTile(state.arena, 2 * c.x - r.x, 2 * c.y - r.y),
    );
    const out = r.mode === 'falling' || r.mode === 'out';
    this.blades.update(out || bladesDown(r), out ? [] : danger);
  }

  snapTo(state: MatchState, r: RobotState): void {
    this.angle = FACING_ANGLE[r.facing];
    const w = toWorld(state.arena, r.x, r.y);
    this.lastX = w.x;
    this.lastZ = w.z;
  }
}

function makeLabel(text: string, color: number): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const font = '800 40px "Rumble Texto", "Segoe UI", sans-serif';
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;
  // Un apodo no cabe en el letrero de «J1».
  canvas.width = Math.max(128, Math.ceil(ctx.measureText(text).width) + 44);
  canvas.height = 64;
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.beginPath();
  ctx.roundRect(8, 6, canvas.width - 16, 52, 14);
  ctx.fill();
  ctx.fillStyle = '#10131a';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set((0.25 * canvas.width) / 64, 0.25, 1);
  sprite.renderOrder = 10;
  return sprite;
}
