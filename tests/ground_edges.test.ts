import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  type GroundCell,
  PARK_EDGE_RANGE,
  parkEdgeField,
  parkEdgeThreshold,
  parkShare,
} from '../src/domain/placement/dualGridGround';
import { dualGridWaterSdf } from '../src/domain/placement/dualGridWater';
import {
  buildProceduralEnvironment,
  buildProjectDualWaterCells,
  buildSurfaceKindGrid,
} from '../src/domain/placement/proceduralStructures';
import { type GroundPatch, paintGroundTriangle } from '../src/domain/placement/structures/GroundPatches';
import type { ParkPadDescriptor } from '../src/domain/placement/structures/StructureTypes';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { compactStaticGeometry } from '../src/map/CompactGeometry';
import { buildBrickCurbMesh, buildGroundEdgeMesh, buildGroundPatchMesh } from '../src/map/GroundEdgeMesh';
import { createTestMapProject } from './helpers/testMapProject';

/**
 * 広場の中に区画を塗ったマップ
 * @param rows 行ごとの区画（P = 公園、W = 水域、それ以外 = 広場）
 * @param at 左上のブロック
 * @param chunksX 横のチャンク数
 * @returns マップ
 */
function painted(rows: string[], at: [number, number] = [5, 5], chunksX = 1): MapProject {
  const tileRoles: Record<string, string> = {};
  for (let y = 0; y < 20; y++) for (let x = 0; x < chunksX * 20; x++) tileRoles[`${x},${y}`] = 'plaza';
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const role = { P: 'park', W: 'water' }[c];
      if (role) tileRoles[`${at[0] + x},${at[1] + y}`] = role;
    }),
  );
  return { ...createTestMapProject({ chunksX, chunksY: 1 }), tileRoles };
}

/**
 * 面積の合計
 * @param pads 地面
 * @returns 面積 [m²]
 */
function area(pads: ReadonlyArray<Pick<ParkPadDescriptor, 'w' | 'd'>>): number {
  return pads.reduce((sum, p) => sum + p.w * p.d, 0);
}

/**
 * セル
 * @param parkMask 公園の隅
 * @param waterMask 水の隅
 * @returns セル
 */
function cellOf(parkMask: number, waterMask = 0): GroundCell {
  return { cellX: 50, cellY: 50, parkMask, waterMask };
}

describe('公園と広場の境の形', () => {
  it('しきい値は場所ごとにゆらぎ、必ず公園側（割合が半分より上）にある', () => {
    const values = Array.from({ length: 4000 }, (_, i) => parkEdgeThreshold((i % 80) * 7, Math.floor(i / 80) * 7));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(PARK_EDGE_RANGE[0]);
    expect(Math.max(...values)).toBeLessThanOrEqual(PARK_EDGE_RANGE[1]);
    expect(PARK_EDGE_RANGE[0]).toBeGreaterThan(0.5);
    // 辺に沿って 2m 以上（半セル 5m に対する割合の 2 倍）は出入りする
    expect((Math.max(...values) - Math.min(...values)) * 10).toBeGreaterThan(2);
  });

  it('まっすぐな辺では、広場の側へ芝がはみ出さない', () => {
    // 北の 2 隅が公園。中線より南は広場のタイル
    for (let x = 45; x <= 55; x++) expect(parkEdgeField(cellOf(3), x, 50)).toBeLessThan(0);
    expect(parkEdgeField(cellOf(3), 50, 45)).toBeGreaterThan(0);
  });

  it('公園の角は斜めに切れ、タイルの角は広場になる', () => {
    // 北西の隅だけ公園。タイルの角はセルの中心
    expect(parkEdgeField(cellOf(1), 45, 45)).toBeGreaterThan(0);
    expect(parkEdgeField(cellOf(1), 48.5, 48.5)).toBeLessThan(0);
  });

  it('縁はセルの境で折れない（境をまたぐ向きの傾きが 0）', () => {
    for (const mask of [1, 2, 3, 6, 7, 14]) {
      for (const v of [-0.7, 0, 0.5]) {
        for (const u of [-1, 1]) {
          expect(parkShare(mask, 0, u * 0.999, v)).toBeCloseTo(parkShare(mask, 0, u, v), 5);
        }
      }
    }
  });

  it('水の隅は公園でも広場でもなく、陸の隅どうしの割合だけで決まる', () => {
    expect(parkShare(1, 2 | 4 | 8, 0.4, 0.3)).toBeCloseTo(1, 9);
    expect(parkShare(0, 2, 0.1, 0.2)).toBe(0);
    expect(parkShare(1, 8, 0, 0)).toBeCloseTo(1 / 3, 9);
    expect(parkShare(0, 15, 0, 0)).toBe(0);
  });

  it('隣り合うセルの共有辺で値が一致する（全 3 種の組み合わせ）', () => {
    for (let code = 0; code < 3 ** 6; code++) {
      const kinds = Array.from({ length: 6 }, (_, i) => Math.floor(code / 3 ** i) % 3);
      /**
       * 列 x から 2 列分のマスク
       * @param x 列
       * @param kind 種別（1 = 公園、2 = 水）
       * @returns マスク
       */
      const mask = (x: number, kind: number) =>
        [kinds[x], kinds[x + 1], kinds[x + 3], kinds[x + 4]].reduce((m, k, i) => m | (k === kind ? 1 << i : 0), 0);
      // 辺の両端とも水なら、辺の全体が水面の下
      if (kinds[1] === 2 && kinds[4] === 2) continue;
      for (const v of [-0.8, -0.3, 0, 0.6]) {
        expect(parkShare(mask(0, 1), mask(0, 2), 1, v)).toBeCloseTo(parkShare(mask(1, 1), mask(1, 2), -1, v), 9);
      }
    }
  });
});

describe('境界の地面の振り分け', () => {
  const env = buildProceduralEnvironment(painted(['WWP', 'WWP', 'PPP']));

  it('種別が混ざるセルの地面は四角い地面から外し、重ならずに境界の地面へ移す', () => {
    const edges = env.groundEdgePads!;
    expect(edges.length).toBeGreaterThan(0);
    // 陸は 400 - 4 タイル。水のタイルは、混ざるセルに掛かる四分区画（4 タイル × 3 区画）だけを足す
    expect(area(env.parkPads) + area(env.plazaPads) + area(edges)).toBeCloseTo(396 * 100 + 12 * 25, 6);
    for (const e of edges) {
      expect(Math.abs(e.x - e.cellX) + e.w / 2).toBeLessThanOrEqual(5 + 1e-9);
      expect(Math.abs(e.y - e.cellY) + e.d / 2).toBeLessThanOrEqual(5 + 1e-9);
      expect(e.z).toBeCloseTo(0.12, 9);
    }
  });

  it('岸線より水の側に、四角い地面が残らない', () => {
    const water = env.dualWaterCells;
    for (const pad of [...env.parkPads, ...env.plazaPads]) {
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const [x, y] = [pad.x + dx * (pad.w / 2 - 0.01), pad.y + dy * (pad.d / 2 - 0.01)];
        const cell = water.find((c) => Math.abs(x - c.cx) < 5 && Math.abs(y - c.cy) < 5);
        if (cell) expect(dualGridWaterSdf(cell.mask, (x - cell.cx) / 5, (y - cell.cy) / 5)).toBeGreaterThan(0);
      }
    }
  });

  it('草と木は、境界のセルでは芝の範囲だけに置く', () => {
    const lawn = buildProceduralEnvironment(painted(['PPPP', 'PPPP', 'P..P'], [3, 3]));
    const cells = lawn.groundEdgePads!;
    let checked = 0;
    for (const g of [...lawn.grassClumps, ...lawn.parkTrees]) {
      const cell = cells.find((c) => Math.abs(g.x - c.cellX) <= 5 && Math.abs(g.y - c.cellY) <= 5);
      if (!cell) continue;
      expect(parkEdgeField(cell, g.x, g.y)).toBeGreaterThan(0);
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('当たり判定用の生成では作らず、水域の範囲も変えない', () => {
    const bare = buildProceduralEnvironment(painted(['WWP']), { includeVisualDetails: false });
    expect([bare.groundEdgePads, bare.brickCurbs]).toEqual([[], []]);
    expect(area(bare.waterPads)).toBe(200);
    expect(env.waterPads).toHaveLength(4);
  });
});

describe('岸のレンガの縁', () => {
  /**
   * 縁の端点ごとの本数
   * @param project マップ
   * @returns 端点の座標 → 本数
   */
  const ends = (project: MapProject): Map<string, number> => {
    const count = new Map<string, number>();
    for (const c of buildProceduralEnvironment(project).brickCurbs!) {
      for (const p of [
        [c.x0, c.y0],
        [c.x1, c.y1],
      ]) {
        const key = p.map((v) => v.toFixed(3)).join();
        count.set(key, (count.get(key) ?? 0) + 1);
      }
    }
    return count;
  };

  it('広場に囲まれた水域では、縁が一周つながる', () => {
    const joints = [...ends(painted(['WW.', '.WW', 'W..'])).values()];
    expect(joints.length).toBeGreaterThan(20);
    expect(joints.every((n) => n === 2)).toBe(true);
  });

  it('公園にも接する水域では、広場に面する岸だけに途切れず立てる', () => {
    const loose = [...ends(painted(['WWP', 'WWP'])).values()].filter((n) => n === 1);
    expect(loose).toHaveLength(2);
    const roles: Record<string, string> = {};
    for (let y = 0; y < 20; y++)
      for (let x = 0; x < 20; x++) roles[`${x},${y}`] = x === 9 && y === 9 ? 'water' : 'park';
    const inPark = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), tileRoles: roles };
    expect(buildProceduralEnvironment(inPark).brickCurbs).toEqual([]);
  });

  it('レンガは 1 セルの中で半端にならない', () => {
    for (const c of buildProceduralEnvironment(painted(['W'])).brickCurbs!) expect(c.u1).toBeGreaterThan(c.u0);
    const last = Math.max(...buildProceduralEnvironment(painted(['W'])).brickCurbs!.map((c) => c.u1));
    expect(last).toBeCloseTo(Math.round(last), 9);
  });
});

describe('チャンクごとの生成', () => {
  // チャンクの境（ブロック 20）をまたぐ池と公園
  const project = painted(['WWWPPP', 'WWWPPP', 'PPPWWW'], [17, 5], 2);
  const full = buildProceduralEnvironment(project);

  it('1 チャンクだけ作っても、境界の地面・縁・水面は全体を作ったときと同じ', () => {
    for (const cx of [0, 1]) {
      const part = buildProceduralEnvironment(project, {
        chunkKeysFilter: new Set([`${cx},0`]),
        skipGlobalWaterAndWalls: true,
      });
      /**
       * このチャンクに入るか
       * @param x X 座標
       * @returns 入るなら true
       */
      const inside = (x: number) => Math.floor(x / 200) === cx;
      expect(part.groundEdgePads).toEqual(full.groundEdgePads!.filter((p) => inside(p.x)));
      expect(part.brickCurbs).toEqual(full.brickCurbs!.filter((c) => inside(c.cx)));
      expect(part.dualWaterCells).toEqual(full.dualWaterCells.filter((c) => inside(c.cx)));
      expect(part.dualWaterCells.length).toBeGreaterThan(0);
    }
  });

  it('区画を塗り替えたら、隣のチャンクの種別も求め直す', () => {
    const options = { chunkKeysFilter: new Set(['0,0']), skipGlobalWaterAndWalls: true };
    buildProceduralEnvironment(project, options);
    const next = { ...project, tileRoles: { ...project.tileRoles, '20,5': 'plaza', '20,6': 'plaza' } };
    const cells = buildProceduralEnvironment(next, options).dualWaterCells;
    expect(cells).toEqual(buildProjectDualWaterCells(next).filter((c) => c.cx < 200));
  });
});

describe('境界の描画', () => {
  const env = buildProceduralEnvironment(painted(['WP']));

  /**
   * シェーダへの差し込みを行う
   * @param mesh メッシュ
   * @returns 差し込み後のシェーダ
   */
  function inject(mesh: THREE.Mesh): { vertexShader: string; fragmentShader: string } {
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    const material = mesh.material as THREE.Material;
    material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    return shader;
  }

  /**
   * 頂点データを小さくする
   * @param mesh メッシュ（書き換える）
   * @returns 同じメッシュ
   */
  function compacted(mesh: THREE.Mesh): THREE.Mesh {
    compactStaticGeometry(mesh);
    return mesh;
  }

  it('境界の地面は、セル内座標と隅の種別を渡し、水の側を描かない', () => {
    const mesh = buildGroundEdgeMesh(env.groundEdgePads!, null)!;
    const { geometry } = mesh;
    const [pos, cell, masks] = ['position', 'aCell', 'aMasks'].map((name) => geometry.getAttribute(name));
    expect([cell.count, masks.count]).toEqual([pos.count, pos.count]);
    for (let i = 0; i < pos.count; i++) {
      expect(Math.abs(cell.getX(i))).toBeLessThanOrEqual(1 + 1e-6);
      expect(pos.getY(i)).toBeCloseTo(0.12, 6);
    }
    const { vertexShader, fragmentShader } = inject(mesh);
    expect(vertexShader).toContain('vCell = aCell;');
    expect(fragmentShader).toContain('if (shore < 0.0 && vMasks.z < 0.5) discard;');
    expect(fragmentShader).toContain('parkEdgeField');
    const material = mesh.material as THREE.MeshLambertMaterial;
    expect([material.polygonOffset, material.polygonOffsetFactor]).toEqual([true, 1]);
  });

  it('頂点から補間した種別の番号がわずかにずれても、隅の種別を取り違えない（芝と舗装が粒状に混ざらない）', () => {
    const { fragmentShader } = inject(buildGroundEdgeMesh(env.groundEdgePads!, null)!);
    const body = /float dualGridBit\(float mask, float bit\) \{ return (.+); \}/.exec(fragmentShader)?.[1];
    // 四捨五入してからビットを取り出す（13 が 12.99999 になっても 13 とみなす）
    expect(body).toBe('mod(floor(floor(mask + 0.5) / bit), 2.0)');
  });

  it('頂点は、詰めた後で 1 つ 48 バイト以下になる', () => {
    const { geometry } = compacted(buildGroundEdgeMesh(env.groundEdgePads!, null)!);
    const bytes = Object.values(geometry.attributes).reduce((sum, a) => sum + a.array.byteLength / a.count, 0);
    expect(bytes).toBeLessThanOrEqual(48);
  });

  it('レンガの縁は、岸線から陸側へ幅を持ち、地面より上へ立ち上がる', () => {
    const mesh = buildBrickCurbMesh(env.brickCurbs!)!;
    const box = new THREE.Box3().setFromBufferAttribute(
      mesh.geometry.getAttribute('position') as THREE.BufferAttribute,
    );
    expect(box.max.y).toBeGreaterThan(0.2);
    expect(box.max.y).toBeLessThan(0.6);
    expect(box.min.y).toBeLessThan(0.07);
    expect(inject(mesh).fragmentShader).toContain('mortar');
    const [pos, normal] = ['position', 'normal'].map((name) => mesh.geometry.getAttribute(name));
    const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
    // どの岸の向きでも、面の表が法線の側を向く
    for (let i = 0; i < pos.count; i += 3) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos as THREE.BufferAttribute, i + k));
      n.fromBufferAttribute(normal as THREE.BufferAttribute, i);
      expect(b.sub(a).cross(c.sub(a)).normalize().dot(n)).toBeGreaterThan(0.7);
    }
  });

  it('境界が無ければ何も作らない', () => {
    expect([buildGroundEdgeMesh([], null), buildBrickCurbMesh([])]).toEqual([null, null]);
  });
});

describe('道路脇の斜面の塗り分け（隣の地面と同じ境にする）', () => {
  const project = painted(['PPP', 'PPP', 'PPP']);
  const paint = paintGroundTriangle(project, buildSurfaceKindGrid(project));
  /** 公園の区画（50〜80m）の角から広場へまたがる、傾いた斜面 */
  const triangle = [42, 1, 42, 78, 2, 44, 46, 3, 73];

  /**
   * 三角形の並びの、平面図での面積
   * @param v 頂点の並び
   * @returns 面積 [m²]
   */
  function planArea(v: ArrayLike<number>): number {
    let sum = 0;
    for (let i = 0; i < v.length; i += 9) {
      sum += Math.abs((v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) - (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2])) / 2;
    }
    return sum;
  }

  /**
   * 三角形の重心
   * @param v 頂点の並び
   * @param i 三角形の先頭
   * @returns 重心 [x, y]
   */
  const centerOf = (v: number[], i: number): [number, number] => [
    (v[i] + v[i + 3] + v[i + 6]) / 3,
    (v[i + 2] + v[i + 5] + v[i + 8]) / 3,
  ];

  it('境のセルごとに分け、隣の地面と同じ種別・同じ色の決め方を渡す', () => {
    const patches = paint(triangle);
    expect(patches.reduce((sum, p) => sum + planArea(p.vertices), 0)).toBeCloseTo(planArea(triangle), 6);
    const pads = buildProceduralEnvironment(project).groundEdgePads!;
    const mixed = patches.filter((p) => p.cell);
    expect(mixed.length).toBeGreaterThan(2);
    for (const { cell, vertices } of mixed) {
      expect(pads).toContainEqual(expect.objectContaining({ ...cell }));
      for (let i = 0; i < vertices.length; i += 3) {
        expect(Math.abs(vertices[i] - cell!.cellX)).toBeLessThanOrEqual(5 + 1e-6);
        expect(Math.abs(vertices[i + 2] - cell!.cellY)).toBeLessThanOrEqual(5 + 1e-6);
      }
    }
  });

  it('混ざらないセルは、公園の中なら芝、ほかは舗装にする', () => {
    const plain = paint(triangle).filter((p) => !p.cell);
    expect(new Set(plain.map((p) => p.isPark))).toEqual(new Set([true, false]));
    for (const { vertices, isPark } of plain) {
      const [x, y] = centerOf(vertices, 0);
      expect(isPark).toBe(x > 50 && x < 80 && y > 50 && y < 80);
    }
  });

  it('岸に掛かる斜面は、水の側でも穴を開けない', () => {
    const patch: GroundPatch = {
      vertices: [48, 0, 48, 52, 0, 48, 48, 0, 52],
      cell: cellOf(1, 8),
      isPark: false,
      parkColorHex: 0x00ff00,
      plazaColorHex: 0xffffff,
    };
    const masks = buildGroundPatchMesh([patch], null)!.geometry.getAttribute('aMasks');
    expect([masks.getX(0), masks.getY(0), masks.getZ(0)]).toEqual([1, 8, 1]);
    const pads = buildGroundEdgeMesh(buildProceduralEnvironment(project).groundEdgePads!, null)!;
    expect(pads.geometry.getAttribute('aMasks').getZ(0)).toBe(0);
    expect(buildGroundPatchMesh([], null)).toBeNull();
  });
});
