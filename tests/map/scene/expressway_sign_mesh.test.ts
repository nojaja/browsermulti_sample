import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ExpresswaySign, ExpresswaySignKind } from '../../../src/domain/road/expressway';
import { buildExpresswaySignsGroup } from '../../../src/map/roads/ExpresswaySignMesh';

/** 箱 1 つの頂点数（側面 4 枚と上面を三角形 2 つずつ） */
const BOX_VERTICES = 30;

/**
 * (10, 20)、標高 12m に立つ標識
 * @param kind 種類
 * @param facing 正面の向き
 * @param name 出入口の名前
 * @returns 標識
 */
function signOf(kind: ExpresswaySignKind, facing = 0, name = ''): ExpresswaySign {
  return { kind, x: 10, y: 20, z: 12, facing, name };
}

/**
 * 標識を 1 本だけ組み立てる
 * @param sign 標識
 * @returns 骨組みと表示面
 */
function build(sign: ExpresswaySign): { frame: THREE.Mesh; face: THREE.InstancedMesh } {
  const [frame, face] = (buildExpresswaySignsGroup([sign]) as THREE.Group).children;
  return { frame: frame as THREE.Mesh, face: face as THREE.InstancedMesh };
}

/**
 * 骨組みを箱ごとの範囲で読む
 * @param frame 骨組み
 * @returns 箱ごとの [X 始, X 終, Y 始, Y 終, 下端, 上端]（1mm 単位に丸める）
 */
function boxesOf(frame: THREE.Mesh): number[][] {
  const pos = frame.geometry.getAttribute('position');
  return Array.from({ length: pos.count / BOX_VERTICES }, (_, i) => {
    const box = new THREE.Box3();
    for (let v = i * BOX_VERTICES; v < (i + 1) * BOX_VERTICES; v++) {
      box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, v));
    }
    const { min, max } = box;
    return [min.x, max.x, min.z, max.z, min.y, max.y].map((n) => Math.round(n * 1000) / 1000);
  });
}

/**
 * 表示面の中心
 * @param face 表示面
 * @returns [X, Y, 高さ]（1mm 単位に丸める）
 */
function centerOf(face: THREE.InstancedMesh): number[] {
  const matrix = new THREE.Matrix4();
  face.getMatrixAt(0, matrix);
  const { x, y, z } = new THREE.Vector3().setFromMatrixPosition(matrix);
  return [x, z, y].map((n) => Math.round(n * 1000) / 1000);
}

/**
 * 呼び出しと代入を記録する 2D コンテキストの偽物
 * @param calls 記録先
 * @returns 偽のコンテキスト
 */
function recorder(calls: string[]): object {
  /**
   * 数値を 0.01px 単位にそろえて文字にする
   * @param v 値
   * @returns 文字
   */
  const show = (v: unknown): string => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v));
  return new Proxy(
    {},
    {
      /**
       * メソッド呼び出しを記録する関数を返す
       * @param _t 対象
       * @param key メソッド名
       * @returns 記録する関数
       */
      get:
        (_t, key: string) =>
        (...args: unknown[]) =>
          calls.push(`${key}(${args.map(show).join(', ')})`),
      /**
       * 代入を記録する
       * @param _t 対象
       * @param key プロパティ名
       * @param value 値
       * @returns 常に成功
       */
      set: (_t, key: string, value: unknown) => calls.push(`${key} = ${show(value)}`) > 0,
    },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('高速道路の標識の骨組み', () => {
  it('出口の案内は、板の上端まで届く柱から 2 本の腕で車線の上へ 2.4m 張り出す', () => {
    const { frame, face } = build(signOf('exit', 0, '骨組み'));
    expect(boxesOf(frame)).toEqual([
      [9.91, 10.09, 19.91, 20.09, 12, 18.75],
      [9.937, 10.063, 17.6, 20, 17.385, 17.565],
      [9.937, 10.063, 17.6, 20, 18.235, 18.415],
      [10.11, 10.17, 15.9, 19.3, 17.05, 18.75],
    ]);
    expect(centerOf(face)).toEqual([10.18, 17.6, 17.9]);
  });

  it('向きを変えると、張り出す側と板の位置も一緒に回る', () => {
    const { frame, face } = build(signOf('exit', Math.PI / 2, '骨組み'));
    expect(boxesOf(frame).slice(1)).toEqual([
      [10, 12.4, 19.937, 20.063, 17.385, 17.565],
      [10, 12.4, 19.937, 20.063, 18.235, 18.415],
      [10.7, 14.1, 20.11, 20.17, 17.05, 18.75],
    ]);
    expect(centerOf(face)).toEqual([12.4, 20.18, 17.9]);
  });

  it.each<[ExpresswaySignKind, number, number, number]>([
    ['entrance', 15.2, 1.1, 0.65],
    ['motor_only', 14.7, 0.354, 0.354],
    ['speed_limit', 14.7, 0.354, 0.354],
  ])('%s は腕を付けず、柱の上端を中心に板を付ける（丸い標識は円に収まる四角）', (kind, top, halfW, halfH) => {
    const { frame, face } = build(signOf(kind));
    const [pole, panel, ...rest] = boxesOf(frame);
    expect(rest).toEqual([]);
    expect(pole).toEqual([9.91, 10.09, 19.91, 20.09, 12, top]);
    const expected = [10.11, 10.17, 20 - halfW, 20 + halfW, top - halfH, top + halfH];
    for (const [i, v] of panel.entries()) expect(v).toBeCloseTo(expected[i], 3);
    expect(centerOf(face)).toEqual([10.18, 20, top]);
  });
});

describe('高速道路の標識の表示面', () => {
  it.each<[ExpresswaySignKind, number[], number[], number, string?]>([
    ['exit', [3.4, 1.7], [326, 163], 0],
    ['entrance', [2.2, 1.3], [211, 125], 0],
    ['exit', [3.4, 1.7], [326, 163], 0, '名前なし'],
    ['motor_only', [1, 1], [96, 96], 0.2],
    ['speed_limit', [1, 1], [96, 96], 0.2],
  ])('%s の面の大きさ・画素数・絵', (kind, size, pixels, alphaTest, label) => {
    const calls: string[] = [];
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => recorder(calls)) };
    vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });
    const { face } = build(signOf(kind, 0, label ? '' : '絵の確認'));
    face.geometry.computeBoundingBox();
    const { x, y } = (face.geometry.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    expect([x, y].map((v) => Math.round(v * 1000) / 1000)).toEqual(size);
    expect([canvas.width, canvas.height]).toEqual(pixels);
    const material = face.material as THREE.MeshLambertMaterial;
    expect([material.alphaTest, material.side]).toEqual([alphaTest, THREE.FrontSide]);
    expect(calls).toMatchSnapshot();
  });
});
