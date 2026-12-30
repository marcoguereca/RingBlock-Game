import * as THREE from 'three';
import { createRenderer } from '../src/render/renderer';
import { buildLook } from '../src/render/models';
import { BoxBatch } from '../src/render/boxBatch';
import { makeTag } from '../src/render/label';
import type { StationId } from '../src/data/street';
import { stationProp } from '../src/render/stationProps';
import { loadProgress } from '../src/save/progress';
import { fighterBuild, fighterPaint } from '../src/save/roster';
import { browserStorage } from '../src/save/settings';
import logo from '../public/nombre.png';
import { globe, key, signpost, type Id } from './kit';
import { WORLDS } from './mundos';

// Maqueta: un lugar por el que rueda tu robot, con las opciones del menú puestas de otra manera.

const n = Number(document.body.dataset.n);
const NAMES: [string, string][] = [['Modo solitario', 'Modo online'], ['Contra la compu', 'En línea'], ['Entrenar', 'Online'], ['Dojo', 'Arena online']];
let names = Number(sessionStorage.getItem('maqueta.nombres')) || 0;
const nameOf = (id: Id): string =>
  ({ solo: NAMES[names][0], online: NAMES[names][1], torneo: 'Torneo', retos: 'Retos de la semana', referee: 'Reto del día', royale: 'Battle Royale', garaje: 'Taller', config: 'Ajustes' })[id];
const DESC: Record<Id, string> = {
  solo: 'Pelea contra un robot de la computadora.', online: 'Pelea contra otra persona.', torneo: 'Gana en México y Japón y consigue piezas.',
  retos: 'Gana las piezas de esta semana.', referee: 'Una pelea nueva cada día.', royale: 'Cuatro robots en un ring grande.', garaje: 'Arma y pinta tu robot.', config: 'Sonido, controles y tu cuenta.',
};
const INSIDE: Record<Id, [string, string][]> = {
  solo: [['Fácil', 'Para empezar'], ['Normal', 'Te esquiva y te empuja'], ['Difícil', 'No perdona']],
  online: [['Buscar rival', 'Juegas minijuegos mientras llega alguien'], ['Invitar a un amigo', 'Le mandas un enlace'], ['Un amigo aquí', 'Los dos en este teclado']],
  torneo: [['México', 'Cinco rivales'], ['Japón', 'Cinco rivales']],
  retos: [['Reto 1', 'Gana una pieza'], ['Reto 2', 'Gana otra pieza']],
  referee: [['Pelear', 'Y no pierdas tu racha'], ['Récords', 'Los mejores tiempos de hoy']],
  royale: [['Jugar solo', 'Contra tres robots'], ['Con un amigo aquí', 'Contra dos robots']],
  garaje: [['Piezas', 'Carcasa, motores, llantas y cuchillas'], ['Pintura', 'Los colores que has ganado']],
  config: [['Sonido', ''], ['Controles', ''], ['Tu cuenta', '']],
};

document.body.insertAdjacentHTML('afterbegin', `
<canvas aria-label="Maqueta del menú"></canvas><img id="logo" src="${logo}" alt="Mini Rumble">
<nav id="barra" aria-label="Propuestas"><a href="./index.html">Todas</a>${(n >= 7 ? [12, 13, 14, 15, 16, 17] : [1, 2, 3, 4, 5, 6, 7]).map((i) => `<a href="./${i}.html" ${i === n ? 'aria-current="page"' : ''}>${i}</a>`).join('')}
<select id="nombres" aria-label="Nombres de los modos">${NAMES.map(([a, b], i) => `<option value="${i}">${a} / ${b}</option>`).join('')}</select></nav>
<div id="zonas"></div>
<div class="station-card" aria-live="polite"><div><h2 id="station-name"></h2><p id="station-desc"></p></div><button id="station-enter">Entrar</button></div>
<div id="velo" hidden><div class="panel" role="dialog" aria-labelledby="dentro"><h2 id="dentro"></h2><ul></ul><p>En el juego, aquí eliges y empiezas.</p><button>Volver</button></div></div>`);
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const canvas = $<HTMLCanvasElement>('canvas');

// Los carteles se pintan con las letras del juego: primero hay que tenerlas.
await Promise.all([document.fonts.load('800 46px "Rumble Texto"'), document.fonts.load('italic 900 46px "Rumble Titular"')]).catch(() => {});
const w = WORLDS[n - 1]();
const renderer = createRenderer(canvas);
const scene = new THREE.Scene();
scene.background = new THREE.Color(w.sky);
scene.fog = new THREE.Fog(w.sky, ...w.fog);
scene.add(new THREE.HemisphereLight(...w.hemi));
const sun = new THREE.DirectionalLight(...w.sun);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 250);

const land = new BoxBatch();
for (const [k, c] of w.cells) { const [x, z] = k.split(',').map(Number); land.add(0.98, 0.4, 0.98, x, c.y - 0.2, z, c.color); }
const world = new THREE.Group();
world.add(land.build(false));
scene.add(world);
const animate = w.build(world);

for (const s of w.signs ?? []) scene.add(signpost(s));

interface Spot { id: Id; at: [number, number]; y: number; tag: THREE.Vector3; pad: THREE.MeshStandardMaterial; icon?: THREE.Object3D; iconY: number; tags: THREE.Sprite[] }
const spots: Spot[] = w.places.map((p) => {
  const y = w.cells.get(key(...p.at))!.y;
  const pad = new THREE.MeshStandardMaterial({ color: 0xf3ecdc, emissive: 0xffd23f, emissiveIntensity: 0, roughness: 0.7 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), pad);
  plate.position.set(p.at[0], y + 0.05, p.at[1]);
  plate.receiveShadow = true;
  scene.add(plate);
  let icon: THREE.Object3D | undefined;
  if (p.icon) {
    icon = p.id === 'online' ? globe() : stationProp(p.id as StationId);
    icon.getObjectByName('fire-off')?.removeFromParent();
    icon.position.set(p.icon[0], p.icon[1], p.icon[2]);
    icon.scale.setScalar(p.icon[3]);
    scene.add(icon);
  }
  return { id: p.id, at: p.at, y, tag: new THREE.Vector3(...p.tag), pad, icon, iconY: p.icon?.[1] ?? 0, tags: [] };
});
function paintTags(): void {
  for (const s of spots) {
    for (const t of s.tags) { scene.remove(t); t.material.map?.dispose(); t.material.dispose(); }
    s.tags = [makeTag(nameOf(s.id), 0xfffdf7, '#1d2330', 0.5), makeTag(nameOf(s.id), 0xffd23f, '#10131a', 0.62)];
    for (const t of s.tags) { t.position.copy(s.tag); scene.add(t); }
  }
}

const robot = new THREE.Group();
const progress = loadProgress(browserStorage());
const built = buildLook(fighterBuild(progress, 'speedy'), fighterPaint(progress, 'speedy'));
robot.add(built.root);
scene.add(robot);
const first = spots.find((s) => s.id === w.start)!;
const pos = { x: first.at[0], y: first.y, z: first.at[1], angle: 0, wheel: 0 };
let route: [number, number][] = [];
let near: Spot | null = first;
let enterOnArrive: Spot | null = null;

const cellAt = (x: number, z: number) => w.cells.get(key(Math.round(x), Math.round(z)));
const canStep = (from: { y: number }, x: number, z: number) => { const c = cellAt(x, z); return !!c && !c.block && Math.abs(c.y - from.y) <= 0.55; };
function pathTo(tx: number, tz: number): [number, number][] {
  const start = key(Math.round(pos.x), Math.round(pos.z));
  const goal = key(tx, tz);
  const from = new Map<string, string>([[start, '']]);
  for (const queue = [start]; queue.length; ) {
    const k = queue.shift()!;
    if (k === goal) break;
    const [x, z] = k.split(',').map(Number);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = key(x + dx, z + dz);
      if (!from.has(next) && canStep(w.cells.get(k)!, x + dx, z + dz)) { from.set(next, k); queue.push(next); }
    }
  }
  const out: [number, number][] = [];
  if (from.has(goal)) for (let k = goal; k && k !== start; k = from.get(k)!) out.unshift(k.split(',').map(Number) as [number, number]);
  return out;
}

// --- Tarjeta y panel ---
const velo = $('#velo');
function card(): void {
  $('#station-name').textContent = near ? nameOf(near.id) : 'Rueda por aquí';
  $('#station-desc').textContent = near ? DESC[near.id] : matchMedia('(pointer: coarse)').matches ? 'Arrastra el dedo para manejar, o toca un letrero.' : 'Usa las flechas o WASD, o haz clic en un letrero.';
  $('#station-enter').hidden = !near;
}
function enter(): void {
  if (!near) return;
  $('#dentro').textContent = nameOf(near.id);
  $('.panel ul').replaceChildren(...INSIDE[near.id].map(([a, b]) => { const li = document.createElement('li'); li.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; li.append(s); } return li; }));
  velo.hidden = false;
  $('.panel button').focus();
}
function leave(): void { velo.hidden = true; (document.activeElement as HTMLElement)?.blur(); }
$('#station-enter').onclick = enter;
$('.panel button').onclick = leave;
const pick = $<HTMLSelectElement>('#nombres');
pick.value = String(names);
pick.onchange = () => { names = Number(pick.value); sessionStorage.setItem('maqueta.nombres', pick.value); pick.blur(); paintTags(); card(); };
const zoneButtons = (w.zones ?? []).map((z) => {
  const b = document.createElement('button');
  b.textContent = z.name;
  b.onclick = () => { b.blur(); enterOnArrive = null; route = pathTo(...z.at); };
  $('#zonas').append(b);
  return b;
});

// --- Controles: teclado, arrastrar y tocar ---
const held = new Set<string>();
const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', (e) => {
  if (!velo.hidden) { if (e.code === 'Escape') leave(); return; }
  if ((e.target as HTMLElement).closest?.('select, a, button')) return;
  if (DIRS[e.code]) { held.add(e.code); route = []; enterOnArrive = null; e.preventDefault(); }
  else if (['Enter', 'Space', 'KeyF'].includes(e.code)) { e.preventDefault(); enter(); }
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
let drag: { id: number; x: number; y: number; dx: number; dy: number; on: boolean } | null = null;
canvas.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return;
  drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
  if (Math.hypot(drag.dx, drag.dy) > 16) { drag.on = true; route = []; enterOnArrive = null; }
});
canvas.addEventListener('pointercancel', () => (drag = null));
canvas.addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId && !drag.on) tap(e.clientX, e.clientY); drag = null; });
function tap(px: number, py: number): void {
  const p = new THREE.Vector3();
  const d = (x: number, y: number, z: number) => { p.set(x, y, z).project(camera); return p.z > 1 ? 1e9 : Math.hypot(((p.x + 1) / 2) * innerWidth - px, ((1 - p.y) / 2) * innerHeight - py); };
  const sign = (w.signs ?? []).find((s) => d(s.at[0], s.at[1] + 1.2, s.at[2]) < Math.max(48, innerHeight * 0.09));
  if (sign) { enterOnArrive = null; route = pathTo(...sign.to); return; }
  const hit = spots.map((s) => ({ s, d: Math.min(d(s.at[0], s.y, s.at[1]), d(s.tag.x, s.tag.y, s.tag.z), s.icon ? d(s.icon.position.x, s.iconY + 0.6, s.icon.position.z) : 1e9) })).sort((a, b) => a.d - b.d)[0];
  if (hit.d < Math.max(44, innerHeight * 0.08)) {
    if (hit.s === near) return enter();
    enterOnArrive = hit.s;
    route = pathTo(...hit.s.at);
    return;
  }
  let best: [number, number] | null = null;
  let bestD = 60;
  for (const [k, c] of w.cells) { if (c.block) continue; const [x, z] = k.split(',').map(Number); const q = d(x, c.y, z); if (q < bestD) { bestD = q; best = [x, z]; } }
  if (best) { enterOnArrive = null; route = pathTo(...best); }
}

function move(dt: number): void {
  let dx = 0;
  let dz = 0;
  for (const k of held) { dx += DIRS[k][0]; dz += DIRS[k][1]; }
  if (drag?.on) { dx = drag.dx; dz = drag.dy; }
  const len = Math.hypot(dx, dz);
  const step = dt * (route.length ? 8 : 6.5);
  if (len > 0) {
    dx /= len; dz /= len;
    const here = cellAt(pos.x, pos.z)!;
    const nx = pos.x + dx * step;
    const nz = pos.z + dz * step;
    if (canStep(here, nx + Math.sign(dx) * 0.3, pos.z)) pos.x = nx;
    if (canStep(cellAt(pos.x, pos.z)!, pos.x, nz + Math.sign(dz) * 0.3)) pos.z = nz;
  } else if (route.length) {
    let left = step;
    while (left > 0 && route.length) {
      const [tx, tz] = route[0];
      dx = tx - pos.x; dz = tz - pos.z;
      const d = Math.hypot(dx, dz);
      if (d <= left) { pos.x = tx; pos.z = tz; route.shift(); left -= d; }
      else { pos.x += (dx / d) * left; pos.z += (dz / d) * left; left = 0; }
    }
  }
  const goal = dx || dz ? Math.atan2(dx, dz) : 0;
  const diff = Math.atan2(Math.sin(goal - pos.angle), Math.cos(goal - pos.angle));
  pos.angle += diff * Math.min(1, dt * (dx || dz ? 14 : 5));
  if (dx || dz) pos.wheel += dt * 14;
  pos.y += (cellAt(pos.x, pos.z)!.y - pos.y) * Math.min(1, dt * 16);
  const found = spots.find((s) => Math.hypot(s.at[0] - pos.x, s.at[1] - pos.z) < 1) ?? null;
  if (found !== near) { near = found; card(); }
  if (enterOnArrive && !route.length) { if (near === enterOnArrive) enter(); enterOnArrive = null; }
}

const eye = { x: 0, y: 0, z: 0, dist: 0, tilt: 0 };
let ready = false;
function look(dt: number): void {
  const width = innerWidth;
  const height = innerHeight;
  if (camera.userData.size !== `${width}x${height}`) {
    camera.userData.size = `${width}x${height}`;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const v = w.view(pos.x, pos.y, pos.z);
  const k = ready ? Math.min(1, dt * 4) : 1;
  ready = true;
  for (const f of ['x', 'y', 'z', 'dist', 'tilt'] as const) eye[f] += (v[f] - eye[f]) * k;
  const dist = eye.dist * Math.max(1, 1.7 / camera.aspect);
  const a = THREE.MathUtils.degToRad(eye.tilt);
  camera.position.set(eye.x, eye.y + Math.sin(a) * dist, eye.z + Math.cos(a) * dist);
  camera.lookAt(eye.x, eye.y, eye.z);
  sun.target.position.set(eye.x, eye.y, eye.z);
  sun.position.set(eye.x - 9, eye.y + 20, eye.z + 10);
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
let time = 0;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (velo.hidden) move(dt);
  look(dt);
  if (!calm || time < 0.1) animate(time);
  robot.position.set(pos.x, pos.y + 0.1, pos.z);
  robot.rotation.y = pos.angle;
  built.spinWheels(pos.wheel);
  for (const s of spots) {
    const on = s === near;
    s.pad.emissiveIntensity = on ? 0.4 + Math.sin(time * 4) * 0.15 : 0;
    s.tags[0].visible = !on;
    s.tags[1].visible = on;
    if (!s.icon) continue;
    s.icon.position.y = s.iconY + (on && !calm ? Math.abs(Math.sin(time * 3)) * 0.12 : 0);
    const spin = s.icon.getObjectByName('gear');
    if (spin && !calm) spin.rotation.z = time * 0.6;
    const ball = s.icon.getObjectByName('globo');
    if (ball && !calm) ball.rotation.y = time * 0.6;
  }
  w.zones?.forEach((z, i) => zoneButtons[i].classList.toggle('on', z.has(pos.x, pos.z)));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
paintTags(); card(); requestAnimationFrame(frame);
Object.assign(window, { maqueta: { pos, spots, pathTo, go: (id: Id) => { route = pathTo(...spots.find((s) => s.id === id)!.at); return route.length; }, near: () => near?.id, calls: () => renderer.info.render.calls, screen: (x: number, y: number, z: number) => { const p = new THREE.Vector3(x, y, z).project(camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; } } });
