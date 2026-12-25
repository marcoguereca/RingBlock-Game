// La foto de un robot con fondo transparente, para las pantallas de la cuenta.
import * as THREE from 'three';
import type { PaintId } from '../data/paints';
import type { Build } from '../data/parts';
import { disposeObject3D } from './dispose';
import { buildLook } from './models';

const W = 360;
const H = 280;
const cache = new Map<string, string>();

/** Una imagen (data URL), o '' si el aparato no puede dibujarla. */
export function robotPhoto(build: Build, paint: PaintId): string {
  const key = JSON.stringify([build, paint]);
  const made = cache.get(key);
  if (made !== undefined) return made;
  let renderer: THREE.WebGLRenderer | null = null;
  let url = '';
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x3b5585, 1.7));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
    sun.position.set(-4, 8, 7);
    scene.add(sun);
    const holder = new THREE.Group();
    holder.add(buildLook(build, paint).root);
    holder.rotation.y = -0.65;
    scene.add(holder);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    const center = box.getCenter(new THREE.Vector3());
    const distance = ((box.getSize(new THREE.Vector3()).length() / 2) * 0.74) / Math.sin((13 * Math.PI) / 180);
    const camera = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
    camera.position.set(center.x, center.y + distance * 0.42, center.z + distance * 0.91);
    camera.lookAt(center);
    renderer.render(scene, camera);
    url = renderer.domElement.toDataURL('image/png');
    disposeObject3D(holder);
  } catch (error) {
    console.warn(error);
  } finally {
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  cache.set(key, url);
  return url;
}
