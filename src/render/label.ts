import * as THREE from 'three';

/** Letrero flotante (sprite) con fondo redondeado. `height` es su alto en unidades del mundo. */
export function makeTag(text: string, bg: number, fg = '#10131a', height = 0.42): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = '800 46px "Rumble Texto", "Segoe UI", system-ui, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 48;
  canvas.width = Math.max(96, w);
  canvas.height = 72;
  ctx.font = font;
  ctx.fillStyle = '#1d2330';
  ctx.beginPath();
  ctx.roundRect(4, 8, canvas.width - 8, 60, 16);
  ctx.fill();
  ctx.fillStyle = `#${bg.toString(16).padStart(6, '0')}`;
  ctx.beginPath();
  ctx.roundRect(4, 4, canvas.width - 8, 58, 16);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, 35);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1);
  sprite.renderOrder = 10;
  return sprite;
}
