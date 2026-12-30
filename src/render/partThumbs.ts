import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import { STARTER, stockBuild, type PartSource, type SideSource, type Slot } from '../data/parts';
import { disposeObject3D } from './dispose';
import { buildLook } from './models';

// Fotos de cada pieza para el taller y el premio: se dibuja la pieza sola, con fondo transparente, y
// se guarda como imagen para no volver a dibujarla.

const GROUP: Record<Exclude<Slot, 'laterales'>, string> = { carcasa: 'cuerpo', motores: 'motores', llantas: 'ruedas', cuchilla: 'cuchilla-central' };

/** Quién lleva la pieza: las cuchillas de estreno toman su color. */
export interface Wearer {
  carcasa: PartSource;
  paint: PaintId;
}

export type PartThumbs = (source: SideSource, slot: Slot, size?: number, wearer?: Wearer) => string;

export function createPartThumbs(): PartThumbs {
  const cache = new Map<string, string>();
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const light = new THREE.DirectionalLight(0xfff1dc, 2.4);
  light.position.set(2, 4, 3);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x55607a, 1.7), light);

  return (source, slot, size = 128, wearer = { carcasa: 'brick', paint: 'original' }) => {
    const starter = source === STARTER;
    const key = `${source}:${slot}:${size}${starter ? `:${wearer.carcasa}:${wearer.paint}` : ''}`;
    const done = cache.get(key);
    if (done !== undefined) return done;
    try {
      renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch {
      return ''; // sin otro contexto de dibujo: se ven solo los nombres
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setSize(size, size, false);
    const model = starter ? buildLook({ ...stockBuild(wearer.carcasa), laterales: STARTER }, wearer.paint) : buildLook(stockBuild(source, true));
    const part = slot === 'laterales' ? model.addSideBlades().root : model.root.getObjectByName(GROUP[slot])!;
    scene.add(part);
    const sphere = new THREE.Box3().setFromObject(part).getBoundingSphere(new THREE.Sphere());
    // Los motores van atrás: se miran desde atrás.
    const from = new THREE.Vector3(0.8, 0.65, slot === 'motores' ? -1 : 1).normalize();
    camera.position.copy(sphere.center).addScaledVector(from, (sphere.radius / Math.sin(THREE.MathUtils.degToRad(15))) * 0.98);
    camera.lookAt(sphere.center);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL();
    scene.remove(part);
    disposeObject3D(part);
    disposeObject3D(model.root);
    cache.set(key, url);
    return url;
  };
}
