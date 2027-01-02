import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { computeSunLightPosition } from '../../../src/domain/placement/projectedShadow';
import { addPreviewLights, PREVIEW_SUN_DISTANCE } from '../../../src/map/preview/PreviewLights';

// 実ゲームプレビューとマップエディタの 3D 簡易プレビューで、同じライト（影と同じ北西向きの太陽光）を使う
describe('addPreviewLights（プレビュー共通のライト）', () => {
  it('半球光と、投影影と同じ向きの太陽光を 1 つずつ加える', () => {
    const scene = new THREE.Scene();
    const added = addPreviewLights(scene);
    const hemi = scene.children.filter((o) => (o as THREE.HemisphereLight).isHemisphereLight);
    const sun = scene.children.filter((o) => (o as THREE.DirectionalLight).isDirectionalLight);
    expect(hemi).toHaveLength(1);
    expect(sun).toHaveLength(1);
    expect([added.hemi, added.sun]).toEqual([hemi[0], sun[0]]);
    const p = computeSunLightPosition(PREVIEW_SUN_DISTANCE);
    expect(sun[0].position.toArray()).toEqual([p.x, p.y, p.z]);
  });
});
