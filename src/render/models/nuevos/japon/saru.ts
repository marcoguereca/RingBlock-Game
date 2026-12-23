import * as THREE from 'three';
import { boxMaker, std } from '../../kit';
import { glowing } from '../../parts';
import { blade, cyl, dark, metal, plate, sensors, shell, wheels, type NewKit } from '../shared';

// Saru: el samurái (pedido de Marco), con armadura laqueada en rojo y negro y media luna de oro.

const C = { red: 0xb3201f, black: 0x1a181d, gold: 0xe8b83c, white: 0xf2ece0 };

const lacquer = (color: number) => std(color, { metalness: 0.35, roughness: 0.28 });

export const saruKit: NewKit = {
  body() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const red = lacquer(C.red);
    const black = lacquer(C.black);
    const gold = metal(C.gold);
    const white = std(C.white);
    shell(g, red, black);
    box(0.34, 0.11, 0.022, black, 0, 0.175, 0.158); // careta
    for (const s of [-1, 1]) box(0.1, 0.022, 0.008, white, s * 0.052, 0.195, 0.172).rotation.z = -s * 0.22; // bigote
    for (const y of [0.145, 0.163]) box(0.16, 0.008, 0.008, gold, 0, y, 0.172);
    sensors(g);
    // Media luna del casco.
    box(0.08, 0.07, 0.045, red, 0, 0.38, 0.09);
    plate(g, gold, [[-0.21, 0.6], [-0.18, 0.49], [-0.1, 0.415], [0, 0.39], [0.1, 0.415], [0.18, 0.49], [0.21, 0.6], [0.125, 0.51], [0.065, 0.465], [0, 0.45], [-0.065, 0.465], [-0.125, 0.51]], 0.028, 'xy', 0.09);
    // Hombreras de placas con sus cordones dorados.
    for (const s of [-1, 1]) {
      box(0.024, 0.13, 0.32, black, s * 0.322, 0.275, -0.03);
      for (const y of [0.245, 0.275, 0.305]) box(0.008, 0.012, 0.32, y === 0.275 ? red : gold, s * 0.337, y, -0.03);
    }
    for (const z of [-0.2, -0.11, -0.02]) box(0.5, 0.008, 0.022, red, 0, 0.349, z); // lomo por placas
    return g;
  },
  motors() {
    const g = new THREE.Group();
    const box = boxMaker(g);
    const black = dark();
    const gold = metal(C.gold);
    for (const s of [-1, 1]) {
      box(0.14, 0.1, 0.1, black, s * 0.13, 0.13, -0.355);
      cyl(g, gold, 0.058, 0.028, 'z', [s * 0.13, 0.13, -0.418], 8);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        box(0.026, 0.026, 0.028, gold, s * 0.13 + Math.cos(a) * 0.065, 0.13 + Math.sin(a) * 0.065, -0.418).rotation.z = a;
      }
    }
    return g;
  },
  wheels() {
    const gold = metal(C.gold);
    return wheels(std(C.red, { flatShading: true }), (g) => {
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        boxMaker(g)(0.096, 0.028, 0.036, gold, 0, Math.sin(a) * 0.105, Math.cos(a) * 0.105).rotation.x = -a;
      }
    });
  },
  centerBlade() {
    const g = new THREE.Group();
    const black = glowing(metal(C.black), 0.5);
    blade(g, black, metal(C.gold), 0.15);
    const red = lacquer(C.red);
    for (const s of [-1, 1]) boxMaker(g)(0.15, 0.11, 0.022, red, s * 0.18, 0.095, 0.395).rotation.x = -0.71;
    return g;
  },
};
