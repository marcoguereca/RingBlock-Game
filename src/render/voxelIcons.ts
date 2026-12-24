import * as THREE from 'three';
import { ICONS, type IconName, type PixelIcon } from '../ui/pixelIcons';
import { BoxBatch } from './boxBatch';

// Iconos en arte de bloques: cada pixel del dibujo se vuelve un cubito y se le toma una foto, para que
// se vean como el resto del juego. Si no se puede dibujar, quedan los de pixel art.

/** Color de los dibujos de un solo color (que en pixel art tomaban el del texto). */
const TINT: Partial<Record<IconName, string>> = { lock: '#d9a441', swords: '#8d95a8', left: '#2b3352', right: '#2b3352', check: '#2e9e5b' };

function photo(renderer: THREE.WebGLRenderer, icon: PixelIcon, tint: string | undefined): string {
  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xffffff, 1.7);
  light.position.set(-2, 4, 3);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6f88, 1.6), light);
  const b = new BoxBatch();
  const w = icon.rows[0].length;
  const h = icon.rows.length;
  icon.rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const color = icon.colors[c];
      if (color) b.add(0.98, 0.98, 1.6, x - (w - 1) / 2, (h - 1) / 2 - y, 0, new THREE.Color(tint ?? color).getHex());
    }),
  );
  const mesh = b.build(false, new THREE.MeshStandardMaterial({ roughness: 0.75 }));
  scene.add(mesh);
  const half = Math.max(w, h) / 2 + 0.9;
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100);
  camera.position.set(10, 8, 26);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
  return url;
}

/** Cambia las variables `--px-<nombre>` del CSS por las fotos de bloques. */
export function installVoxelIcons(root: HTMLElement): void {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    return;
  }
  renderer.setSize(96, 96, false);
  for (const [name, icon] of Object.entries(ICONS)) root.style.setProperty(`--px-${name}`, `url("${photo(renderer, icon, TINT[name as IconName])}")`);
  renderer.dispose();
  renderer.forceContextLoss();
}
