import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hash2i } from '../../../src/domain/math/scalar';
import {
  canopySliceRadius,
  PARK_TREE_CHANCE,
  PARK_TREE_EDGE_INSET,
  PARK_TREE_HEIGHT_MAX,
  PARK_TREE_HEIGHT_MIN,
  PARK_TREE_RADIUS_MAX,
  PARK_TREE_RADIUS_MIN,
  PARK_TREE_RETRY_SPREADS,
  type ParkTreePlacement,
  pushParkTreeInBlock,
} from '../../../src/domain/placement/parkTrees';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { IN_SHADOW_BRIGHTNESS, SHADOW_DIR, type ShadowField } from '../../../src/domain/placement/projectedShadow';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import {
  buildParkTreeMesh,
  createTreeGeometry,
  createTreeTextureData,
  getParkTreeMaterial,
  TREE_CANOPY_LAYERS,
  TREE_TEXTURE_CELL,
  TREE_TEXTURE_CELLS,
} from '../../../src/map/environment/ParkTreeMesh';
import {
  buildParkTreeShadowMesh,
  getVegetationShadowMaterial,
  getWorldShadowMaterial,
  VEGETATION_SHADOW_ALPHA_TEST,
  WORLD_SHADOW_OPACITY,
} from '../../../src/map/lighting/WorldShadowBuilder';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { GRAPHICS_FEATURE_DEFAULTS, toSceneFeatureOptions } from '../../../src/shared/GraphicsFeatures';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 高さ 2m の平らな地面
 * @returns 高さ
 */
const flatGround = (): number => 2;

/**
 * どこでも幹を置ける
 * @returns true
 */
const anywhere = (): boolean => true;

/**
 * 10m ブロックの格子に木を置く
 * @param n 一辺のブロック数
 * @param isClear 幹を置いてよい点か
 * @returns 置いた木
 */
function plantGrid(n: number, isClear: (x: number, y: number) => boolean = anywhere): ParkTreePlacement[] {
  const out: ParkTreePlacement[] = [];
  for (let by = 0; by < n; by++) {
    for (let bx = 0; bx < n; bx++) {
      pushParkTreeInBlock(
        { cx: bx * 10 + 5, cy: by * 10 + 5, size: 10, seed: 101, isClear, groundAt: flatGround },
        out,
      );
    }
  }
  return out;
}

/** 1 画素の描画結果 */
interface ShadowPixel {
  /** 地面の明るさ（1 = 日なた） */
  light: number;
  stencil: number;
}

/**
 * 影のマテリアルで 1 画素を描く（WebGL のステンシル判定・置き換えと、黒い色の半透明の合成を再現する）
 * @param px 画素
 * @param mat 影のマテリアル
 * @param alphaScale 不透明度に掛ける係数（木漏れ日）
 */
function drawShadowPixel(px: ShadowPixel, mat: THREE.Material, alphaScale = 1): void {
  const pass = (mat.stencilRef & mat.stencilFuncMask) !== (px.stencil & mat.stencilFuncMask);
  if (mat.stencilFunc !== THREE.NotEqualStencilFunc) throw new Error('想定外のステンシル判定');
  if (!pass) return;
  px.light *= 1 - mat.opacity * alphaScale;
  px.stencil = (px.stencil & ~mat.stencilWriteMask) | (mat.stencilRef & mat.stencilWriteMask);
}

/**
 * テスト用の木
 * @param x X
 * @param y Y
 * @returns 木の配置
 */
function tree(x: number, y: number): ParkTreePlacement {
  return { x, y, z: 1, canopyRadius: 3, height: 8, rotationRad: 0, tint: 0.5 };
}

describe('公園の木の配置（visual_update_daytime_tokyo_spec §7.2）', () => {
  it('ブロックごとに決定論的に、約半分のブロックへ 1 本ずつ置く', () => {
    const a = plantGrid(20);
    expect(plantGrid(20)).toEqual(a);
    const ratio = a.length / 400;
    expect(ratio).toBeGreaterThan(PARK_TREE_CHANCE - 0.12);
    expect(ratio).toBeLessThan(PARK_TREE_CHANCE + 0.12);
  });

  it('幹はブロックの縁から内側に、ブロックごとにばらけた位置へ置く（並木のように揃わない）', () => {
    const trees = plantGrid(20);
    const offsets = new Set<number>();
    for (const t of trees) {
      const ox = t.x - (Math.floor(t.x / 10) * 10 + 5);
      const oy = t.y - (Math.floor(t.y / 10) * 10 + 5);
      expect(Math.abs(ox)).toBeLessThanOrEqual(5 - PARK_TREE_EDGE_INSET);
      expect(Math.abs(oy)).toBeLessThanOrEqual(5 - PARK_TREE_EDGE_INSET);
      offsets.add(Math.round(ox));
    }
    expect(offsets.size).toBeGreaterThanOrEqual(6);
  });

  /** @returns どこにでも置ける */
  const anywhere = (): boolean => true;

  it('位置・大きさ・向き・色は、ブロックの位置と種で決まる別々の値から作る', () => {
    const out: ParkTreePlacement[] = [];
    /**
     * 傾いた地面の高さ
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const slope = (x: number, y: number): number => x + y;
    for (let i = 0; i < 40; i++) {
      const [cx, cy, seed] = [i * 10 + 5, i * 30 + 15, 1000];
      const before = out.length;
      pushParkTreeInBlock({ cx, cy, size: 10, seed, isClear: anywhere, groundAt: slope }, out);
      /**
       * 用途ごとの 0〜1 の値
       * @param salt 用途の番号
       * @returns 値
       */
      const roll = (salt: number): number => hash2i(cx, cy, seed + salt);
      const [tree] = out.slice(before);
      expect(Boolean(tree)).toBe(roll(101) < PARK_TREE_CHANCE);
      if (!tree) continue;
      const [x, y] = [cx + (roll(103) * 2 - 1) * 3.5, cy + (roll(107) * 2 - 1) * 3.5];
      expect(tree).toEqual({
        x: expect.closeTo(x, 9),
        y: expect.closeTo(y, 9),
        z: expect.closeTo(x + y, 9),
        canopyRadius: expect.closeTo(2.4 + roll(109), 9),
        height: expect.closeTo(6.5 + 1.5 * (roll(109) + roll(113)), 9),
        rotationRad: expect.closeTo(roll(127) * 2 * Math.PI, 9),
        tint: roll(131),
      });
    }
    expect(out.length).toBeGreaterThan(10);
  });

  it('寄せて置くときは、元の位置と中心の間の 35% の所にする', () => {
    /**
     * 1 ブロックに置いた木
     * @param isClear 置いてよい点か
     * @returns 木
     */
    const place = (isClear: (x: number, y: number) => boolean): ParkTreePlacement[] => {
      const out: ParkTreePlacement[] = [];
      for (let i = 0; i < 12; i++) {
        pushParkTreeInBlock({ cx: i * 10 + 5, cy: 5, size: 10, seed: 7, isClear, groundAt: flatGround }, out);
      }
      return out;
    };
    const usual = place(anywhere);
    const tried: Array<[number, number]> = [];
    const near = place((x, y) => {
      tried.push([x, y]);
      return tried.length % 2 === 0;
    });
    expect(near).toHaveLength(usual.length);
    expect(near.length).toBeGreaterThan(3);
    near.forEach((t, i) => {
      const cx = Math.floor(usual[i].x / 10) * 10 + 5;
      expect(t.x - cx).toBeCloseTo((usual[i].x - cx) * 0.35, 9);
      expect(t.y - 5).toBeCloseTo((usual[i].y - 5) * 0.35, 9);
      expect(tried[i * 2]).toEqual([usual[i].x, usual[i].y]);
      expect(tried[i * 2 + 1]).toEqual([t.x, t.y]);
    });
  });

  it('樹冠の半径・高さは決めた範囲に収まり、根元は地面の高さ', () => {
    for (const t of plantGrid(20)) {
      expect(t.canopyRadius).toBeGreaterThanOrEqual(PARK_TREE_RADIUS_MIN);
      expect(t.canopyRadius).toBeLessThanOrEqual(PARK_TREE_RADIUS_MAX);
      expect(t.height).toBeGreaterThanOrEqual(PARK_TREE_HEIGHT_MIN);
      expect(t.height).toBeLessThanOrEqual(PARK_TREE_HEIGHT_MAX);
      expect(t.z).toBe(2);
    }
  });

  // 中心寄りに寄せたときに収まる範囲 [m]（10m ブロック・縁から 1.5m 内側 → 半幅 3.5m）
  const CENTER_BOX = 3.5 * PARK_TREE_RETRY_SPREADS[1];

  it('道路に近くて置けないときは、同じ向きのままブロックの中心寄りへ寄せて置く', () => {
    const all = plantGrid(10);
    const nearCenter = plantGrid(
      10,
      (x, y) => Math.max(Math.abs((x % 10) - 5), Math.abs((y % 10) - 5)) <= CENTER_BOX + 1e-9,
    );
    expect(nearCenter).toHaveLength(all.length);
    for (const t of nearCenter) {
      expect(Math.abs((t.x % 10) - 5)).toBeLessThanOrEqual(CENTER_BOX + 1e-9);
    }
  });

  it('幹を置けない点（道路・歩道の近く）には置かない', () => {
    expect(plantGrid(20, () => false)).toHaveLength(0);
  });

  it('樹冠の断面は下寄りが最も太く、上端ほど細い', () => {
    expect(canopySliceRadius(0.35)).toBe(1);
    expect(canopySliceRadius(0.7)).toBeCloseTo(Math.sqrt(0.75), 9);
    expect(canopySliceRadius(0)).toBeLessThan(1);
    expect(canopySliceRadius(1)).toBeLessThan(canopySliceRadius(0));
    expect(canopySliceRadius(1)).toBeGreaterThan(0);
  });

  it('公園ブロックに木を生成し、公園の地面パッドの上に立て、歩道・車道には置かない', () => {
    const roles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) for (let bx = 0; bx < 20; bx++) roles[`${bx},${by}`] = 'park';
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'park-trees',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 12345,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [
        { id: 'n1', x: 0, y: 100, z: 0 },
        { id: 'n2', x: 200, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
      tileRoles: roles,
    };
    const env = buildProceduralEnvironment(project);
    expect(env.parkTrees.length).toBeGreaterThan(50);
    for (const t of env.parkTrees) expect(Math.abs(t.y - 100)).toBeGreaterThan(9.5);
    expect(env.parkTrees[0].z).toBeCloseTo(0.12, 6);
    // 草と同じく見た目用の生成を省くと木も作らない
    expect(buildProceduralEnvironment(project, { includeVisualDetails: false }).parkTrees).toHaveLength(0);
  });
});

describe('公園の木の描画（§7.2）', () => {
  it('断面テクスチャ: 樹冠のコマは円の外が抜け、中心は葉で埋まり、幹のコマは不透明', () => {
    const data = createTreeTextureData();
    const w = TREE_TEXTURE_CELL * TREE_TEXTURE_CELLS;
    expect(data).toHaveLength(w * TREE_TEXTURE_CELL * 4);
    /**
     * 画素のアルファ
     * @param x X [px]
     * @param y Y [px]
     * @returns アルファ
     */
    const alpha = (x: number, y: number): number => data[(y * w + x) * 4 + 3];
    let centerOpaque = 0;
    for (let s = 0; s < TREE_CANOPY_LAYERS; s++) {
      const x0 = s * TREE_TEXTURE_CELL;
      expect(alpha(x0, 0)).toBe(0);
      expect(alpha(x0 + TREE_TEXTURE_CELL - 1, TREE_TEXTURE_CELL - 1)).toBe(0);
      for (let y = 24; y < 40; y++) for (let x = 24; x < 40; x++) if (alpha(x0 + x, y) > 0) centerOpaque++;
    }
    expect(centerOpaque / (TREE_CANOPY_LAYERS * 16 * 16)).toBeGreaterThan(0.75);
    expect(alpha(TREE_CANOPY_LAYERS * TREE_TEXTURE_CELL + 5, 5)).toBe(255);
  });

  it('ジオメトリ: 幹の板 2 枚 + 樹冠の断面 8 枚、断面は上ほど高く揺れの高さ比を持つ', () => {
    const geo = createTreeGeometry();
    expect(geo.getAttribute('position').count).toBe((2 + TREE_CANOPY_LAYERS) * 4);
    const shellT = geo.getAttribute('aShellT');
    expect(shellT.getX(0)).toBe(0);
    expect(shellT.getX(geo.getAttribute('position').count - 1)).toBe(1);
    const pos = geo.getAttribute('position');
    expect(pos.getY(pos.count - 1)).toBeCloseTo(1, 6);
    expect(geo.getAttribute('normal').getY(0)).toBe(1);
  });

  it('1 チャンクの木は InstancedMesh 1 個で、樹冠の半径・高さへ拡大し、影の中の木は暗くする', () => {
    const wind = { value: 0 };
    expect(buildParkTreeMesh([], wind)).toBeNull();
    const field: ShadowField = {
      polygonCount: 1,
      /**
       * X > 50 が影の中
       * @param x X
       * @returns 影の中なら true
       */
      isShadowedAt: (x) => x > 50,
    };
    const mesh = buildParkTreeMesh([tree(10, 20), tree(60, 20)], wind, field);
    expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(mesh!.count).toBe(2);
    expect(mesh!.name).toBe('parkTreeCanopy');
    // 樹冠は自機を隠しうるので透かし窓の遮蔽判定の対象のまま
    expect(mesh!.userData.noOcclusion).toBeUndefined();
    const m = new THREE.Matrix4();
    mesh!.getMatrixAt(0, m);
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    m.decompose(p, new THREE.Quaternion(), s);
    expect([p.x, p.y, p.z]).toEqual([10, 1, 20]);
    expect(s.y).toBeCloseTo(8, 6);
    expect(s.x).toBeCloseTo(3, 6);
    const lit = new THREE.Color();
    const shaded = new THREE.Color();
    mesh!.getColorAt(0, lit);
    mesh!.getColorAt(1, shaded);
    expect(shaded.g).toBeCloseTo(lit.g * IN_SHADOW_BRIGHTNESS, 5);
    // 全チャンクでマテリアル（シェーダプログラム）を共有する
    expect(mesh!.material).toBe(getParkTreeMaterial(wind));
    expect(getParkTreeMaterial(wind).customProgramCacheKey()).toBe('park-tree-canopy');
  });

  it('木の影: 植生の影のマテリアル（木漏れ日が入る）で、樹冠の中ほどの高さに応じて太陽と反対へずらす', () => {
    expect(buildParkTreeShadowMesh([])).toBeNull();
    const mesh = buildParkTreeShadowMesh([tree(10, 20)]);
    expect(mesh!.material).toBe(getVegetationShadowMaterial());
    expect(mesh!.name).toBe('parkTreeShadow');
    expect(mesh!.userData.noOcclusion).toBe(true);
    const m = new THREE.Matrix4();
    mesh!.getMatrixAt(0, m);
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    expect(Math.sign(p.x - 10)).toBe(Math.sign(SHADOW_DIR.x));
    expect(Math.sign(p.z - 20)).toBe(Math.sign(SHADOW_DIR.y));
    expect(Math.hypot(p.x - 10, p.z - 20)).toBeGreaterThan(1.5);
  });

  it.each([
    ['建物の影 → 木の影', false],
    ['木の影 → 建物の影', true],
  ])('建物の影に落ちた木の影は建物の影よりさらに暗くなる（描く順: %s）', (_, treeFirst) => {
    const building = getWorldShadowMaterial();
    const veg = getVegetationShadowMaterial();
    const onlyBuilding: ShadowPixel = { light: 1, stencil: 0 };
    drawShadowPixel(onlyBuilding, building);
    drawShadowPixel(onlyBuilding, building);
    // 建物の影どうしは二重に濃くならない
    expect(onlyBuilding.light).toBeCloseTo(1 - WORLD_SHADOW_OPACITY, 6);
    // 木漏れ日で最も薄い木の影（不透明度 50%）でも、建物の影より暗い
    const both: ShadowPixel = { light: 1, stencil: 0 };
    const order = treeFirst ? [veg, building, veg] : [building, veg, building, veg];
    for (const m of order) drawShadowPixel(both, m, m === veg ? 0.5 : 1);
    expect(both.light).toBeLessThan(onlyBuilding.light - 0.05);
    // 木の影どうしも二重に濃くならない
    expect(both.light).toBeCloseTo((1 - WORLD_SHADOW_OPACITY) * (1 - WORLD_SHADOW_OPACITY * 0.5), 6);
  });

  it('植生の影の alphaTest は不透明度を掛けた後のアルファより小さい（大きいと影が全部捨てられる）', () => {
    expect(VEGETATION_SHADOW_ALPHA_TEST).toBeLessThan(WORLD_SHADOW_OPACITY);
    expect(getVegetationShadowMaterial().alphaTest).toBe(VEGETATION_SHADOW_ALPHA_TEST);
  });

  it('描画機能 parkTrees は全品質で ON、シーン構築の指定へ渡る', () => {
    for (const q of ['low', 'medium', 'high'] as const) expect(GRAPHICS_FEATURE_DEFAULTS[q].parkTrees).toBe(true);
    expect(toSceneFeatureOptions({ ...GRAPHICS_FEATURE_DEFAULTS.medium, parkTrees: false }, 'medium').parkTrees).toBe(
      false,
    );
  });

  it('shibuya: 指定で公園の木と木の影がチャンクに入り、指定なしでは入らない', async () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, tileRoles: buildParkTileRoles(1, 1) });
    /**
     * 名前ごとの数
     * @param parkTrees 公園の木を描くか
     * @returns 名前 → 数
     */
    const count = async (parkTrees: boolean): Promise<Map<string, number>> => {
      const group = new THREE.Group();
      await populateV3SceneGroup(group, project, { includePickupMarkers: false, parkTrees });
      const names = new Map<string, number>();
      group.traverse((o) => {
        if (o.name) names.set(o.name, (names.get(o.name) ?? 0) + 1);
      });
      return names;
    };
    const on = await count(true);
    expect(on.get('parkTreeCanopy') ?? 0).toBeGreaterThan(0);
    expect(on.get('parkTreeShadow')).toBe(on.get('parkTreeCanopy'));
    const off = await count(false);
    expect(off.get('parkTreeCanopy') ?? 0).toBe(0);
  });
});
