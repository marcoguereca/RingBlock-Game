import * as THREE from 'three';
import { boxMaker, prism, std } from '../kit';
import { bladeProfile, lipProfile, type RobotKit } from '../parts';

// Base común de los robots nuevos (diseño 1.3): como un mini-sumo real, cuerpo bajo y cuadrado,
// pala ancha al frente y dos ruedas a los lados. Cada robot pone sus colores y un adorno.

/** Las piezas de un robot nuevo: las cuchillas laterales solo las trae alguno. */
export type NewKit = Omit<RobotKit, 'sideBlades'> & { sideBlades?: RobotKit['sideBlades'] };

type Pos = [number, number, number];

export const DARK = 0x1a1b1f;
export const STEEL = 0xb9bec7;
export const BRASS = 0xd9a441;
export const WOOD = 0x8a5a2c;

export const dark = () => std(DARK, { roughness: 0.75 });
export const metal = (color: number) => std(color, { metalness: 0.55, roughness: 0.35 });

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Cilindro de pocos lados (se ve "de bloque"), acostado sobre el eje que se pida. */
export function cyl(parent: THREE.Object3D, m: THREE.Material, radius: number, length: number, axis: 'x' | 'y' | 'z', pos: Pos, sides = 10, top = radius): THREE.Mesh {
  const mesh = add(parent, new THREE.CylinderGeometry(top, radius, length, sides), m);
  if (axis === 'x') mesh.rotation.z = -Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...pos);
  return mesh;
}

/** Pirámide de base cuadrada (puntas, colmillos). */
export function spike(parent: THREE.Object3D, m: THREE.Material, radius: number, height: number, pos: Pos): THREE.Mesh {
  return cyl(parent, m, radius, height, 'y', pos, 4, 0);
}

/**
 * Lámina con la silueta que se pida. 'xy' = vista de frente (grosor hacia z, centrado en `at`);
 * 'xz' = vista desde arriba (puntos [x, z], con su base a la altura `at`).
 */
export function plate(parent: THREE.Object3D, m: THREE.Material, points: [number, number][], thickness: number, plane: 'xy' | 'xz', at: number): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  if (plane === 'xy') geo.translate(0, 0, at - thickness / 2);
  else {
    geo.rotateX(Math.PI / 2);
    geo.translate(0, at + thickness, 0);
  }
  geo.computeVertexNormals();
  return add(parent, geo, m);
}

/** Dos ruedas iguales, cada una en su grupo (para que giren sobre su eje). */
export function wheelPair(x: number, y: number, z: number, build: (g: THREE.Group, side: 1 | -1) => void): THREE.Group[] {
  return ([-1, 1] as const).map((s) => {
    const g = new THREE.Group();
    build(g, s);
    g.position.set(s * x, y, z);
    return g;
  });
}

/** Llanta ancha y oscura con su rin; `deco` dibuja el adorno que la distingue. */
export function wheels(hub: THREE.Material, deco: (g: THREE.Group) => void, radius = 0.155): THREE.Group[] {
  const tire = std(0x131416, { roughness: 0.95, flatShading: true });
  return wheelPair(0.29, radius, -0.2, (g) => {
    cyl(g, tire, radius, 0.08, 'x', [0, 0, 0], 12);
    cyl(g, hub, radius * 0.8, 0.086, 'x', [0, 0, 0], 12);
    deco(g);
  });
}

/** Cuerpo de mini-sumo: piso, caja baja, costados delante de las ruedas y tapa plana (alto 0.345). */
export function shell(g: THREE.Object3D, body: THREE.Material, lid: THREE.Material, floor: THREE.Material = dark()): void {
  const box = boxMaker(g);
  box(0.46, 0.04, 0.52, floor, 0, 0.055, -0.06);
  box(0.46, 0.25, 0.46, body, 0, 0.19, -0.08);
  for (const s of [-1, 1]) box(0.09, 0.2, 0.2, body, s * 0.275, 0.17, 0.035);
  box(0.62, 0.035, 0.46, lid, 0, 0.328, -0.08);
}

/** Barra de sensores al frente, como la de un mini-sumo. */
export function sensors(g: THREE.Object3D): void {
  const box = boxMaker(g);
  const bar = dark();
  const led = std(0xff5a3c, { emissive: 0xff3a1c, emissiveIntensity: 0.9 });
  box(0.3, 0.036, 0.014, bar, 0, 0.268, 0.155);
  for (const x of [-0.1, 0, 0.1]) box(0.022, 0.018, 0.008, led, x, 0.268, 0.165);
}

/** Placas en los costados con dos cordones, como las hombreras de un samurái. */
export function shoulders(g: THREE.Object3D, plateMat: THREE.Material, cord: THREE.Material): void {
  const box = boxMaker(g);
  for (const s of [-1, 1]) {
    box(0.024, 0.13, 0.32, plateMat, s * 0.322, 0.275, -0.03);
    for (const y of [0.245, 0.305]) box(0.008, 0.016, 0.32, cord, s * 0.337, y, -0.03);
  }
}

/** Sombrero de ala ancha, sobre la tapa. */
export function sombrero(g: THREE.Object3D, felt: THREE.Material, trim: THREE.Material, radius: number, z: number): void {
  cyl(g, trim, radius + 0.008, 0.012, 'y', [0, 0.355, z], 16);
  cyl(g, felt, radius, 0.022, 'y', [0, 0.368, z], 16);
  cyl(g, felt, radius * 0.48, 0.12, 'y', [0, 0.44, z], 10, radius * 0.36);
  cyl(g, trim, radius * 0.485, 0.03, 'y', [0, 0.395, z], 10, radius * 0.46);
}

/** Carrillera: banda de cuero en diagonal con sus balas. `turn` la gira sobre la tapa. */
export function bandolier(g: THREE.Object3D, leather: THREE.Material, brass: THREE.Material, turn: number, z = -0.08): void {
  const band = new THREE.Group();
  const box = boxMaker(band);
  box(0.6, 0.016, 0.07, leather, 0, 0, 0);
  for (let i = -3; i <= 3; i++) box(0.028, 0.026, 0.09, brass, i * 0.078, 0.012, 0);
  band.position.set(0, 0.352, z);
  band.rotation.y = turn;
  g.add(band);
}

/** Dos motores en la parte de atrás. */
export function motorPair(g: THREE.Object3D, body: THREE.Material, cap: THREE.Material): void {
  for (const s of [-1, 1]) {
    boxMaker(g)(0.14, 0.11, 0.09, body, s * 0.125, 0.14, -0.35);
    cyl(g, cap, 0.042, 0.022, 'z', [s * 0.125, 0.14, -0.402], 10);
  }
}

/** Pala ancha de lado a lado, con su filo. */
export function blade(g: THREE.Object3D, main: THREE.Material, lip: THREE.Material, top: number): void {
  prism(g, bladeProfile(top), 0.66, main);
  prism(g, lipProfile(), 0.66, lip);
}
