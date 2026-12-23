import * as THREE from 'three';

// Mar de bloques al estilo de los grabados japoneses antiguos: columnas añil que suben y bajan en
// escalones, crestas de espuma color papel, rocas y un torii rojo sobre el agua. Solo decoración:
// no depende de las reglas.

/** Colores del agua, de lo más hondo a la cresta. `glow` = brilla sola (lava). */
export interface WaterPalette {
  deep: number;
  mid: number;
  light: number;
  pale: number;
  foam: number;
  glow?: boolean;
  /** Qué tan alto suben las olas (1 = mar). */
  waves?: number;
}

export const WATER: Record<'mar' | 'estanque' | 'lava' | 'termal' | 'canal', WaterPalette> = {
  // Canal de las trajineras: verde claro y manso.
  canal: { deep: 0x1d5348, mid: 0x2a6b58, light: 0x3f8f7a, pale: 0x6fb59a, foam: 0xd6efd8, waves: 0.3 },
  // Aguas termales del monte nevado: turquesa lechoso y tranquilo.
  termal: { deep: 0x2f7f86, mid: 0x3f9ca0, light: 0x5cbcbc, pale: 0x8fd6d0, foam: 0xeaf8f6, waves: 0.35 },
  // Añil profundo y espuma blanca fría (la orilla del ring es crema).
  mar: { deep: 0x14284f, mid: 0x24467a, light: 0x4f79a8, pale: 0x7fa3c4, foam: 0xeaf1f2 },
  // Estanque verde del bosque de bambú: casi quieto.
  estanque: { deep: 0x12302a, mid: 0x1d4a3c, light: 0x2f6b52, pale: 0x5f9a77, foam: 0xcfe3c4, waves: 0.45 },
  // Mar de lava del volcán: costra oscura y crestas que brillan.
  lava: { deep: 0x1c0704, mid: 0x380e06, light: 0x7a2008, pale: 0xc8420c, foam: 0xff8a2a, glow: true, waves: 0.55 },
};

const PALETTE = {
  rock: 0x4a4640,
  rockTop: 0x6b8a4e, // musgo
  torii: 0xc8352b, // bermellón
  toriiDark: 0x2a2320,
};

const STEP = 0.2; // las olas suben en escalones, como bloques

export class SeaView {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh;
  private readonly cells: { x: number; z: number; d: number }[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly mist: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
  private frozen = false;
  private time = 0;
  private readonly cols = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  private waves = 1;
  private readonly floor: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly litMat: THREE.MeshStandardMaterial;
  private readonly glowMat = new THREE.MeshBasicMaterial();
  /** Rocas, torii y neblina: solo en el mar con torii. */
  readonly decor = new THREE.Group();

  constructor(private readonly waterY: number, holeHalf: number, radius = 26) {
    this.group.name = 'sea';
    for (let z = -radius; z <= radius; z++) {
      for (let x = -radius; x <= radius; x++) {
        const d = Math.hypot(x, z);
        if (d > radius) continue;
        if (Math.abs(x) < holeHalf && Math.abs(z) < holeHalf) continue; // debajo del pedestal
        this.cells.push({ x, z, d });
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, -0.5, 0); // el origen en la cara de arriba: se escala hacia abajo
    const mat = (this.litMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }));
    this.mesh = new THREE.InstancedMesh(geo, mat, this.cells.length);
    this.mesh.receiveShadow = true;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.mesh);

    // Fondo añil oscuro para que no se vean huecos entre columnas.
    const floor = (this.floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial()));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = waterY - 1.4;
    this.group.add(floor, this.decor);
    this.setPalette(WATER.mar);

    this.addRocks();
    this.addTorii(-7.5, -7);
    this.addMist();
    this.update(0);
  }

  /** Cambia el agua de color (mar, estanque o lava). */
  setPalette(p: WaterPalette): void {
    [p.deep, p.mid, p.light, p.pale, p.foam].forEach((c, i) => this.cols[i].set(c));
    this.waves = p.waves ?? 1;
    this.floor.material.color.set(p.deep);
    this.mesh.material = p.glow ? this.glowMat : this.litMat;
  }

  setFrozen(frozen: boolean): void {
    this.frozen = frozen;
  }

  update(dt: number): void {
    if (!this.frozen) this.time += dt;
    const t = this.time;
    for (let i = 0; i < this.cells.length; i++) {
      const { x, z, d } = this.cells[i];
      // Franjas de olas paralelas: valle ancho y tranquilo, cresta angosta con espuma.
      const along = x * 0.82 + z * 0.57; // dirección del oleaje (diagonal)
      const across = -x * 0.57 + z * 0.82;
      const phase = along * 0.55 - t * 1.2 + Math.sin(across * 0.35 + t * 0.4) * 0.9;
      const crest = Math.pow((Math.sin(phase) + 1) / 2, 9); // 0 casi siempre, 1 en la cresta
      const ripple = Math.sin(across * 0.9 + t * 1.6) * Math.sin(along * 0.7 - t) * 0.06;
      // Cerca del ring el agua es más calmada.
      const calm = THREE.MathUtils.smoothstep(d, 4, 9);
      const raw = (crest * 0.6 + ripple) * (0.3 + 0.7 * calm) * this.waves;
      const h = Math.round(raw / STEP) * STEP;
      this.dummy.position.set(x, this.waterY + h, z);
      this.dummy.scale.set(1, 1.4 + h, 1);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);

      // Los umbrales se escalan con la altura de las olas: el estanque tranquilo también tiene espuma.
      const k = raw / this.waves;
      const [deep, mid, light, pale, foam] = this.cols;
      if (k > 0.5) this.color.copy(foam);
      else if (k > 0.3) this.color.copy(pale);
      else if (k > 0.12) this.color.copy(light);
      else if (k > 0.03) this.color.copy(mid);
      else this.color.copy(deep);
      this.mesh.setColorAt(i, this.color);
    }
    for (const m of this.mist) m.mesh.position.x = m.baseX + Math.sin(t * m.speed) * 1.2;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private addRocks(): void {
    const rock = new THREE.MeshStandardMaterial({ color: PALETTE.rock, roughness: 0.9 });
    const moss = new THREE.MeshStandardMaterial({ color: PALETTE.rockTop, roughness: 0.9 });
    const rocks: [number, number, number][] = [
      [11, -7, 1.1],
      [-12, 4, 0.9],
      [9, 8, 0.8],
      [-6, -11, 0.7],
    ];
    for (const [x, z, s] of rocks) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s * 1.4, s * 1.4), rock);
      base.position.set(x, this.waterY + s * 0.3, z);
      base.castShadow = true;
      base.receiveShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(s * 1.1, s * 0.5, s * 0.9), moss);
      top.position.set(x - s * 0.1, this.waterY + s * 1.15, z + s * 0.05);
      top.castShadow = true;
      this.decor.add(base, top);
    }
  }

  /** Franjas de neblina color papel (kasumi), con las puntas escalonadas como bloques. */
  private addMist(): void {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf1e7d0, roughness: 1, transparent: true, opacity: 0.92 });
    const bands: [number, number, number, number, number][] = [
      // x, y sobre el agua, z, largo, velocidad
      [-8, 4.2, -10, 12, 0.13],
      [11, 3.4, -4, 9, 0.17],
      [-12, 2.6, 7, 10, 0.11],
    ];
    for (const [x, y, z, len, speed] of bands) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 1.6), mat);
      const tipA = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 1), mat);
      const tipB = tipA.clone();
      tipA.position.x = -len / 2 - 0.6;
      tipB.position.x = len / 2 + 0.6;
      g.add(body, tipA, tipB);
      g.position.set(x, this.waterY + y, z);
      this.decor.add(g);
      this.mist.push({ mesh: g, baseX: x, speed });
    }
  }

  /** Torii de bloques plantado en el agua. */
  private addTorii(x: number, z: number): void {
    const red = new THREE.MeshStandardMaterial({ color: PALETTE.torii, roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: PALETTE.toriiDark, roughness: 0.7 });
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number, px: number, py: number, pz: number, m: THREE.Material) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(px, py, pz);
      b.castShadow = true;
      g.add(b);
    };
    const H = 4.2;
    box(0.5, H, 0.5, -1.5, H / 2, 0, red); // pilares
    box(0.5, H, 0.5, 1.5, H / 2, 0, red);
    box(0.7, 0.5, 0.7, -1.5, 0.25, 0, dark); // bases
    box(0.7, 0.5, 0.7, 1.5, 0.25, 0, dark);
    box(4.2, 0.35, 0.45, 0, H - 1, 0, red); // nuki (travesaño bajo)
    box(0.4, 0.7, 0.4, 0, H - 0.5, 0, red); // poste central
    box(5, 0.45, 0.6, 0, H, 0, red); // kasagi
    box(5.4, 0.25, 0.7, 0, H + 0.33, 0, dark); // tapa negra
    box(0.6, 0.25, 0.7, -2.6, H + 0.5, 0, dark); // puntas levantadas
    box(0.6, 0.25, 0.7, 2.6, H + 0.5, 0, dark);
    g.position.set(x, this.waterY - 0.3, z);
    g.rotation.y = 0.15;
    g.scale.setScalar(0.75);
    this.decor.add(g);
  }
}
