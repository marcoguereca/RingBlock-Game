import * as THREE from 'three';

export function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/** Ajusta el tamaño y aleja la cámara en pantallas angostas para que siempre se vea todo el ring. */
/** `left` corre la imagen esos pixeles a la izquierda, y un poco abajo, para dejar libre el lado derecho y el título. */
export function resizeRenderer(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, maxDpr = 2, zoom = 1, left = 0): void {
  const canvas = renderer.domElement;
  const width = Math.max(1, Math.floor(canvas.clientWidth));
  const height = Math.max(1, Math.floor(canvas.clientHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const sized = canvas.width === Math.floor(width * dpr) && canvas.height === Math.floor(height * dpr);
  if (sized && camera.userData.zoom === zoom && camera.userData.left === left) return;
  camera.userData.zoom = zoom;
  camera.userData.left = left;
  if (!sized) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
  }
  camera.aspect = width / height;
  // Pantalla ancha: distancia fija. Angosta (celular parado): se aleja lo justo para que el ring
  // llene casi todo el ancho.
  // Muy ancha (celular acostado): un poco más lejos, para que el marcador de arriba no tape el ring.
  const wide = camera.aspect >= 1.9;
  const dist = zoom * (wide ? 21 : camera.aspect >= 1.25 ? 18.5 : camera.aspect >= 0.8 ? 18.5 * (1.25 / camera.aspect) : 18.5 * (0.98 / camera.aspect));
  const tilt = THREE.MathUtils.degToRad(52);
  camera.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist + 0.6);
  // En pantalla muy ancha se mira un poco más atrás: el ring baja y deja libre la franja del marcador.
  camera.lookAt(0, -0.6, wide ? -0.2 : 0.3);
  if (left) camera.setViewOffset(width, height, left, -left * 0.15, width, height);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
