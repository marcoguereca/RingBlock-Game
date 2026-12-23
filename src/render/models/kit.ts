import * as THREE from 'three';

// Piezas comunes para armar robots de bloques con código.

export interface RobotModel {
  root: THREE.Group;
  /** 0..1: brillo al cargar la embestida. */
  setGlow(v: number): void;
  /** Ángulo acumulado de las ruedas, en radianes. */
  spinWheels(angle: number): void;
}

export const std = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...extra });

export function boxMaker(root: THREE.Object3D) {
  return (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
}

/** Par de ruedas de pocos lados (se ven "de bloque"), con un tapón para que se note el giro. */
export function addWheels(
  root: THREE.Object3D,
  opts: { x: number; z: number; radius: number; width: number; tire?: number; hub?: number },
): THREE.Group[] {
  const tireGeo = new THREE.CylinderGeometry(opts.radius, opts.radius, opts.width, 10);
  const hubGeo = new THREE.CylinderGeometry(opts.radius * 0.72, opts.radius * 0.72, opts.width + 0.006, 10);
  const tireMat = std(opts.tire ?? 0x131416, { roughness: 0.95, flatShading: true });
  const hubMat = std(opts.hub ?? 0xd0d2d6, { metalness: 0.5, roughness: 0.4, flatShading: true });
  const capMat = std(0x101114, { roughness: 0.9 });
  const wheels: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const wheel = new THREE.Group();
    wheel.position.set(s * opts.x, opts.radius, opts.z);
    for (const m of [new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(hubGeo, hubMat)]) {
      m.rotation.z = Math.PI / 2;
      m.castShadow = true;
      wheel.add(m);
    }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(opts.width + 0.012, opts.radius * 0.25, opts.radius * 0.25), capMat);
    wheel.add(cap);
    root.add(wheel);
    wheels.push(wheel);
  }
  return wheels;
}

/**
 * Pieza "en rampa": un perfil de lado (z hacia el frente, y hacia arriba) estirado a lo ancho.
 * Así salen cuñas, techos inclinados y biseles sin dejar de verse de bloques.
 */
export function prism(
  parent: THREE.Object3D,
  profile: [number, number][],
  width: number,
  m: THREE.Material,
  x = 0,
): THREE.Mesh {
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2); // el perfil queda en el plano z-y y se estira hacia -x
  geo.translate(width / 2 + x, 0, 0);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Tronco de pirámide de base cuadrada: caja con las cuatro paredes inclinadas hacia adentro. */
export function frustum(
  parent: THREE.Object3D,
  bottom: number,
  top: number,
  height: number,
  m: THREE.Material,
  x: number,
  y: number,
  z: number,
  depthScale = 1,
): THREE.Mesh {
  // Un cilindro de 4 lados girado 45° es una pirámide truncada; se escala para que el lado mida "bottom".
  const geo = new THREE.CylinderGeometry(top / Math.SQRT2, bottom / Math.SQRT2, height, 4, 1);
  geo.rotateY(Math.PI / 4);
  geo.scale(1, 1, depthScale);
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Ruedas encajadas: la cara de afuera queda al ras de la pared del robot. */
export function flushWheels(root: THREE.Object3D, halfWidth: number, z: number, radius: number, width: number, hub = 0xd0d2d6): THREE.Group[] {
  return addWheels(root, { x: halfWidth - width / 2, z, radius, width, hub });
}
