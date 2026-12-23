import * as THREE from 'three';
import { boxMaker, std } from './models/kit';
import { bake } from './models/parts';

// El taller por dentro (versión 1.3): piso de cemento, pared del fondo con tablero de herramientas,
// repisas con piezas, ventana, caja roja, llantas apiladas y la mesa donde gira tu robot.

/** Altura de la cubierta de la mesa: ahí se para el robot. */
export const BENCH_TOP = 0.62;

const materials = new Map<number, THREE.MeshStandardMaterial>();
/** Un material por color, para juntar las cajas en pocas llamadas de dibujo. */
function m(color: number): THREE.MeshStandardMaterial {
  let mat = materials.get(color);
  if (!mat) materials.set(color, (mat = std(color, { roughness: 0.8 })));
  return mat;
}

const C = {
  floor: 0x8d8780, floorDark: 0x827c75, wall: 0xc9b79a, wallDark: 0xa8957a, wood: 0x8a5a2c, woodDark: 0x5f3d1d,
  board: 0x6e4a2a, steel: 0xb9bec7, dark: 0x23252b, red: 0xc0392b, yellow: 0xf2b134, blue: 0x2f7fc4, green: 0x3f9d5a,
  sky: 0xaad4ee, cloud: 0xf5f8fa,
};

export class WorkshopView {
  readonly group = new THREE.Group();

  constructor() {
    this.group.name = 'taller';
    this.group.visible = false;
    const g = new THREE.Group();
    const box = boxMaker(g);
    const b = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => box(w, h, d, m(color), x, y, z);

    // Piso en cuadros y franjas de seguridad alrededor de la mesa.
    for (let x = -8; x <= 11; x++) for (let z = -3; z <= 6; z++) b(1, 0.2, 1, (x + z) % 2 ? C.floor : C.floorDark, x, -0.1, z);
    for (let i = -6; i <= 6; i++) {
      const color = i % 2 ? C.yellow : C.dark;
      b(0.3, 0.012, 0.14, color, i * 0.3, 0.006, 1.45);
      b(0.3, 0.012, 0.14, color, i * 0.3, 0.006, -1.45);
    }
    // Paredes.
    b(22, 6, 0.3, C.wall, 1.5, 3, -3.4);
    b(22, 0.5, 0.34, C.wallDark, 1.5, 0.25, -3.38);
    b(0.3, 6, 10, C.wallDark, -5.6, 3, 1.4);

    // Mesa de trabajo.
    b(2.5, 0.16, 1.9, C.wood, 0, BENCH_TOP - 0.08, 0);
    b(2.3, 0.1, 1.7, C.woodDark, 0, 0.2, 0);
    for (const x of [-1.1, 1.1]) for (const z of [-0.8, 0.8]) b(0.16, BENCH_TOP - 0.16, 0.16, C.woodDark, x, (BENCH_TOP - 0.16) / 2, z);

    // Tablero de herramientas.
    b(3.4, 1.9, 0.1, C.board, -0.8, 2.25, -3.2);
    const z = -3.08;
    // Llave.
    b(0.16, 1.0, 0.08, C.steel, -2.1, 2.2, z);
    b(0.46, 0.2, 0.08, C.steel, -2.1, 2.8, z);
    for (const s of [-1, 1]) b(0.14, 0.24, 0.08, C.steel, -2.1 + s * 0.16, 2.99, z);
    // Martillo.
    b(0.14, 0.95, 0.08, C.woodDark, -1.35, 2.15, z);
    b(0.55, 0.24, 0.14, C.dark, -1.35, 2.74, z);
    // Desarmadores.
    for (const [i, color] of [C.red, C.yellow, C.blue].entries()) {
      b(0.15, 0.36, 0.1, color, -0.65 + i * 0.3, 2.75, z);
      b(0.06, 0.55, 0.06, C.steel, -0.65 + i * 0.3, 2.3, z);
    }
    // Serrucho.
    b(0.72, 0.3, 0.05, C.steel, 0.45, 1.75, z);
    b(0.24, 0.4, 0.1, C.red, 0.08, 1.75, z);
    // Engrane de repuesto.
    b(0.42, 0.42, 0.08, C.yellow, 0.55, 2.75, z);
    for (const [dx, dy] of [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) b(0.14, 0.14, 0.08, C.yellow, 0.55 + dx, 2.75 + dy, z);
    b(0.14, 0.14, 0.1, C.dark, 0.55, 2.75, z);

    // Repisas con piezas: llantas, motores, cuchillas y cajas.
    for (const y of [1.25, 2.35]) b(3.6, 0.12, 0.55, C.wood, 3.6, y, -2.98);
    for (let i = 0; i < 4; i++) {
      const x = 2.2 + i * 0.5;
      b(0.34, 0.34, 0.16, C.dark, x, 2.58, -3);
      b(0.16, 0.16, 0.18, [C.red, C.steel, C.yellow, C.blue][i], x, 2.58, -3);
    }
    b(0.8, 0.12, 0.3, C.steel, 4.6, 2.47, -2.98);
    b(0.8, 0.12, 0.3, C.yellow, 4.6, 2.62, -2.98);
    for (let i = 0; i < 3; i++) {
      b(0.42, 0.3, 0.36, [C.dark, C.green, C.blue][i], 2.3 + i * 0.62, 1.46, -3);
      b(0.12, 0.12, 0.42, C.steel, 2.3 + i * 0.62, 1.46, -2.98);
    }
    b(0.7, 0.5, 0.45, C.woodDark, 4.6, 1.56, -3);

    // Ventana en la pared de la izquierda.
    b(0.06, 1.7, 2.3, C.woodDark, -5.43, 2.7, -0.6);
    b(0.06, 1.45, 2.05, C.sky, -5.4, 2.7, -0.6);
    b(0.05, 0.24, 0.6, C.cloud, -5.36, 2.95, -1.0);
    b(0.05, 0.18, 0.4, C.cloud, -5.36, 2.5, -0.1);
    b(0.08, 1.45, 0.07, C.woodDark, -5.34, 2.7, -0.6);

    // Caja de herramientas roja con ruedas.
    b(1.1, 0.9, 0.7, C.red, -3.3, 0.6, -2.4);
    for (const y of [0.42, 0.68, 0.94]) b(0.9, 0.06, 0.05, C.steel, -3.3, y, -2.04);
    for (const x of [-3.7, -2.9]) b(0.18, 0.18, 0.5, C.dark, x, 0.09, -2.4);

    // Llantas apiladas y un bote de aceite.
    for (let i = 0; i < 3; i++) {
      b(0.9, 0.26, 0.9, C.dark, -4.5, 0.13 + i * 0.28, -0.9);
      b(0.4, 0.28, 0.4, C.steel, -4.5, 0.13 + i * 0.28, -0.9);
    }
    b(0.6, 0.8, 0.6, C.blue, 2.5, 0.4, -2.4);
    b(0.64, 0.08, 0.64, C.steel, 2.5, 0.62, -2.4);

    // Lámpara colgante sobre la mesa.
    b(0.05, 1.6, 0.05, C.dark, -0.1, 4.6, -0.6);
    b(0.8, 0.16, 0.8, C.green, -0.1, 3.74, -0.6);
    b(0.5, 0.18, 0.5, C.green, -0.1, 3.9, -0.6);

    bake(g);
    g.traverse((o) => (o.castShadow = o.position.y >= 0)); // el piso y las paredes solo reciben sombra
    this.group.add(g);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), new THREE.MeshBasicMaterial({ color: 0xfff1b0, toneMapped: false }));
    bulb.position.set(-0.1, 3.63, -0.6);
    const light = new THREE.PointLight(0xffd58a, 6, 8, 1.6);
    light.position.set(-0.1, 3.4, -0.3);
    this.group.add(bulb, light);
  }

  /**
   * Cámara baja, de frente a la mesa. El robot queda del lado izquierdo (la tarjeta va a la derecha)
   * o arriba, si la pantalla es vertical. Deja el zoom sin valor para que la pelea lo recalcule.
   */
  applyCamera(camera: THREE.PerspectiveCamera): void {
    const tall = camera.aspect < 1;
    const dist = tall ? 7.2 / Math.max(0.45, camera.aspect) : 8.4;
    const height = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const x = tall ? 0 : height * camera.aspect * 0.2;
    // En celular acostado las características van arriba, así que el robot queda más abajo.
    const y = tall ? 1.1 - height * 0.2 : camera.aspect >= 1.9 ? 2.1 : 0.85;
    const pitch = THREE.MathUtils.degToRad(18);
    camera.position.set(x, y + dist * Math.sin(pitch), dist * Math.cos(pitch));
    camera.lookAt(x, y, 0);
    camera.userData.zoom = undefined;
  }
}
