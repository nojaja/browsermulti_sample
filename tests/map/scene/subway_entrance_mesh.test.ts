import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SubwayEntrance } from '../../../src/domain/placement/subwayEntrances';
import { buildSubwayEntrancesGroup } from '../../../src/map/buildings/SubwayEntranceMesh';

/** 箱 1 つの頂点数（側面 4 枚と上面を三角形 2 つずつ） */
const BOX_VERTICES = 30;

/**
 * 原点にあり、東を向いた出入口
 * @param extra 上書きする項目
 * @returns 出入口
 */
function entrance(extra: Partial<SubwayEntrance> = {}): SubwayEntrance {
  return { x: 0, y: 0, z: 1, footZ: 0.5, angle: 0, stationName: '試験', ...extra };
}

/**
 * 出入口のグループを作る
 * @param entrances 出入口
 * @returns 本体と案内板
 */
function build(...entrances: SubwayEntrance[]): { body: THREE.Mesh; signs: THREE.InstancedMesh[] } {
  const group = buildSubwayEntrancesGroup(entrances) as THREE.Group;
  const [body, ...signs] = group.children;
  return { body: body as THREE.Mesh, signs: signs as THREE.InstancedMesh[] };
}

/**
 * 本体を箱ごとに分け、範囲と色を読む
 * @param body 本体のメッシュ
 * @returns 箱ごとの [X 始, X 終, Y 始, Y 終, 下端, 上端] と色
 */
function boxesOf(body: THREE.Mesh): Array<{ range: number[]; color: THREE.Color }> {
  const [pos, col] = [body.geometry.getAttribute('position'), body.geometry.getAttribute('color')];
  return Array.from({ length: pos.count / BOX_VERTICES }, (_, i) => {
    const box = new THREE.Box3();
    for (let v = i * BOX_VERTICES; v < (i + 1) * BOX_VERTICES; v++) {
      box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, v));
    }
    const { min, max } = box;
    const range = [min.x, max.x, min.z, max.z, min.y, max.y].map((v) => Math.round(v * 1000) / 1000);
    return { range, color: new THREE.Color().fromBufferAttribute(col, i * BOX_VERTICES) };
  });
}

/**
 * 色の差（成分ごとの最大）
 * @param a 色
 * @param b 色
 * @returns 差
 */
function colorGap(a: THREE.Color, b: THREE.Color): number {
  return Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('地下鉄の出入口の本体', () => {
  const boxes = boxesOf(build(entrance()).body);

  it('腰壁・手すり・柱 3 本を両側に、奥の壁を基礎の深さから立てる', () => {
    expect(boxes).toHaveLength(37);
    expect(boxes.slice(0, 11).map((b) => b.range)).toEqual([
      [-3.2, 3.2, -1.3, -1.1, 0.2, 2.1],
      [0.2, 3.2, -1.24, -1.16, 2.1, 2.16],
      [-3.16, -3.04, -1.26, -1.14, 2.1, 3.58],
      [-1.56, -1.44, -1.26, -1.14, 2.1, 3.58],
      [0.04, 0.16, -1.26, -1.14, 2.1, 3.58],
      [-3.2, 3.2, 1.1, 1.3, 0.2, 2.1],
      [0.2, 3.2, 1.16, 1.24, 2.1, 2.16],
      [-3.16, -3.04, 1.14, 1.26, 2.1, 3.58],
      [-1.56, -1.44, 1.14, 1.26, 2.1, 3.58],
      [0.04, 0.16, 1.14, 1.26, 2.1, 3.58],
      [-3.2, -3, -1.1, 1.1, 0.2, 3.58],
    ]);
  });

  it('12 段の階段を口から奥の壁まで隙間なく並べ、段の先に滑り止めを付ける', () => {
    const steps = boxes.slice(11, 35);
    for (let i = 0; i < 12; i++) {
      const [step, nosing] = [steps[i * 2].range, steps[i * 2 + 1].range];
      const to = 3.2 - (i * 6.2) / 12;
      const expected = [
        [to - 6.2 / 12, to, -1.1, 1.1, 0.2, 1.06],
        [to - 0.07, to, -1.1, 1.1, 1.06, 1.07],
      ];
      for (const [k, v] of [...step, ...nosing].entries()) expect(v).toBeCloseTo(expected.flat()[k], 2);
    }
  });

  it('階段と滑り止めは奥ほど暗くし、半分より奥は最も暗い色にそろえる', () => {
    const far = new THREE.Color(0x07080a);
    const [near, nosing] = [new THREE.Color(0x6a6f74), new THREE.Color(0xc9a227)];
    for (let i = 0; i < 12; i++) {
      const shade = Math.sqrt(Math.min(1, i / 6));
      expect(colorGap(boxes[11 + i * 2].color, near.clone().lerp(far, shade))).toBeLessThan(1e-6);
      expect(colorGap(boxes[12 + i * 2].color, nosing.clone().lerp(far, shade))).toBeLessThan(1e-6);
    }
  });

  it('上屋は奥側だけを覆い、縁を青くする', () => {
    expect(boxes.slice(35).map((b) => b.range)).toEqual([
      [-3.35, -0.15, -1.45, 1.45, 3.58, 3.8],
      [-0.15, 0.2, -1.45, 1.45, 3.58, 3.8],
    ]);
    const colors = [0, 1, 2, 10, 35, 36].map((i) => boxes[i].color.getHex());
    expect(colors).toEqual([0xb9bdc0, 0xe4e8ea, 0x7d868e, 0xb9bdc0, 0xd5dade, 0x1f4f9e]);
  });
});

describe('地下鉄の案内板', () => {
  it('出入口が無ければ作らない', () => {
    expect(buildSubwayEntrancesGroup([])).toBeNull();
  });

  it('駅名ごとに 1 つのメッシュへまとめ、上屋の縁の手前で口の向きを向ける', () => {
    const north = entrance({ x: 10, y: 20, angle: Math.PI / 2 });
    const { body, signs } = build(entrance(), entrance({ stationName: '別' }), north);
    expect(body.name).toBe('subwayEntranceBodies');
    expect(body.parent?.name).toBe('subwayEntrances');
    expect(signs.map((s) => [s.name, s.count])).toEqual([
      ['subwayEntranceSigns', 2],
      ['subwayEntranceSigns', 1],
    ]);
    const placed = [0, 1].map((i) => {
      const matrix = new THREE.Matrix4();
      signs[0].getMatrixAt(i, matrix);
      const normal = new THREE.Vector3(0, 0, 1).transformDirection(matrix);
      return [...new THREE.Vector3().setFromMatrixPosition(matrix).toArray(), ...normal.toArray()];
    });
    const expected = [
      [0.22, 3.79, 0, 1, 0, 0],
      [10, 3.79, 20.22, 0, 0, 1],
    ];
    for (const [k, v] of placed.flat().entries()) expect(v).toBeCloseTo(expected.flat()[k], 5);
    signs[0].geometry.computeBoundingBox();
    const size = signs[0].geometry.boundingBox?.getSize(new THREE.Vector3()).toArray() ?? [];
    expect(size.map((v) => Math.round(v * 1000) / 1000)).toEqual([2.4, 0.6, 0]);
  });

  it('絵を描けない環境では青の単色にする', () => {
    const material = build(entrance({ stationName: '単色' })).signs[0].material as THREE.MeshLambertMaterial;
    expect([material.map, material.color.getHex(), material.side]).toEqual([null, 0x1f4f9e, THREE.FrontSide]);
  });

  it.each([
    ['六本木', '六本木駅'],
    ['', '地下鉄'],
  ])('駅名「%s」の案内板は青地に白で「%s」と書き、材質を使い回す', (stationName, title) => {
    const log: unknown[][] = [];
    const ctx = {
      fillStyle: '',
      font: '',
      textAlign: '',
      textBaseline: '',
      /**
       * 塗った矩形を記録する
       * @param args 矩形
       * @returns 記録の件数
       */
      fillRect: (...args: number[]) => log.push([ctx.fillStyle, ...args]),
      /**
       * 書いた文字を記録する
       * @param args 文字と位置と最大幅
       * @returns 記録の件数
       */
      fillText: (...args: unknown[]) => log.push([ctx.fillStyle, ctx.font, ctx.textAlign, ctx.textBaseline, ...args]),
    };
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => ctx) };
    vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });
    const [first, second] = [0, 1].map(() => build(entrance({ stationName })).signs[0].material);
    const { map, color } = first as THREE.MeshLambertMaterial;
    expect(second).toBe(first);
    expect([canvas.width, canvas.height, map?.colorSpace, color.getHex()]).toEqual([
      307,
      77,
      THREE.SRGBColorSpace,
      0xffffff,
    ]);
    const text = ['center', 'middle'];
    expect(log).toEqual([
      ['#1f4f9e', 0, 0, 307, 77],
      ['#ffffff', 'bold 39px sans-serif', ...text, title, 153.5, 77 * 0.38, 307 * 0.92],
      ['#ffffff', 'bold 17px sans-serif', ...text, '地下鉄 SUBWAY', 153.5, 77 * 0.8, 307 * 0.92],
    ]);
  });
});
