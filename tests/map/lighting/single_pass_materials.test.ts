import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createFanGlareMesh } from '../../../src/game-app/engine/lighting/FanGlare';
import { createParticleMaterial } from '../../../src/game-app/engine/vfx/ParticleMaterial';
import { createSirenGroundWash } from '../../../src/game-app/engine/vfx/SirenVfx';
import { getGlassGlareMaterial } from '../../../src/map/lighting/GlassGlareMesh';
import { getNightGlowMaterial } from '../../../src/map/lighting/NightGlowMesh';
import {
  buildFootprintAoMesh,
  getRooftopShadowMaterial,
  getVegetationShadowMaterial,
  getWorldShadowMaterial,
} from '../../../src/map/lighting/WorldShadowBuilder';

const SQUARE: [number, number][] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

/** 裏・表の順に依らない材質の一覧 */
const SINGLE_PASS: [string, () => THREE.Material][] = [
  ['建物の影', getWorldShadowMaterial],
  ['植物の影', getVegetationShadowMaterial],
  ['屋上の影', getRooftopShadowMaterial],
  [
    '足元の AO 帯',
    () => buildFootprintAoMesh([{ polygon: SQUARE, height: 20 }], () => 0)?.material as THREE.Material,
  ],
  ['窓のグレア', getGlassGlareMaterial],
  ['夜の路面照射', getNightGlowMaterial],
  [
    '扇状のグレア',
    () => createFanGlareMesh(new THREE.BufferGeometry(), 0xffffff, 1).material as THREE.Material,
  ],
  ['サイレンの路面照射', () => createSirenGroundWash().material as THREE.Material],
  ['加算合成の粒子', () => createParticleMaterial(true, { value: 0 })],
];

describe('半透明・両面材質の描画回数（graphics_shadow_and_occlusion.md §2.0）', () => {
  it.each(SINGLE_PASS)('%s は 1 回で描く（Three.js の既定は裏・表の 2 回）', (_name, create) => {
    const material = create();
    expect(material.transparent).toBe(true);
    expect(material.side).toBe(THREE.DoubleSide);
    expect(material.depthWrite).toBe(false);
    expect(material.forceSinglePass).toBe(true);
  });

  it('通常合成の粒子は、重なりの見た目を変えないため 2 回のまま', () => {
    expect(createParticleMaterial(false, { value: 0 }).forceSinglePass).toBe(false);
  });
});
