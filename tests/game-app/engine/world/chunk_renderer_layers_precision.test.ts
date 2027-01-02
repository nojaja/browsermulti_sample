import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ChunkRenderer } from '../../../../src/game-app/engine/world/ChunkRenderer';
import { TerrainAssets } from '../../../../src/game-app/engine/world/TerrainAssets';
import {
  createSeeThroughUniforms,
  type SeeThroughState,
  type SeeThroughUniforms,
  updateSeeThroughUniforms,
} from '../../../../src/map/shaders/SeeThroughShader';
import { computeBuildingLidShading, getTimeOfDayPalette } from '../../../../src/shared/LightingShadowSystem';
import { colorAt, decompose, expectRgb, gridMap, hexRgb, render, TS } from '../../../helpers/map/chunkGrid';

const NOON_TEX = 'building_window_noon';
const NIGHT_TEX = 'building_window_night';

/** レンダラー内部（検証用に参照する非公開項目） */
interface RendererInternals {
  terrainAssets: TerrainAssets;
  bldgUniforms: SeeThroughUniforms;
  bldgMat: THREE.MeshLambertMaterial | null;
}

/**
 * 非公開項目を参照する
 * @param renderer レンダラー
 * @returns 非公開項目
 */
function internals(renderer: ChunkRenderer): RendererInternals {
  return renderer as unknown as RendererInternals;
}

/**
 * 子オブジェクトを InstancedMesh として取得する
 * @param renderer レンダラー
 * @param i 子の番号
 * @returns InstancedMesh
 */
function inst(renderer: ChunkRenderer, i: number): THREE.InstancedMesh {
  const c = renderer.group.children[i];
  expect(c).toBeInstanceOf(THREE.InstancedMesh);
  return c as THREE.InstancedMesh;
}

/**
 * 指定高さの BoxGeometry を持つ InstancedMesh を探す
 * @param renderer レンダラー
 * @param boxHeight ジオメトリの高さ
 * @returns 該当メッシュ（無ければ undefined）
 */
function findBox(renderer: ChunkRenderer, boxHeight: number): THREE.InstancedMesh | undefined {
  return renderer.group.children.find(
    (c) =>
      c instanceof THREE.InstancedMesh &&
      c.geometry instanceof THREE.BoxGeometry &&
      c.geometry.parameters.height === boxHeight,
  ) as THREE.InstancedMesh | undefined;
}

/**
 * Float32 配列を期待値と近似比較する
 * @param actual 実際の配列
 * @param expected 期待値
 */
function expectArrayClose(actual: ArrayLike<number>, expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i], `index ${i}`).toBeCloseTo(expected[i], 5);
  }
}

/**
 * 擁壁クワッド（2 三角形）の期待頂点列
 * @param ax 始点 X
 * @param az 始点 Z
 * @param bx 終点 X
 * @param bz 終点 Z
 * @param lo 下端 Y
 * @param hi 上端 Y
 * @returns 18 要素の頂点列
 */
function wallQuad(ax: number, az: number, bx: number, bz: number, lo: number, hi: number): number[] {
  return [ax, lo, az, bx, lo, bz, ax, hi, az, ax, hi, az, bx, lo, bz, bx, hi, bz];
}

/**
 * 同じ法線を 6 頂点ぶん並べる
 * @param nx 法線 X
 * @param ny 法線 Y
 * @param nz 法線 Z
 * @returns 18 要素の法線列
 */
function normals6(nx: number, ny: number, nz: number): number[] {
  return Array.from({ length: 6 }, () => [nx, ny, nz]).flat();
}

/**
 * インスタンスの位置・スケールを検証する
 * @param mesh 対象メッシュ
 * @param k インスタンス番号
 * @param pos 期待位置
 * @param scale 期待スケール
 */
function expectTransform(
  mesh: THREE.InstancedMesh,
  k: number,
  pos: [number, number, number],
  scale: [number, number, number],
): void {
  const d = decompose(mesh, k);
  expectArrayClose(d.pos.toArray(), pos);
  expectArrayClose(d.scale.toArray(), scale);
}

/**
 * LID 陰影を掛けた期待色
 * @param hex 基本色
 * @param factor 陰影係数
 * @param tint 時間帯シャドウティント
 * @returns RGB 成分
 */
function tinted(hex: number, factor: number, tint: [number, number, number]): [number, number, number] {
  const [r, g, b] = hexRgb(hex);
  return [r * factor * (0.5 + 0.5 * tint[0]), g * factor * (0.5 + 0.5 * tint[1]), b * factor * (0.5 + 0.5 * tint[2])];
}

describe('ChunkRenderer ベース地面', () => {
  it('マップ全体を覆う平面を中心に寝かせ、地面テクスチャの複製をタイル数で繰り返す', () => {
    const { renderer, assets } = render(gridMap(['..', '..', '..']));
    const ground = renderer.group.children[0] as THREE.Mesh;
    const geo = ground.geometry as THREE.PlaneGeometry;
    expect(geo).toBeInstanceOf(THREE.PlaneGeometry);
    expect(geo.parameters.width).toBe(2 * TS);
    expect(geo.parameters.height).toBe(3 * TS);
    expect(ground.rotation.x).toBeCloseTo(-Math.PI / 2, 9);
    expect(ground.position.toArray()).toEqual([TS, 0, 1.5 * TS]);
    expect(ground.renderOrder).toBe(1);
    const mat = ground.material as THREE.MeshLambertMaterial;
    expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mat.color.getHex()).toBe(0xffffff);
    const base = assets.getTexture('ground_base');
    expect(mat.map).not.toBe(base);
    expect(mat.map?.repeat.toArray()).toEqual([2, 3]);
    expect(mat.map?.version).toBe(2);
    expect(base?.repeat.toArray()).toEqual([1, 1]);
  });

  it('地面テクスチャが無ければテクスチャ無しの地面になる', () => {
    const assets = new TerrainAssets(false);
    const original = assets.getTexture.bind(assets);
    vi.spyOn(assets, 'getTexture').mockImplementation((key) => (key === 'ground_base' ? undefined : original(key)));
    const renderer = new ChunkRenderer(gridMap(['..']), 'noon', assets);
    const mat = (renderer.group.children[0] as THREE.Mesh).material as THREE.MeshLambertMaterial;
    expect(mat.map).toBeNull();
  });

  it('全オブジェクトの視錐台カリングを無効化する', () => {
    const { renderer } = render(gridMap(['RB.', 'PW.'], { medianTiles: [0, 0, 1, 0, 0, 0] }));
    const flags: boolean[] = [];
    renderer.group.traverse((o) => flags.push(o.frustumCulled));
    expect(flags.length).toBeGreaterThan(5);
    expect(flags.every((f) => f === false)).toBe(true);
  });
});

describe('ChunkRenderer 平面タイルレイヤー', () => {
  it('歩道・公園・水面・線路・塗装・クラッシャーを種別ごとの色と高さで1枚ずつ並べる', () => {
    const { renderer } = render(gridMap(['.PWLSC']));
    const specs: Array<[number, number]> = [
      [0x3b4252, 0.005],
      [0x2d6a4f, 0.015],
      [0x0284c7, 0.012],
      [0x71717a, 0.02],
      [0xf59e0b, 0.02],
      [0x9333ea, 0.02],
    ];
    expect(renderer.group.children).toHaveLength(7);
    specs.forEach(([hex, y], k) => {
      const mesh = inst(renderer, k + 1);
      expect(mesh.count).toBe(1);
      expect(mesh.renderOrder).toBe(1);
      const geo = mesh.geometry as THREE.PlaneGeometry;
      expect([geo.parameters.width, geo.parameters.height]).toEqual([TS, TS]);
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xffffff);
      expectTransform(mesh, 0, [(k + 0.5) * TS, y, 0.5 * TS], [1, 1, 1]);
      expect(decompose(mesh, 0).rot.x).toBeCloseTo(-Math.PI / 2, 6);
      expectRgb(colorAt(mesh, 0), hexRgb(hex));
      expect(mesh.instanceMatrix.version).toBe(1);
      expect(mesh.instanceColor?.version).toBe(1);
    });
  });

  it('タイル標高（段 × 0.5m）を高さに加え、標高配列が無ければ 0 とする', () => {
    const raised = render(gridMap(['..', '..'], { baseElevations: [2, 2, 2, 2] })).renderer;
    expect(raised.group.children).toHaveLength(2);
    const mesh = inst(raised, 1);
    expect(mesh.count).toBe(4);
    expectTransform(mesh, 3, [1.5 * TS, 1.005, 1.5 * TS], [1, 1, 1]);
    const noElev = inst(render(gridMap(['..'], { baseElevations: undefined })).renderer, 1);
    expectTransform(noElev, 1, [1.5 * TS, 0.005, 0.5 * TS], [1, 1, 1]);
  });

  it('道路タイルはアスファルトテクスチャで高さ 0.01 に置き、スロープ値が 0 か配列が無ければ道路として扱う', () => {
    for (const slopeTiles of [[0], undefined]) {
      const { renderer, assets } = render(gridMap(['R'], { slopeTiles }));
      const road = inst(renderer, 1);
      expect((road.material as THREE.MeshLambertMaterial).map).toBe(assets.getTexture('road_asphalt'));
      expect((road.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xffffff);
      expectTransform(road, 0, [0.5 * TS, 0.01, 0.5 * TS], [1, 1, 1]);
      expectRgb(colorAt(road, 0), hexRgb(0xffffff));
    }
  });

  it('建物の影になる地面タイルへ LID 陰影（段階係数 × 時間帯ティント）を掛ける', () => {
    const map = gridMap(['B...', '....', '....', '....'], { heights: [5, ...Array(15).fill(0)] });
    const levels = computeBuildingLidShading(map, { x: 1, y: 1 });
    expect([levels[5], levels[10], levels[15]]).toEqual([3, 1, 0]);
    for (const tod of ['noon', 'night'] as const) {
      const tint = getTimeOfDayPalette(tod).shadowTintRgb;
      const sidewalk = inst(render(map, tod).renderer, 1);
      expectRgb(colorAt(sidewalk, 4), tinted(0x3b4252, 0.54, tint));
      expectRgb(colorAt(sidewalk, 9), tinted(0x3b4252, 0.84, tint));
      expectRgb(colorAt(sidewalk, 14), hexRgb(0x3b4252));
    }
  });
});

describe('ChunkRenderer スロープ', () => {
  it('方向コード 1〜4 に応じて四隅の高さを上げた傾斜面を作る', () => {
    const { renderer } = render(gridMap(['RRRR'], { slopeTiles: [1, 2, 3, 4], baseElevations: [1, 1, 1, 1] }));
    expect(renderer.group.children).toHaveLength(2);
    const slope = renderer.group.children[1] as THREE.Mesh;
    expect(slope).not.toBeInstanceOf(THREE.InstancedMesh);
    const L = 0.515;
    const H = 1.015;
    const corners: Record<number, [number, number, number, number]> = {
      1: [H, H, L, L],
      2: [L, H, L, H],
      3: [L, L, H, H],
      4: [H, L, H, L],
    };
    const expected = [1, 2, 3, 4].flatMap((s, tx) => {
      const [y00, y10, y01, y11] = corners[s];
      const x0 = tx * TS;
      const x1 = x0 + TS;
      return [x0, y00, 0, x0, y01, TS, x1, y10, 0, x1, y10, 0, x0, y01, TS, x1, y11, TS];
    });
    expectArrayClose(slope.geometry.getAttribute('position').array, expected);
    expectArrayClose(
      slope.geometry.getAttribute('normal').array,
      [0, 1, 2, 3].flatMap(() => normals6(0, 1, 0)),
    );
    const mat = slope.material as THREE.MeshLambertMaterial;
    expect(mat.color.getHex()).toBe(0x334155);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(slope.renderOrder).toBe(1);
  });
});

describe('ChunkRenderer 2行目以降のスロープ', () => {
  it('タイル行番号 × タイルサイズの Z 範囲に傾斜面を置く', () => {
    const { renderer } = render(gridMap(['.', 'R'], { slopeTiles: [0, 1] }));
    const slope = renderer.group.children[1] as THREE.Mesh;
    const L = 0.015;
    const H = 0.515;
    expectArrayClose(slope.geometry.getAttribute('position').array, [
      0,
      H,
      4,
      0,
      L,
      8,
      4,
      H,
      4,
      4,
      H,
      4,
      0,
      L,
      8,
      4,
      L,
      8,
    ]);
  });
});

describe('ChunkRenderer 前段レイヤーの影響を受けない姿勢', () => {
  it('建物・分離帯・高架は、先に寝かせた板や縦長の箱の姿勢を引き継がない', () => {
    const map = gridMap(['.BR.'], {
      heights: [0, 3, 0, 0],
      medianTiles: [0, 0, 0, 1],
      elevatedTiles: [0, 0, 0, 1],
      crosswalks: [0, 0, 1, 0],
    });
    const { renderer } = render(map);
    const bldg = renderer.group.children.find(
      (c) =>
        c instanceof THREE.InstancedMesh &&
        c.geometry instanceof THREE.BoxGeometry &&
        c.geometry.parameters.height === 1,
    ) as THREE.InstancedMesh;
    for (const mesh of [bldg, findBox(renderer, 0.8), findBox(renderer, 0.35)]) {
      expectArrayClose(
        decompose(mesh as THREE.InstancedMesh, 0)
          .rot.toArray()
          .slice(0, 3) as number[],
        [0, 0, 0],
      );
    }
    expectArrayClose(decompose(findBox(renderer, 0.35) as THREE.InstancedMesh, 0).scale.toArray(), [1, 1, 1]);
    const direct = render(gridMap(['.'], { medianTiles: [1], elevatedTiles: [1] })).renderer;
    expectArrayClose(decompose(findBox(direct, 0.35) as THREE.InstancedMesh, 0).scale.toArray(), [1, 1, 1]);
  });
});

describe('ChunkRenderer 擁壁', () => {
  it('周囲より高いタイルの4辺に、隣接タイル標高から自タイル標高までの壁を立てる', () => {
    const { renderer } = render(gridMap(['...', '...', '...'], { baseElevations: [0, 0, 0, 0, 2, 0, 0, 0, 0] }));
    expect(renderer.group.children).toHaveLength(3);
    const wall = renderer.group.children[1] as THREE.Mesh;
    expectArrayClose(wall.geometry.getAttribute('position').array, [
      ...wallQuad(4, 4, 4, 8, 0, 1),
      ...wallQuad(8, 8, 8, 4, 0, 1),
      ...wallQuad(8, 4, 4, 4, 0, 1),
      ...wallQuad(4, 8, 8, 8, 0, 1),
    ]);
    expectArrayClose(wall.geometry.getAttribute('normal').array, [
      ...normals6(-1, 0, 0),
      ...normals6(1, 0, 0),
      ...normals6(0, 0, -1),
      ...normals6(0, 0, 1),
    ]);
    const mat = wall.material as THREE.MeshLambertMaterial;
    expect(mat.color.getHex()).toBe(0x475569);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(wall.renderOrder).toBe(1);
  });

  it('マップ端の外側には壁を作らず、下端は隣接タイルの標高に合わせる', () => {
    const row = render(gridMap(['..'], { baseElevations: [1, 3] })).renderer.group.children[1] as THREE.Mesh;
    expectArrayClose(row.geometry.getAttribute('position').array, wallQuad(4, 0, 4, 4, 0.5, 1.5));
    expectArrayClose(row.geometry.getAttribute('normal').array, normals6(-1, 0, 0));
    const col = render(gridMap(['.', '.'], { baseElevations: [1, 3] })).renderer.group.children[1] as THREE.Mesh;
    expectArrayClose(col.geometry.getAttribute('position').array, wallQuad(4, 4, 0, 4, 0.5, 1.5));
    expectArrayClose(col.geometry.getAttribute('normal').array, normals6(0, 0, -1));
  });

  it('こちらへ上るスロープで繋がる辺には壁を作らない（向きが違えば作る）', () => {
    const elev = [0, 0, 0, 0, 2, 0, 0, 0, 0];
    const rows = ['...', '...', '...'];
    const joined = render(gridMap(rows, { baseElevations: elev, slopeTiles: [0, 3, 0, 2, 0, 4, 0, 1, 0] }));
    expect(joined.renderer.group.children).toHaveLength(2);
    for (const slopeTiles of [[0, 1, 0, 4, 0, 2, 0, 3, 0], undefined]) {
      const wall = render(gridMap(rows, { baseElevations: elev, slopeTiles })).renderer.group.children[1] as THREE.Mesh;
      expect(wall.geometry.getAttribute('position').count).toBe(24);
    }
  });

  it('標高配列が無いマップや平坦なマップには壁を作らない', () => {
    expect(render(gridMap(['..'], { baseElevations: undefined })).renderer.group.children).toHaveLength(2);
    expect(render(gridMap(['..'], { baseElevations: [1, 1] })).renderer.group.children).toHaveLength(2);
  });
});

describe('ChunkRenderer 建物', () => {
  it('高さ（最低1段 × タイル × 0.85）の箱を立て、座標由来の明暗とバイオーム色を掛ける', () => {
    const map = gridMap(['BBB', 'BBB'], { heights: [0, 3, 1, 2, 1, 4], biomes: [0, 2, 7, 9, 3, 1] });
    const { renderer, assets } = render(map);
    expect(renderer.group.children).toHaveLength(2);
    const mesh = inst(renderer, 1);
    const geo = mesh.geometry as THREE.BoxGeometry;
    expect(geo).toBeInstanceOf(THREE.BoxGeometry);
    expect(geo.parameters.width).toBeCloseTo(TS * 0.96, 9);
    expect(geo.parameters.height).toBe(1);
    expect(geo.parameters.depth).toBeCloseTo(TS * 0.96, 9);
    expect(mesh.renderOrder).toBe(1);
    const mat = mesh.material as THREE.MeshLambertMaterial;
    expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(mat.map).toBe(assets.getTexture(NOON_TEX));
    expect(mat.userData.seeThroughUniforms).toBe(internals(renderer).bldgUniforms);
    expect(internals(renderer).bldgMat).toBe(mat);

    const hs = [3.4, 10.2, 3.4, 6.8, 3.4, 13.6];
    const shades = [0.75, 0.87, 0.99, 0.93, 0.75, 0.87];
    const pal: Array<[number, number, number]> = [
      [0.85, 0.88, 0.85],
      [0.78, 0.65, 0.85],
      [0.68, 0.72, 0.75],
      [0.72, 0.74, 0.78],
      [0.62, 0.75, 0.92],
      [0.72, 0.74, 0.78],
    ];
    for (let k = 0; k < 6; k++) {
      const tx = k % 3;
      const ty = Math.floor(k / 3);
      expectTransform(mesh, k, [(tx + 0.5) * TS, hs[k] / 2, (ty + 0.5) * TS], [1, hs[k], 1]);
      expectArrayClose(decompose(mesh, k).rot.toArray().slice(0, 3) as number[], [0, 0, 0]);
      expectRgb(colorAt(mesh, k), pal[k].map((c) => c * shades[k]) as [number, number, number]);
    }
    expect(mesh.instanceMatrix.version).toBe(1);
    expect(mesh.instanceColor?.version).toBe(1);
  });

  it('バイオーム配列が無ければ既定バイオーム色、標高があれば底面を持ち上げる', () => {
    const map = gridMap(['B'], { heights: [2], biomes: undefined, baseElevations: [2] });
    const mesh = inst(render(map).renderer, 1);
    expectTransform(mesh, 0, [0.5 * TS, 3.4 + 1, 0.5 * TS], [1, 6.8, 1]);
    expectRgb(colorAt(mesh, 0), [0.72 * 0.75, 0.74 * 0.75, 0.78 * 0.75]);
  });

  it('昼以外の時間帯は夜の窓テクスチャを使う', () => {
    for (const tod of ['dusk', 'night'] as const) {
      const { renderer, assets } = render(gridMap(['B']), tod);
      expect((inst(renderer, 1).material as THREE.MeshLambertMaterial).map).toBe(assets.getTexture(NIGHT_TEX));
    }
  });

  it('アセット省略時は共有アセットを使い回し、時間帯の既定は昼', () => {
    const a = new ChunkRenderer(gridMap(['B']));
    const b = new ChunkRenderer(gridMap(['B']));
    const shared = internals(a).terrainAssets;
    expect(internals(b).terrainAssets).toBe(shared);
    expect((inst(a, 1).material as THREE.MeshLambertMaterial).map).toBe(shared.getTexture(NOON_TEX));
  });
});

describe('ChunkRenderer 時間帯切替と透かし窓', () => {
  it('setTimeOfDay で建物の窓テクスチャを差し替えて再コンパイルさせる', () => {
    const { renderer, assets } = render(gridMap(['B']));
    const mat = inst(renderer, 1).material as THREE.MeshLambertMaterial;
    const v0 = mat.version;
    renderer.setTimeOfDay('night');
    expect(mat.map).toBe(assets.getTexture(NIGHT_TEX));
    expect(mat.version).toBe(v0 + 1);
    renderer.setTimeOfDay('noon');
    expect(mat.map).toBe(assets.getTexture(NOON_TEX));
    expect(mat.version).toBe(v0 + 2);
  });

  it('テクスチャが取れない時や建物が無い時は何も変えない', () => {
    const { renderer, assets } = render(gridMap(['B']));
    const mat = inst(renderer, 1).material as THREE.MeshLambertMaterial;
    const before = mat.map;
    const v0 = mat.version;
    vi.spyOn(assets, 'getTexture').mockReturnValue(undefined);
    renderer.setTimeOfDay('night');
    expect(mat.map).toBe(before);
    expect(mat.version).toBe(v0);
    const empty = render(gridMap(['..'])).renderer;
    expect(internals(empty).bldgMat).toBeNull();
    expect(() => empty.setTimeOfDay('night')).not.toThrow();
  });

  it('updateSeeThrough は建物シェーダのユニフォームを状態へ追従させる', () => {
    const { renderer } = render(gridMap(['B']));
    const state: SeeThroughState = {
      head: new THREE.Vector3(1, 2, 3),
      radiusMeters: 9,
      nearCutMeters: 4,
      occluded: true,
    };
    renderer.updateSeeThrough(state, 0.05);
    const expected = createSeeThroughUniforms();
    updateSeeThroughUniforms(expected, state, 0.05);
    const u = internals(renderer).bldgUniforms;
    expect(u.uPlayerHead.value.toArray()).toEqual([1, 2, 3]);
    expect(u.uReachMeters.value).toBe(9);
    expect(u.uNearCutMeters.value).toBe(4);
    expect(u.uOccludedFactor.value).toBe(expected.uOccludedFactor.value);
    expect(u.uOccludedFactor.value).toBeGreaterThan(0);
  });
});

describe('ChunkRenderer 中央分離帯と高架', () => {
  it('中央分離帯は種別ごとの高さ・色の箱を高さの 0.4 倍の位置に置く', () => {
    const map = gridMap(['...'], { medianTiles: [1, 3, 2], baseElevations: [2, 2, 2] });
    const mesh = findBox(render(map).renderer, 0.8);
    expect(mesh).toBeDefined();
    const m = mesh as THREE.InstancedMesh;
    const geo = m.geometry as THREE.BoxGeometry;
    expect(geo.parameters.width).toBeCloseTo(TS * 0.45, 9);
    expect(geo.parameters.depth).toBeCloseTo(TS * 0.45, 9);
    expect((m.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xffffff);
    const specs: Array<[number, number]> = [
      [1.2, 0x15803d],
      [3.5, 0x475569],
      [0.6, 0x94a3b8],
    ];
    specs.forEach(([mh, hex], k) => {
      expectTransform(m, k, [(k + 0.5) * TS, mh * 0.4 + 1, 0.5 * TS], [1, mh, 1]);
      expectRgb(colorAt(m, k), hexRgb(hex));
    });
    expect(m.instanceMatrix.version).toBe(1);
    expect(m.instanceColor?.version).toBe(1);
  });

  it('高架は高さ段 × 1.4m に半透明の板を置き、種別ごとの色を付ける', () => {
    const map = gridMap(['...'], { elevatedTiles: [1, 2, 5], elevatedHeights: [2, 0, 1], baseElevations: [2, 2, 2] });
    const m = findBox(render(map).renderer, 0.35) as THREE.InstancedMesh;
    const geo = m.geometry as THREE.BoxGeometry;
    expect(geo.parameters.width).toBeCloseTo(TS * 0.96, 9);
    expect(geo.parameters.depth).toBeCloseTo(TS * 0.96, 9);
    const mat = m.material as THREE.MeshLambertMaterial;
    expect(mat.color.getHex()).toBe(0xffffff);
    expect(mat.transparent).toBe(true);
    expect(mat.opacity).toBeCloseTo(0.85, 9);
    const specs: Array<[number, number]> = [
      [2.8, 0x334155],
      [0, 0x52525b],
      [1.4, 0x60a5fa],
    ];
    specs.forEach(([eh, hex], k) => {
      expectTransform(m, k, [(k + 0.5) * TS, eh + 1, 0.5 * TS], [1, 1, 1]);
      expectRgb(colorAt(m, k), hexRgb(hex));
    });
    expect(m.instanceMatrix.version).toBe(1);
    expect(m.instanceColor?.version).toBe(1);
  });

  it('高架の高さ配列が無ければ 3 段（4.2m）とする', () => {
    const map = gridMap(['.'], { elevatedTiles: [1], elevatedHeights: undefined });
    expectTransform(findBox(render(map).renderer, 0.35) as THREE.InstancedMesh, 0, [2, 4.2, 2], [1, 1, 1]);
  });

  it('オーバーレイ配列が無い・値が 0 のマップでは分離帯・高架・横断歩道・停止線を作らない', () => {
    const none = {
      medianTiles: undefined,
      crosswalks: undefined,
      stopLines: undefined,
      elevatedTiles: undefined,
      roadArrows: undefined,
    };
    for (const layers of [none, {}]) {
      const { renderer } = render(gridMap(['R..'], layers));
      expect(findBox(renderer, 0.8)).toBeUndefined();
      expect(findBox(renderer, 0.35)).toBeUndefined();
      expect(renderer.group.getObjectByName('road_crosswalk_layer')).toBeUndefined();
      expect(renderer.group.getObjectByName('road_stop_line_layer')).toBeUndefined();
      expect(renderer.group.children).toHaveLength(4);
    }
  });
});
