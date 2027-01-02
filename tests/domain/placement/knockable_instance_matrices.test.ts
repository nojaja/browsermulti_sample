import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STAND_SIGN_COLORS } from '../../../src/domain/placement/streetDressing';
import { createKnockableProp } from '../../../src/domain/props/knockableProps';
import { KnockablePropRenderer } from '../../../src/game-app/engine/world/KnockablePropRenderer';
import { countDispose } from '../../helpers/rendering/engineRenderFixture';

describe('吹き飛ばせる配置物の行列と色', () => {
  /**
   * 1 種類のメッシュ
   * @param r 描画
   * @param kind 種類
   * @returns メッシュ
   */
  function meshOf(r: KnockablePropRenderer, kind: string): THREE.InstancedMesh {
    const mesh = r.group.children.find((m) => m.name === `knockable_${kind}`);
    if (!mesh) throw new Error(`${kind} が無い`);
    return mesh as THREE.InstancedMesh;
  }

  it('倒れた配置物は、向きの方向へ倒して厚みの半分だけ持ち上げる', () => {
    const p = createKnockableProp(0, 'barricade', 10, 20, 0.4, { length: 0.9, width: 2.4 });
    Object.assign(p, { tilt: 0.5, lift: 0.3 });
    const r = new KnockablePropRenderer([p], (x, y) => x + y);
    const m = new THREE.Matrix4();
    meshOf(r, 'barricade').getMatrixAt(0, m);
    const pos = new THREE.Vector3().setFromMatrixPosition(m);
    expect(pos.x).toBeCloseTo(10, 5);
    expect(pos.y).toBeCloseTo(30.3 + 0.45 * Math.sin(0.5), 5);
    expect(pos.z).toBeCloseTo(20, 5);
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const z = new THREE.Vector3();
    m.extractBasis(x, y, z);
    expect([x.length(), y.length(), z.length()].map((v) => Number(v.toFixed(5)))).toEqual([2, 1, 2]);
    // 立っていた軸は、向き 0.4 の方向へ 0.5 ラジアン倒れる
    expect(y.x).toBeCloseTo(Math.sin(0.5) * Math.cos(0.4), 5);
    expect(y.y).toBeCloseTo(Math.cos(0.5), 5);
    expect(y.z).toBeCloseTo(Math.sin(0.5) * Math.sin(0.4), 5);
  });

  it('色を付けるのはスタンド看板だけで、毎フレーム書き換える行列にし、画面外の判定で隠さない', () => {
    const r = new KnockablePropRenderer(
      [
        createKnockableProp(0, 'cone', 0, 0, 0, undefined, 1),
        createKnockableProp(1, 'standSign', 0, 0, 0, undefined, 1),
      ],
      () => 0,
    );
    expect(r.group.name).toBe('knockableProps');
    expect(r.group.children).toHaveLength(2);
    const c = new THREE.Color();
    meshOf(r, 'cone').getColorAt(0, c);
    expect(c.getHex()).toBe(0xffffff);
    meshOf(r, 'standSign').getColorAt(0, c);
    expect(c.getHex()).toBe(STAND_SIGN_COLORS[1]);
    expect(meshOf(r, 'cone').frustumCulled).toBe(false);
    expect(meshOf(r, 'cone').instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
  });

  it('同じ数の新しい一覧へ替わったら全部書き直し、数が違う一覧は使わない', () => {
    /**
     * コーン 1 つの一覧
     * @param x X
     * @returns 一覧
     */
    const list = (x: number) => [createKnockableProp(0, 'cone', x, 0, 0)];
    const first = list(1);
    const r = new KnockablePropRenderer(first, () => 0);
    const m = new THREE.Matrix4();
    /**
     * 描いている X
     * @returns X
     */
    const drawnX = () => {
      meshOf(r, 'cone').getMatrixAt(0, m);
      return m.elements[12];
    };
    first[0].x = 5;
    r.update(first);
    expect(drawnX()).toBe(1);
    r.update([...list(7), ...list(8)]);
    expect(drawnX()).toBe(1);
    const next = list(9);
    next[0].dirty = false;
    r.update(next);
    expect(drawnX()).toBe(9);
    expect(next[0].dirty).toBe(false);
  });

  it('破棄で形とインスタンスの領域を解放し、空にする', () => {
    const r = new KnockablePropRenderer([createKnockableProp(0, 'cone', 0, 0, 0)], () => 0);
    const mesh = meshOf(r, 'cone');
    const counts = [countDispose(mesh.geometry), countDispose(mesh)];
    r.dispose();
    r.dispose();
    expect(counts.map((c) => c())).toEqual([1, 1]);
    expect(r.group.children).toEqual([]);
  });
});
