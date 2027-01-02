import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeFootprintAoRing,
  FOOTPRINT_AO_INNER_ALPHA,
  FOOTPRINT_AO_MID_ALPHA,
  FOOTPRINT_AO_MID_RATIO,
  FOOTPRINT_AO_WIDTH,
} from '../../../src/domain/placement/footprintAo';
import { buildFootprintAoMesh } from '../../../src/map/lighting/WorldShadowBuilder';
import { sliceProjectToChunks } from '../../helpers/world/testMapProject';
import { readTestMapProject } from '../../helpers/map/testMaps';

const SQUARE: Array<[number, number]> = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

/** 辺 1 本あたりの頂点数（辺の帯 2 段 × 2 三角形 + 角の 1 三角形 + 角の外側の 2 三角形） */
const VERTS_PER_EDGE = 21;

/**
 * 点から正方形 SQUARE の外周までの距離
 * @param x X
 * @param y Y
 * @returns 距離
 */
function distToSquare(x: number, y: number): number {
  const dx = Math.max(0 - x, 0, x - 10);
  const dy = Math.max(0 - y, 0, y - 10);
  return Math.hypot(dx, dy);
}

/**
 * 三角形頂点列を [x, y, alpha] の配列にする
 * @param tris 三角形頂点列
 * @returns 頂点の配列
 */
function vertsOf(tris: Float32Array): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < tris.length; i += 3) out.push([tris[i], tris[i + 1], tris[i + 2]]);
  return out;
}

// visual_update_daytime_tokyo_spec §3.4
describe('computeFootprintAoRing（建物の足元の AO 帯）', () => {
  it('壁際は目で分かる濃さ（不透明度 0.45 以上）・幅 2m 以上で、外側へ速く減衰する（中間点で半分未満）', () => {
    expect(FOOTPRINT_AO_INNER_ALPHA).toBeGreaterThanOrEqual(0.45);
    expect(FOOTPRINT_AO_WIDTH).toBeGreaterThanOrEqual(2);
    expect(FOOTPRINT_AO_MID_RATIO).toBeLessThan(0.5);
    expect(FOOTPRINT_AO_MID_ALPHA).toBeLessThan(FOOTPRINT_AO_INNER_ALPHA / 2);
    expect(FOOTPRINT_AO_MID_ALPHA).toBeGreaterThan(0);
  });

  it('辺ごとに 21 頂点 × [x, y, alpha]', () => {
    expect(computeFootprintAoRing(SQUARE)).toHaveLength(4 * VERTS_PER_EDGE * 3);
  });

  it('頂点はフットプリントからの距離 0 / 中間 / 幅 w の 3 段で、不透明度は α0 / 中間 / 0', () => {
    const mid = FOOTPRINT_AO_WIDTH * FOOTPRINT_AO_MID_RATIO;
    const stops: Array<[number, number]> = [
      [0, FOOTPRINT_AO_INNER_ALPHA],
      [mid, FOOTPRINT_AO_MID_ALPHA],
      [FOOTPRINT_AO_WIDTH, 0],
    ];
    for (const [x, y, a] of vertsOf(computeFootprintAoRing(SQUARE))) {
      const d = distToSquare(x, y);
      const stop = stops.find(([sd]) => Math.abs(sd - d) < 1e-5);
      expect(stop, `(${x}, ${y}) の距離 ${d}`).toBeDefined();
      expect(a).toBeCloseTo((stop as [number, number])[1], 6);
    }
  });

  it('外側の頂点は角でも幅 w（角は留め継ぎではなく辺ごとの法線で外へ出す）', () => {
    const outer = vertsOf(computeFootprintAoRing(SQUARE, 2)).filter(([, , a]) => a === 0);
    expect(outer.some(([x, y]) => x === -2 && y >= 0 && y <= 10)).toBe(true);
    expect(outer.every(([x, y]) => Math.abs(distToSquare(x, y) - 2) < 1e-6)).toBe(true);
  });

  it('頂点の巡回の向き（時計回り・反時計回り）に依らず外側へ出す', () => {
    for (const [x, y, a] of vertsOf(computeFootprintAoRing([...SQUARE].reverse()))) {
      if (a === 0) expect(distToSquare(x, y)).toBeCloseTo(FOOTPRINT_AO_WIDTH, 5);
    }
  });

  it('3 頂点未満は空', () => {
    expect(
      computeFootprintAoRing([
        [0, 0],
        [1, 0],
      ]),
    ).toHaveLength(0);
  });

  it('長さ 0 の辺（重複頂点）は飛ばす', () => {
    const tris = computeFootprintAoRing([
      [0, 0],
      [10, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ]);
    expect(tris).toHaveLength(4 * VERTS_PER_EDGE * 3);
  });
});

describe('buildFootprintAoMesh（AO 帯のメッシュ）', () => {
  it('地面に密着させ、RGBA 頂点カラー（黒・不透明度）で描く', () => {
    const mesh = buildFootprintAoMesh([{ polygon: SQUARE, height: 20 }], () => 3);
    expect(mesh).not.toBeNull();
    const geo = (mesh as THREE.Mesh).geometry;
    const pos = geo.getAttribute('position');
    const col = geo.getAttribute('color');
    expect(pos.count).toBe(4 * VERTS_PER_EDGE);
    expect(col.itemSize).toBe(4);
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeGreaterThan(3);
      expect(pos.getY(i)).toBeLessThan(3.1);
      expect(col.getX(i)).toBe(0);
    }
    const alphas = Array.from({ length: col.count }, (_, i) => col.getW(i));
    expect(Math.max(...alphas)).toBeCloseTo(FOOTPRINT_AO_INNER_ALPHA, 6);
    expect(Math.min(...alphas)).toBe(0);
  });

  it('半透明・深度書き込みなし・ステンシル不使用・影と同じ描画順', () => {
    const mesh = buildFootprintAoMesh([{ polygon: SQUARE, height: 20 }], () => 0) as THREE.Mesh;
    const mat = mesh.material as THREE.MeshBasicMaterial;
    expect(mat.transparent).toBe(true);
    expect(mat.vertexColors).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.stencilWrite).toBe(false);
    expect(mesh.renderOrder).toBe(2);
  });

  it('対象が無ければ null', () => {
    expect(buildFootprintAoMesh([], () => 0)).toBeNull();
  });
});

describe('computeFootprintAoRing の角', () => {
  it('凸の角には頂点を中心とする三角形を置き、外側の隙間を埋める', () => {
    const w = 2;
    const mid = w * FOOTPRINT_AO_MID_RATIO;
    const tris = computeFootprintAoRing(SQUARE, w);
    /**
     * 角 (0, 0) の外側に、指定の 2 点を頂点に持つ三角形があるか
     * @param d 角からの距離
     * @returns ある場合 true
     */
    const hasCornerWedge = (d: number): boolean => {
      for (let i = 0; i < tris.length; i += 9) {
        const pts = [0, 3, 6].map((k) => [tris[i + k], tris[i + k + 1]]);
        const hasA = pts.some(([x, y]) => Math.abs(x + d) < 1e-6 && Math.abs(y) < 1e-6);
        const hasB = pts.some(([x, y]) => Math.abs(x) < 1e-6 && Math.abs(y + d) < 1e-6);
        if (hasA && hasB) return true;
      }
      return false;
    };
    expect(hasCornerWedge(mid)).toBe(true);
    expect(hasCornerWedge(w)).toBe(true);
  });
});

describe('populateV3SceneGroup の建物の足元 AO', () => {
  const project = sliceProjectToChunks(readTestMapProject('shibuya'), 2, 2, 1, 1);

  /**
   * 切り出した shibuya チャンクのシーンを構築して AO 帯の頂点数を数える
   * @param footprintAo AO 帯を描くか（undefined は既定）
   * @returns AO 帯の頂点数の合計
   */
  async function countAoVertices(footprintAo: boolean | undefined): Promise<number> {
    const { populateV3SceneGroup } = await import('../../../src/map/V3SceneBuilder');
    const group = new THREE.Group();
    await populateV3SceneGroup(
      group,
      project,
      footprintAo === undefined ? { includePickupMarkers: false } : { includePickupMarkers: false, footprintAo },
    );
    let n = 0;
    group.traverse((o) => {
      if (o.name === 'footprintAo') n += (o as THREE.Mesh).geometry.getAttribute('position').count;
    });
    return n;
  }

  it('有効なら建物ごとの AO 帯がチャンクに入る', async () => {
    expect(await countAoVertices(true)).toBeGreaterThan(1000);
  }, 120000);

  it('無効・既定では入れない', async () => {
    expect(await countAoVertices(false)).toBe(0);
    expect(await countAoVertices(undefined)).toBe(0);
  }, 240000);
});

describe('AO 帯の外周の扱い', () => {
  it('最初と最後が同じ点の外周や、続けて同じ点がある外周も、重複の無い外周と同じ帯になる', () => {
    const plain = [...computeFootprintAoRing(SQUARE)];
    expect([...computeFootprintAoRing([...SQUARE, SQUARE[0]])]).toEqual(plain);
    expect([...computeFootprintAoRing([...SQUARE, SQUARE[0], SQUARE[0]])]).toEqual(plain);
    expect([...computeFootprintAoRing(SQUARE.flatMap((p) => [p, p]))]).toEqual(plain);
    // 片方の座標だけが同じ点は消さない
    expect(plain).toHaveLength(4 * VERTS_PER_EDGE * 3);
    expect(computeFootprintAoRing([SQUARE[0], SQUARE[0], SQUARE[0]])).toHaveLength(0);
  });
});
