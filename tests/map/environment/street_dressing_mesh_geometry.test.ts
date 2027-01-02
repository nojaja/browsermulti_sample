import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  boxCorners,
  buildAwningAndPoleMesh,
  buildFlagClothMesh,
  createFlagClothGeometry,
  flagShadowCasters,
  getFlagClothMaterial,
  pushAwning,
  pushBox,
  pushFlagPole,
  pushTactile,
  type Sink,
} from '../../../src/map/environment/StreetDressingMesh';

const flag = { x: 12, y: 9, z: 5, angle: Math.PI / 2, color: -1 };

/**
 * @param numbers 検証する座標または色
 * @returns BufferAttribute と同じ 32 ビット精度の配列
 */
function floats(numbers: number[]): number[] {
  return Array.from(new Float32Array(numbers));
}

describe('通りに面する設備の頂点', () => {
  it('斜め向きの直方体は長辺・短辺に沿い、底面は描かない', () => {
    const box = { x: 10, y: 20, z0: 4, z1: 8, angle: Math.atan2(3, 4), length: 10, width: 5 };
    const corners = boxCorners(box).flat();
    expect(floats(corners)).toEqual([7.5, 15, 15.5, 21, 12.5, 25, 4.5, 19]);
    const sink: Sink = { pos: [], col: [] };
    pushBox(sink, box, new THREE.Color(0, 1, 0));
    expect(sink.pos).toHaveLength(90);
    expect(floats(sink.pos.slice(0, 18))).toEqual([
      7.5, 4, 15, 15.5, 4, 21, 15.5, 8, 21, 7.5, 4, 15, 15.5, 8, 21, 7.5, 8, 15,
    ]);
    expect(floats(sink.pos.slice(-9))).toEqual([7.5, 8, 15, 12.5, 8, 25, 4.5, 8, 19]);
    expect(sink.col.slice(-3)).toEqual([0, 1, 0]);
  });

  it('点字ブロックの4隅はスロープ上の個別の標高に沿い、単独で描画できる', () => {
    const tile = { kind: 'dot', x: 8, y: 13, z: 7, angle: Math.PI / 2, length: 4, width: 2 } as const;
    const sink: Sink = { pos: [], col: [] };
    pushTactile(sink, { ...tile, zCorners: [0, 2, 3, 5] });
    expect(sink.pos).toEqual([9, 0, 11, 9, 2, 15, 7, 3, 15, 9, 0, 11, 7, 3, 15, 7, 5, 11]);
    expect(sink.col.slice(0, 3)).toEqual([0.98, 0.83, 0.2]);
    const mesh = buildAwningAndPoleMesh([], [], [{ ...tile, kind: 'line' }]);
    expect(mesh?.name).toBe('sidewalkTactile');
    expect(Array.from(mesh?.geometry.getAttribute('position').array ?? [])).toEqual([
      9, 7, 11, 9, 7, 15, 7, 7, 15, 9, 7, 11, 7, 7, 15, 7, 7, 11,
    ]);
    expect(Array.from(mesh?.geometry.getAttribute('color').array ?? []).slice(0, 3)).toEqual(
      floats([0.93, 0.74, 0.08]),
    );
  });

  it('回転した日除けは壁から外に下がり、細幅でも垂れ幕を1枚描く', () => {
    const sink: Sink = { pos: [], col: [] };
    pushAwning(sink, {
      x: 10,
      y: 20,
      angle: Math.PI / 2,
      width: 0.2,
      depth: 3,
      zTop: 8,
      zBottom: 5,
      groundZ: 2,
      color: -1,
      striped: true,
    });
    expect(sink.pos).toHaveLength(36);
    expect(floats(sink.pos.slice(0, 9))).toEqual(floats([10.1, 8, 20, 9.9, 8, 20, 9.9, 5.28, 23]));
    expect(floats(sink.pos.slice(-9))).toEqual(floats([10.1, 5.28, 23, 9.9, 5, 23, 10.1, 5, 23]));
    expect(sink.col.slice(0, 3)).toEqual(sink.col.slice(-3));
  });

  it('入口だけのチャンクにも枠と左右のガラスを描き、壁との奥行き差を保つ', () => {
    const entrance = { x: 10, y: 21, width: 4, floorZ: 3, angle: Math.PI / 2, spawnX: 10, spawnY: 22 };
    expect(buildAwningAndPoleMesh([], [])).toBeNull();
    const mesh = buildAwningAndPoleMesh([], [], [], [entrance]);
    expect(mesh?.name).toBe('streetAwnings');
    const coords = Array.from(mesh?.geometry.getAttribute('position').array ?? []);
    expect(coords).toHaveLength(54);
    expect(coords.slice(0, 9)).toEqual(floats([12, 3, 21.04, 8, 3, 21.04, 8, 5.2, 21.04]));
    expect(coords.slice(18, 27)).toEqual(floats([11.92, 3.02, 21.05, 10.04, 3.02, 21.05, 10.04, 5.12, 21.05]));
    expect(coords.slice(36, 45)).toEqual(floats([9.96, 3.02, 21.05, 8.08, 3.02, 21.05, 8.08, 5.12, 21.05]));
    const colors = mesh?.geometry.getAttribute('color');
    expect(colors?.getY(0)).toBeGreaterThan(colors?.getY(6) ?? Infinity);
    expect(colors?.getZ(6)).toBe(colors?.getZ(12));
  });
});

describe('のぼり旗の描画と影', () => {
  it('竿の4面は足元から同じ高さに伸び、旗布の影は向きと高さを反映する', () => {
    const sink: Sink = { pos: [], col: [] };
    pushFlagPole(sink, flag);
    expect(sink.pos).toHaveLength(72);
    expect(floats(sink.pos.slice(0, 9))).toEqual(floats([11.975, 5, 8.975, 12.025, 5, 8.975, 12.025, 8, 8.975]));
    const [pole, cloth] = flagShadowCasters(flag);
    expect(pole).toEqual({
      height: 3,
      polygon: [
        [11.975, 8.975],
        [12.025, 8.975],
        [12.025, 9.025],
        [11.975, 9.025],
      ],
    });
    expect(cloth).toEqual({
      height: 2.9,
      baseHeight: 1,
      polygon: [
        [12.03, 9],
        [12.03, 9.6],
        [11.97, 9.6],
        [11.97, 9],
      ],
    });
  });

  it('風揺れの重みは布の端と裾で大きくなり、各旗は足元と外向きを維持する', () => {
    const geometry = createFlagClothGeometry();
    const shellT = geometry.getAttribute('aShellT');
    expect(shellT.count).toBe(12);
    expect([shellT.getX(0), shellT.getX(1), shellT.getX(2), shellT.getX(9), shellT.getX(11)]).toEqual([
      expect.closeTo(0),
      expect.closeTo(0.4),
      expect.closeTo(0.8),
      expect.closeTo(0.4),
      expect.closeTo(1),
    ]);
    const wind = { value: 1 };
    const first = buildFlagClothMesh([flag], wind);
    const next = buildFlagClothMesh(
      [
        { ...flag, color: 0 },
        { ...flag, angle: 0, x: 3 },
      ],
      wind,
    );
    expect(first?.material).toBe(next?.material);
    expect(first?.material).not.toBe(getFlagClothMaterial({ value: 1 }));
    expect(first?.instanceColor?.array.slice(0, 3)).toEqual(next?.instanceColor?.array.slice(0, 3));
    const transform = new THREE.Matrix4();
    first?.getMatrixAt(0, transform);
    expect(new THREE.Vector3(1, 0, 0).applyMatrix4(transform).toArray()).toEqual([12, 5, 10]);
    expect(next?.count).toBe(2);
    expect(next?.boundingSphere).toBeInstanceOf(THREE.Sphere);
  });
});
