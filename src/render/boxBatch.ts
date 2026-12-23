import * as THREE from 'three';

// Junta muchos bloques de colores en un solo dibujo (InstancedMesh: la tarjeta gráfica dibuja una
// misma caja muchas veces de golpe). Así un escenario lleno de cosas cuesta casi lo mismo que una.

const UNIT = new THREE.BoxGeometry(1, 1, 1);

export class BoxBatch {
  private readonly list: { m: THREE.Matrix4; c: number }[] = [];
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();

  /** Bloque de tamaño (w, h, d) con su centro en (x, y, z); `ry` gira, `rz` y `rx` inclinan. */
  add(w: number, h: number, d: number, x: number, y: number, z: number, color: number, ry = 0, rz = 0, rx = 0): this {
    this.q.setFromEuler(this.e.set(rx, ry, rz));
    this.list.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(w, h, d)), c: color });
    return this;
  }

  /**
   * Coloca un objeto armado con coordenadas propias: (dx, dy, dz) relativas a (x, z) y giradas `turn`.
   * Devuelve la función para agregar sus bloques.
   */
  at(x: number, y: number, z: number, turn = 0, s = 1) {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    return (w: number, h: number, d: number, dx: number, dy: number, dz: number, color: number, ry = 0, rz = 0, rx = 0) => {
      this.add(w * s, h * s, d * s, x + (dx * cos + dz * sin) * s, y + dy * s, z + (-dx * sin + dz * cos) * s, color, turn + ry, rz, rx);
    };
  }

  build(shadow = true, material: THREE.Material = new THREE.MeshStandardMaterial({ roughness: 0.85 })): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(UNIT.clone(), material, this.list.length);
    const col = new THREE.Color();
    this.list.forEach((b, i) => {
      mesh.setMatrixAt(i, b.m);
      mesh.setColorAt(i, col.set(b.c));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
}
