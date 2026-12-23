import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PART_SOURCES, stockBuild, type Build } from '../../src/data/parts';
import { buildLook } from '../../src/render/models';

const PARTS = ['cuerpo', 'motores', 'ruedas', 'cuchilla-central'];

describe('robot armado con piezas', () => {
  it('cada robot completo se arma, con laterales si las trae', () => {
    for (const id of PART_SOURCES) {
      const model = buildLook(stockBuild(id, true));
      for (const name of PARTS) expect(model.root.getObjectByName(name), `${id} ${name}`).toBeTruthy();
    }
  });

  it('mezclando piezas, cada una sale de su robot', () => {
    const build: Build = { carcasa: 'tanuki', motores: 'kitsune', llantas: 'koi', cuchilla: 'titan', laterales: 'ryu' };
    const model = buildLook(build);
    const size = (look: Build, name: string) => new THREE.Box3().setFromObject(buildLook(look).root.getObjectByName(name)!).getSize(new THREE.Vector3()).toArray();
    const mine = (name: string) => new THREE.Box3().setFromObject(model.root.getObjectByName(name)!).getSize(new THREE.Vector3()).toArray();
    expect(mine('cuerpo')).toEqual(size(stockBuild('tanuki'), 'cuerpo'));
    expect(mine('motores')).toEqual(size(stockBuild('kitsune'), 'motores'));
    expect(mine('ruedas')).toEqual(size(stockBuild('koi'), 'ruedas'));
    expect(mine('cuchilla-central')).toEqual(size(stockBuild('titan'), 'cuchilla-central'));
    const blades = model.addSideBlades();
    expect(blades.root.parent).toBe(model.root);
  });

  it('la pintura solo cambia las piezas de Brick, Speedy y Titan', () => {
    const colors = (b: Build, paint: 'original' | 'oro', name: string) => {
      const out: number[] = [];
      buildLook(b, paint).root.getObjectByName(name)!.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m?.color) out.push(m.color.getHex());
      });
      return out;
    };
    const mix: Build = { ...stockBuild('titan'), llantas: 'koi' };
    expect(colors(mix, 'oro', 'cuerpo')).not.toEqual(colors(mix, 'original', 'cuerpo'));
    expect(colors(mix, 'oro', 'ruedas')).toEqual(colors(mix, 'original', 'ruedas'));
  });
});
