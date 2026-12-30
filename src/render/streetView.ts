import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { Build } from '../data/parts';
import { AREAS, areaAt, CELLS, SIGNS, STATIONS, type AreaId, type Point, type StationId, type StationInfo } from '../data/street';
import { t } from '../i18n';
import { stationName } from '../i18n/names';
import { drive, floorY, pathTo, rollSpeed } from '../rules/street';
import { buildBigStadium, type BigStadium } from './bigStadium';
import { BoxBatch } from './boxBatch';
import { disposeObject3D } from './dispose';
import { makeTag } from './label';
import { buildLook, type BuiltRobot } from './models';
import { stationProp } from './stationProps';
import { buildAreas } from './streetAreas';
import { glowMat, signpost, type Step } from './streetPieces';

// Menú de inicio (1.16): tu robot rueda por una calle dentro del gran estadio. Aquí se dibuja y se mueve;
// qué hace cada opción lo decide el juego.

/** Casillas por segundo al manejar. */
const DRIVE_SPEED = 6.5;
/** Qué tan cerca del centro de una opción hay que estar para entrar. */
const NEAR = 1;
/** Cuánto crecen los letreros en un celular. */
const BIG_TAG = 1.45;

interface StationView {
  info: StationInfo;
  pad: THREE.MeshStandardMaterial;
  prop: THREE.Group | null;
  tag: THREE.Sprite;
  tagOn: THREE.Sprite;
  /** Lo que ocupa, para el aro del tutorial. */
  bounds: THREE.Box3;
}

/** Lo que se tocó en la escena. */
export type Tap = { station: StationId } | { stop: Point } | null;

export class StreetView {
  readonly group = new THREE.Group();
  /** «Reducir movimiento»: público, reflectores y robots de adorno quietos. */
  calm = false;
  /** El robot llegó solo a la opción pedida. */
  onArrive: ((id: StationId) => void) | null = null;
  /** Cambió la opción o el área donde está. */
  onPlace: (() => void) | null = null;

  private readonly stations: StationView[];
  private readonly stadium: BigStadium;
  private readonly steps: Step[];
  private readonly holder = new THREE.Group();
  private readonly ready: THREE.Sprite;
  private readonly beacon = new THREE.PointLight(0xffb84a, 0, 6, 1.6);
  private readonly fireLight = new THREE.PointLight(0xffb12e, 0, 7, 1.5);
  /** Falta el reto del día o alguno de la semana: ese puesto llama la atención. */
  private pending = { daily: true, weekly: true };
  private model: BuiltRobot | null = null;
  private modelKey = '';
  private pos = { x: 0, z: 0 };
  private y = 0;
  private angle = 0;
  private wheel = 0;
  private bump = 0;
  private time = 0;
  private route: Point[] = [];
  private speed = 0;
  private target: StationId | null = null;
  private near: StationId | null = null;
  private zone: AreaId = 'estadio';
  private readonly eye = { x: 0, y: 0, z: 0, dist: 0 };
  private eyeReady = false;
  private small = false;

  constructor() {
    this.group.name = 'calle';
    const floor = new BoxBatch();
    for (const [k, c] of CELLS) {
      const [x, z] = k.split(',').map(Number);
      floor.add(0.98, 0.4, 0.98, x, c.y - 0.2, z, c.color);
    }
    this.group.add(floor.build(false));
    const b = new BoxBatch();
    const glow = new BoxBatch();
    this.steps = buildAreas(this.group, b, glow);
    this.group.add(b.build(), glow.build(false, glowMat()));
    this.stadium = buildBigStadium(this.group);
    this.steps.push(...this.stadium.steps);
    for (const s of SIGNS) this.group.add(signpost(s.at, t(`area.${s.to}`), t(`area.${s.to}.sub`), s.way));
    this.stations = STATIONS.map((info) => this.buildStation(info));

    const shop = STATIONS.find((s) => s.id === 'retos')!.prop!;
    const booth = STATIONS.find((s) => s.id === 'referee')!.prop!;
    this.ready = makeTag(t('common.done'), 0x3fbf77, '#06251a', 0.42);
    this.ready.position.set(shop[0], 3.95, shop[2]);
    this.beacon.position.set(shop[0] - 0.5, 1.9, shop[2] + 1.4);
    this.fireLight.position.set(booth[0], 2, booth[2] + 1.4);
    this.group.add(this.ready, this.beacon, this.fireLight, this.holder);
    this.snapTo('torneo');
  }

  private buildStation(info: StationInfo): StationView {
    const y = floorY(...info.at);
    const pad = new THREE.MeshStandardMaterial({ color: 0xf3ecdc, emissive: 0xffd23f, emissiveIntensity: 0, roughness: 0.7 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), pad);
    plate.position.set(info.at[0], y + 0.05, info.at[1]);
    plate.receiveShadow = true;
    this.group.add(plate);
    let prop: THREE.Group | null = null;
    const bounds = new THREE.Box3().setFromObject(plate);
    if (info.prop) {
      prop = stationProp(info.id);
      prop.position.set(info.prop[0], info.prop[1], info.prop[2]);
      prop.scale.setScalar(info.prop[3]);
      this.group.add(prop);
      bounds.expandByObject(prop);
    } else {
      // El taller abierto o el ring completo.
      const [a, b] = info.id === 'garaje' ? [[2.8, 0, -6.6], [9.2, 3.8, -3.4]] : [[17.4, 0, -9.6], [24.6, 1.6, -3.4]];
      bounds.expandByPoint(new THREE.Vector3(...a)).expandByPoint(new THREE.Vector3(...b));
    }
    // Letrero: claro normalmente y amarillo en la opción elegida.
    const tag = makeTag(stationName(info.id), 0xfffdf7, '#1d2330', 0.5);
    const tagOn = makeTag(stationName(info.id), 0xffd23f, '#10131a', 0.62);
    for (const s of [tag, tagOn]) {
      s.position.set(...info.tag);
      this.group.add(s);
    }
    bounds.expandByPoint(tag.position);
    return { info, pad, prop, tag, tagOn, bounds };
  }

  /** Opción donde está el robot o hacia donde va solo; null si está entre una y otra. */
  get station(): StationId | null {
    return this.target ?? (this.route.length ? null : this.near);
  }

  get area(): AreaId {
    return this.zone;
  }

  get moving(): boolean {
    return this.route.length > 0;
  }

  setRobot(build: Build, paint: PaintId): void {
    const key = `${JSON.stringify(build)}:${paint}`;
    if (key === this.modelKey) return;
    if (this.model) {
      this.holder.remove(this.model.root);
      disposeObject3D(this.model.root);
    }
    this.modelKey = key;
    this.model = buildLook(build, paint);
    if (build.laterales) this.model.addSideBlades(); // guardadas
    this.holder.add(this.model.root);
  }

  /** Menos público y sin reflectores en aparatos con pocos recursos. */
  setQuality(quality: 'alta' | 'media' | 'baja'): void {
    this.stadium.crowd.forEach((c, i) => (c.visible = quality === 'alta' || i < 2));
    for (const beam of this.stadium.beams) beam.visible = quality !== 'baja';
  }

  setPending(pending: { daily: boolean; weekly: boolean }): void {
    this.pending = pending;
  }

  /** Pone el robot en una opción sin animar. */
  snapTo(id: StationId): void {
    const [x, z] = STATIONS.find((s) => s.id === id)!.at;
    this.pos = { x, z };
    this.y = floorY(x, z);
    this.angle = 0; // mirando a la cámara
    this.route = [];
    this.target = null;
    this.eyeReady = false;
    this.locate();
  }

  /** Rueda solo hasta una opción. */
  goTo(id: StationId): void {
    this.travel(STATIONS.find((s) => s.id === id)!.at, id);
  }

  goToArea(id: AreaId): void {
    this.travel(AREAS.find((a) => a.id === id)!.stop);
  }

  /** Rueda solo hasta una casilla. */
  travel(to: Point, station: StationId | null = null): void {
    const from: Point = [Math.round(this.pos.x), Math.round(this.pos.z)];
    this.route = pathTo(from, to);
    if (!this.route.length) this.route = [to]; // ya está en la casilla: solo se centra
    this.speed = rollSpeed(this.route.length);
    this.target = station;
    this.onPlace?.();
  }

  /** La cámara aparece en su lugar en vez de venir desde donde se quedó. */
  snapCamera(): void {
    this.eyeReady = false;
  }

  /** `dir` = hacia dónde maneja el jugador, o null si no toca nada. */
  update(dt: number, dir: { dx: number; dz: number } | null): void {
    this.time += dt;
    if (!this.calm || this.time === dt) for (const step of this.steps) step(this.time);
    this.move(Math.min(dt, 0.05), dir);
    this.locate();
    this.bump = Math.max(0, this.bump - dt * 4);
    this.y += (floorY(this.pos.x, this.pos.z) - this.y) * Math.min(1, dt * 16);
    this.holder.position.set(this.pos.x, this.y + 0.1 + Math.sin(this.bump * Math.PI) * 0.12, this.pos.z);
    this.holder.rotation.y = this.angle;
    this.model?.spinWheels(this.wheel);
    for (const s of this.stations) this.animate(s, dt);
  }

  private move(dt: number, dir: { dx: number; dz: number } | null): void {
    const before = { ...this.pos };
    if (dir) {
      if (this.route.length || this.target) {
        this.route = [];
        this.target = null;
        this.onPlace?.();
      }
      this.pos = drive(this.pos, dir.dx, dir.dz, DRIVE_SPEED * dt);
      this.turn(Math.atan2(dir.dx, dir.dz), dt * 14);
      this.wheel += dt * 14;
      return;
    }
    if (!this.route.length) {
      this.turn(0, dt * 5); // quieto, voltea a ver a la cámara
      return;
    }
    let left = this.speed * dt;
    while (left > 0 && this.route.length) {
      const [tx, tz] = this.route[0];
      const d = Math.hypot(tx - this.pos.x, tz - this.pos.z);
      if (d <= left) {
        this.pos = { x: tx, z: tz };
        this.route.shift();
        left -= d;
      } else {
        this.pos = { x: this.pos.x + ((tx - this.pos.x) / d) * left, z: this.pos.z + ((tz - this.pos.z) / d) * left };
        left = 0;
      }
    }
    const [dx, dz] = [this.pos.x - before.x, this.pos.z - before.z];
    if (dx || dz) this.turn(Math.atan2(dx, dz), dt * 14);
    this.wheel += dt * 14;
    if (this.route.length) return;
    this.bump = 1;
    const arrived = this.target;
    this.target = null;
    this.locate();
    this.onPlace?.();
    if (arrived) this.onArrive?.(arrived);
  }

  private turn(to: number, k: number): void {
    const diff = to - this.angle;
    this.angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, k);
  }

  private locate(): void {
    const near = STATIONS.find((s) => Math.hypot(s.at[0] - this.pos.x, s.at[1] - this.pos.z) < NEAR)?.id ?? null;
    const zone = areaAt(this.pos.x);
    if (near === this.near && zone === this.zone) return;
    this.near = near;
    this.zone = zone;
    this.onPlace?.();
  }

  private animate(s: StationView, dt: number): void {
    const on = s.info.id === this.station;
    s.pad.emissiveIntensity = on ? 0.4 + (this.calm ? 0 : Math.sin(this.time * 4) * 0.15) : 0;
    s.tag.visible = !on;
    s.tagOn.visible = on;
    if (s.info.id === 'retos') this.updateShop(s.prop!);
    if (s.info.id === 'referee') this.updateReferee(s.prop!);
    if (!s.prop || this.calm) return;
    s.prop.position.y = s.info.prop![1] + (on ? Math.abs(Math.sin(this.time * 3)) * 0.12 : 0);
    const gear = s.prop.getObjectByName('gear');
    if (gear) gear.rotation.z += dt * (on ? 1.6 : 0.4);
    const globe = s.prop.getObjectByName('globo');
    if (globe) globe.rotation.y += dt * 0.6;
  }

  /** Con piezas de la semana por ganar, los focos parpadean; al ganarlas todas, queda tranquila. */
  private updateShop(prop: THREE.Group): void {
    const pending = this.pending.weekly;
    const call = pending && !this.calm;
    const turn = Math.floor(this.time * 3) % 2;
    for (const half of [0, 1]) prop.getObjectByName(`bulbs${half}`)!.visible = pending && (!call || turn === half);
    this.beacon.intensity = pending ? 6 + (call ? Math.sin(this.time * 7) * 3 : 0) : 0;
    this.ready.visible = !pending;
  }

  /** Racha cumplida: la llama está encendida y brinca feliz. Si falta, azul, triste y casi apagada. */
  private updateReferee(prop: THREE.Group): void {
    const done = !this.pending.daily;
    const happy = prop.getObjectByName('fire-on')!;
    const sad = prop.getObjectByName('fire-off')!;
    happy.visible = done;
    sad.visible = !done;
    const hop = this.calm ? 0 : Math.abs(Math.sin(this.time * 4));
    happy.position.y = 2.45 + hop * 0.3;
    happy.scale.set(1 + hop * 0.1, 1 + hop * 0.18, 1 + hop * 0.1);
    happy.rotation.y = this.calm ? 0 : Math.sin(this.time * 2) * 0.6;
    const sigh = this.calm ? 0 : Math.sin(this.time * 1.4);
    sad.rotation.z = sigh * 0.07;
    sad.scale.set(0.9, 0.86 - sigh * 0.04, 0.9);
    this.fireLight.color.setHex(done ? 0xffb12e : 0x5a86ff);
    this.fireLight.intensity = done ? 11 + hop * 8 : 3;
  }

  /** La cámara acompaña al robot, baja para que se vea el estadio. `small` = pantalla bajita (celular); `close` = una opción vista de cerca. */
  applyCamera(camera: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, dt: number, small: boolean, close: StationId | null = null): void {
    if (small !== this.small) {
      this.small = small;
      for (const s of this.stations) for (const tag of [s.tag, s.tagOn]) tag.scale.multiplyScalar(small ? BIG_TAG : 1 / BIG_TAG);
    }
    const s = close && this.stations.find((o) => o.info.id === close)!;
    const c = s ? s.bounds.getCenter(new THREE.Vector3()) : null;
    // En celular la tarjeta tapa la orilla de la calle: al salir hacia el frente, la escena sube.
    const front = small ? Math.max(0, this.pos.z + 2) * 0.55 : 0;
    const want = c
      ? { x: c.x, y: c.y + 0.2, z: c.z, dist: 15 }
      : { x: Math.max(0, Math.min(62, this.pos.x)), y: 3.2 - front, z: 0.1 + Math.min(0, this.pos.z + 2) * 0.35, dist: small ? 17.5 : 20.4 };
    // En un viaje largo la cámara se apura para no perder al robot.
    const k = this.eyeReady ? Math.min(1, dt * (this.moving && this.speed > 12 ? 9 : 4)) : 1;
    this.eyeReady = true;
    for (const f of ['x', 'y', 'z', 'dist'] as const) this.eye[f] += (want[f] - this.eye[f]) * k;
    const { x, y, z } = this.eye;
    const dist = this.eye.dist * Math.max(1, 1.7 / camera.aspect);
    const tilt = THREE.MathUtils.degToRad(14);
    camera.position.set(x, y + Math.sin(tilt) * dist, z + Math.cos(tilt) * dist);
    camera.lookAt(x, y, z);
    camera.userData.zoom = undefined; // al salir del menú se vuelve a calcular
    sun.position.set(x - 9, y + 20, z + 10);
    sun.target.position.set(x, y, z);
  }

  /** Dónde se ve una opción completa, en pixeles de una pantalla de w × h. */
  spotOf(id: StationId, camera: THREE.PerspectiveCamera, w: number, h: number): { x: number; y: number; w: number; h: number } {
    const { min, max } = this.stations.find((s) => s.info.id === id)!.bounds;
    const xs: number[] = [];
    const ys: number[] = [];
    camera.updateMatrixWorld();
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          const p = new THREE.Vector3(x, y, z).project(camera);
          xs.push(((p.x + 1) / 2) * w);
          ys.push(((1 - p.y) / 2) * h);
        }
      }
    }
    const pad = h * 0.03;
    const left = Math.min(...xs) - pad;
    const top = Math.min(...ys) - pad;
    return { x: left, y: top, w: Math.max(...xs) + pad - left, h: Math.max(...ys) + pad - top };
  }

  /** Qué hay bajo el dedo, en pixeles: primero los carteles, luego las opciones y al final el piso. */
  hit(px: number, py: number, w: number, h: number, camera: THREE.PerspectiveCamera): Tap {
    const p = new THREE.Vector3();
    const far = (x: number, y: number, z: number) => {
      p.set(x, y, z).project(camera);
      return p.z > 1 ? Infinity : Math.hypot(((p.x + 1) / 2) * w - px, ((1 - p.y) / 2) * h - py);
    };
    const signs = SIGNS.map((s) => ({ s, d: far(s.at[0], s.at[1] + 1.2, s.at[2]) })).sort((a, b) => a.d - b.d);
    if (signs[0].d < Math.max(48, h * 0.09)) return { stop: AREAS.find((a) => a.id === signs[0].s.to)!.stop };
    const stations = this.stations
      .map(({ info }) => ({ id: info.id, d: Math.min(far(info.at[0], floorY(...info.at), info.at[1]), far(...info.tag), info.prop ? far(info.prop[0], info.prop[1] + 0.6, info.prop[2]) : Infinity) }))
      .sort((a, b) => a.d - b.d);
    if (stations[0].d < Math.max(44, h * 0.08)) return { station: stations[0].id };
    let best: Point | null = null;
    let bestD = 60;
    for (const [k, c] of CELLS) {
      if (c.block) continue;
      const [x, z] = k.split(',').map(Number);
      const d = far(x, c.y, z);
      if (d < bestD) {
        bestD = d;
        best = [x, z];
      }
    }
    return best && { stop: best };
  }

  dispose(): void {
    disposeObject3D(this.group);
  }
}
