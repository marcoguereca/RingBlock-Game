import * as THREE from 'three';
import { ROBOT_ORDER, ROBOTS } from './data/robots';
import { buildRobotModel, MODEL_VARIANTS, type SideBlades } from './render/models';
import { buildRivalModel, JAPAN_MODEL_IDS, MEXICO_MODEL_IDS, type BuiltRival, type RivalModelId } from './render/models/nuevos';

// Galería para comparar las versiones de los modelos (A, B, C) de los tres robots.
// Con ?nuevos muestra los robots nuevos (Japón o México) y permite separar sus piezas.
// Cada robot está sobre una casilla de 1 × 1, igual que en el ring, para ver su tamaño real.

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xefe4cc);
scene.add(new THREE.HemisphereLight(0xfff6e6, 0x2c4670, 1.35));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
sun.position.set(-6, 12, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
scene.add(sun);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const COL = 2.1;
const ROW = 1.9;
const items: { model: BuiltRival; base: THREE.Vector3; blades?: SideBlades }[] = [];
const nuevos = new URLSearchParams(window.location.search).has('nuevos');
const labels = document.getElementById('labels')!;
const anchors: { el: HTMLElement; pos: THREE.Vector3 }[] = [];

const tileMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.75 });
const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.75 });
/** Casilla de 1 × 1 y una orilla blanca alrededor, como el ring, con su robot encima. */
function place(model: BuiltRival, x: number, z: number, parent: THREE.Object3D = scene): void {
  const tile = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.5, 0.98), tileMat);
  tile.position.set(x, -0.25, z);
  tile.receiveShadow = true;
  parent.add(tile);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 1.5), edgeMat);
  rim.position.set(x, -0.26, z);
  rim.receiveShadow = true;
  parent.add(rim);
  model.root.position.set(x, 0, z);
  parent.add(model.root);
  items.push({ model, base: new THREE.Vector3(x, 0, z) });
}

function label(className: string, html: string, pos: THREE.Vector3): HTMLElement {
  const el = document.createElement('div');
  el.className = `label ${className}`;
  el.innerHTML = html;
  labels.append(el);
  anchors.push({ el, pos });
  return el;
}

/** Carcasa, motores, llantas y cuchilla (y laterales) de cada robot nuevo. */
const NUEVOS: Record<RivalModelId, [string, string]> = {
  koi: ['Koi', 'Escamas · Aleta · Remolino · Boca'],
  tanuki: ['Tanuki', 'Barril · Tambor · Orugas · Panza'],
  kitsune: ['Kitsune', 'Zorro · Fuego fatuo · Huellas · Colmillo'],
  saru: ['Saru', 'Casco · Engranes · Estrella · Coraza'],
  ryu: ['Ryu', 'Dragón · Trueno · Nube · Mandíbula · Alas'],
  axolotl: ['Axolotl', 'Laguna · Branquia · Chinampa · Sonrisa'],
  colibri: ['Colibrí', 'Tornasol · Zumbido · Flor · Pico · Plumas'],
  coyote: ['Coyote', 'Aullido · Sigilo · Escudo · Greca'],
  quetzal: ['Quetzal', 'Penacho · Viento · Jade · Obsidiana · Plumaje'],
  jaguar: ['Jaguar', 'Guerrero · Selva · Sol · Zarpas'],
};

if (nuevos) {
  const spots = [[-2.05, -1.35], [0, -1.35], [2.05, -1.35], [-1.05, 1.2], [1.05, 1.2]];
  const countries = [
    { name: 'Japón', ids: JAPAN_MODEL_IDS, group: new THREE.Group(), labels: [] as HTMLElement[] },
    { name: 'México', ids: MEXICO_MODEL_IDS, group: new THREE.Group(), labels: [] as HTMLElement[] },
  ];
  for (const country of countries) {
    scene.add(country.group);
    country.ids.forEach((id, i) => {
      const [x, z] = spots[i];
      place(buildRivalModel(id), x, z, country.group);
      country.labels.push(label('col', `${NUEVOS[id][0]}<br><small>${NUEVOS[id][1]}</small>`, new THREE.Vector3(x, -0.3, z + 0.9)));
    });
  }
  const countryBtn = document.getElementById('country')!;
  countryBtn.hidden = false;
  let shown = new URLSearchParams(window.location.search).get('nuevos') === 'mexico' ? 1 : 0;
  const show = () => {
    countries.forEach((c, i) => {
      c.group.visible = i === shown;
      for (const el of c.labels) el.hidden = i !== shown;
    });
    document.querySelector('header h1')!.textContent = `Robots nuevos de ${countries[shown].name}`;
    countryBtn.textContent = `Ver ${countries[1 - shown].name}`;
  };
  countryBtn.addEventListener('click', () => {
    shown = 1 - shown;
    show();
  });
  show();
  document.title = 'Mini Rumble · Robots nuevos';
} else {
  ROBOT_ORDER.forEach((id, row) => {
    MODEL_VARIANTS.forEach((v, col) => place(buildRobotModel(id, v), (col - 1) * COL, (row - 1) * ROW));
    label('row', ROBOTS[id].name, new THREE.Vector3(-COL * 1.5 - 0.25, 0, (row - 1) * ROW));
  });
  MODEL_VARIANTS.forEach((v, col) => {
    label('col', v === 'b' ? 'B <small>(en el juego)</small>' : v.toUpperCase(), new THREE.Vector3((col - 1) * COL, 0.2, -ROW - 1.05));
  });
}

/** Separa las piezas para verlas una por una. */
let exploded = false;
const OFFSETS: Record<string, [number, number]> = { cuerpo: [0.45, 0], motores: [0, -0.34], 'cuchilla-central': [0, 0.3] };
const splitBtn = document.getElementById('split') as HTMLButtonElement;
splitBtn.hidden = !nuevos;
splitBtn.addEventListener('click', () => {
  exploded = !exploded;
  splitBtn.setAttribute('aria-pressed', String(exploded));
  splitBtn.textContent = exploded ? 'Juntar piezas' : 'Separar piezas';
  for (const it of items) {
    for (const part of it.model.root.children) {
      const [y, z] = OFFSETS[part.name] ?? [0, 0];
      if (OFFSETS[part.name]) part.position.set(0, exploded ? y : 0, exploded ? z : 0);
    }
  }
});

let spinning = true;
let gameView = false;
const spinBtn = document.getElementById('spin')!;
const gameBtn = document.getElementById('game')!;
spinBtn.addEventListener('click', () => {
  spinning = !spinning;
  spinBtn.setAttribute('aria-pressed', String(spinning));
  spinBtn.textContent = spinning ? 'Girando' : 'Quieto';
});
gameBtn.addEventListener('click', () => {
  gameView = !gameView;
  gameBtn.setAttribute('aria-pressed', String(gameView));
});

function resize(): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Cuchillas laterales de los robots del juego (B): guardadas → abajo → sin ellas.
const BLADE_LABELS = ['Sin cuchillas laterales', 'Cuchillas: verticales', 'Cuchillas: abajo'];
let bladeMode = 0;
const bladeBtn = document.getElementById('blades')!;
function showBlades(mode: number): void {
  bladeMode = mode;
  bladeBtn.textContent = BLADE_LABELS[bladeMode];
  items.forEach((it, i) => {
    if (!nuevos && MODEL_VARIANTS[i % MODEL_VARIANTS.length] !== 'b') return;
    if (bladeMode) it.blades ??= it.model.addSideBlades?.();
    if (it.blades) it.blades.root.visible = bladeMode > 0;
  });
}
bladeBtn.addEventListener('click', () => showBlades((bladeMode + 1) % BLADE_LABELS.length));
// Los robots nuevos abren sin ellas, para que se vea bien cada animal.
showBlades(nuevos ? 0 : 1);

let angle = 0.6;
let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (spinning) angle += dt * 0.6;
  draw(now);
  requestAnimationFrame(frame);
}

function draw(now: number): void {
  // Vista del juego: misma inclinación que en la pelea, robots mirando de lado como al empezar.
  const tilt = THREE.MathUtils.degToRad(gameView ? 52 : 38);
  const dist = (nuevos ? 7.3 : 11.5) * Math.max(1, 1.5 / camera.aspect);
  camera.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist);
  camera.lookAt(0, 0, 0.2);
  for (const it of items) {
    it.model.root.rotation.y = gameView && !spinning ? Math.PI / 2 : angle;
    it.model.spinWheels(now / 300);
    it.blades?.update(bladeMode === 2, [], 0.15);
  }
  renderer.render(scene, camera);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  for (const a of anchors) {
    const p = a.pos.clone().project(camera);
    a.el.style.left = `${((p.x + 1) / 2) * w}px`;
    a.el.style.top = `${((1 - p.y) / 2) * h}px`;
  }
}
requestAnimationFrame(frame);

// Para pruebas: fijar el ángulo y dibujar una vez.
(window as unknown as { __galleryPose?: (a: number, game: boolean) => void }).__galleryPose = (a, game) => {
  spinning = false;
  angle = a;
  gameView = game;
  draw(performance.now());
};
