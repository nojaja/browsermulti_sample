// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BuildingSignagePlacement } from '../../../src/domain/placement/buildingSignage';
import type { ParkingLotDescriptor } from '../../../src/domain/placement/parkingLots';
import type { BusStopPlacement } from '../../../src/domain/road/busStops';
import { describeVertices } from '../../helpers/rendering/meshText';
import { installRecordingCanvas2d, type RecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';
import { compileShader } from '../../helpers/rendering/shaderHarness';

const STOP = { poleX: 10, poleY: 20, poleZ: 3, poleAngle: 0.6 } as BusStopPlacement;

const SIGN = {
  cx: 0,
  cy: 0,
  kind: 'facade_banner',
  x: 10,
  y: 20,
  zBottom: 3,
  zTop: 6,
  width: 2,
  angleRad: 0,
  variant: 0,
  colorHex: 0xffffff,
} as BuildingSignagePlacement;

/** 道路が +Y 側にある 6m 四方の駐車場（枠は 2 つで、片方は車止めが入らない狭い枠） */
const LOT = {
  cx: 0,
  cy: 0,
  bx: 0,
  by: 0,
  x: 100,
  y: 200,
  w: 6,
  d: 6,
  baseZ: 3,
  facingRad: Math.PI / 2,
  stalls: [
    { localX: -1, localY: -0.5, width: 2.5, depth: 4.5, index: 1, flapRaised: true },
    { localX: 1.5, localY: -0.5, width: 1.6, depth: 4.5, index: 2, flapRaised: false },
  ],
  signPos: { localX: -2.5, localY: 2.5 },
  payMachinePos: { localX: 2.5, localY: 2 },
  lightPositions: [{ localX: 2.5, localY: -2.5 }],
  isVacant: true,
} as ParkingLotDescriptor;

/**
 * 看板・バス停は材質を 1 度だけ作るので、テストごとに読み込み直す
 * @returns 読み込んだモジュール
 */
async function loadMeshes() {
  vi.resetModules();
  const [bus, signage, parking] = await Promise.all([
    import('../../../src/map/roads/BusStopMesh'),
    import('../../../src/map/buildings/BuildingSignageMesh'),
    import('../../../src/map/roads/ParkingLotMesh'),
  ]);
  return { ...bus, ...signage, ...parking };
}

/**
 * 描画命令の記録を始める
 * @returns 記録
 */
function recordCanvas(): RecordingCanvas2d {
  return installRecordingCanvas2d(HTMLCanvasElement.prototype);
}

/**
 * 頂点属性を、四角形（6 頂点）ごとに切り分ける
 * @param mesh メッシュ
 * @param name 属性の名前
 * @returns 四角形ごとの値の並び
 */
function quadsOf(mesh: THREE.Mesh, name: string): number[][] {
  const { array, itemSize } = mesh.geometry.getAttribute(name);
  const size = itemSize * 6;
  return Array.from({ length: array.length / size }, (_, i) => Array.from(array.slice(i * size, (i + 1) * size)));
}

/**
 * 四角形ごとの範囲・表の向き・色（駐車場の中心と床の高さを原点にする）
 * @param mesh 駐車場のメッシュ
 * @returns 1 面 1 行の説明
 */
function describeFaces(mesh: THREE.Mesh): string[] {
  const colors = quadsOf(mesh, 'color');
  return quadsOf(mesh, 'position').map((quad, i) => {
    const points = [0, 3, 6, 9, 12, 15].map(
      (k) => new THREE.Vector3(quad[k] - 100, quad[k + 1] - 3, quad[k + 2] - 200),
    );
    const box = new THREE.Box3().setFromPoints(points);
    const normal = new THREE.Triangle(points[0], points[1], points[2]).getNormal(new THREE.Vector3());
    const [x, z, y] = (['x', 'y', 'z'] as const).map(
      (axis) => `${(box.min[axis] + 0).toFixed(3)}..${(box.max[axis] + 0).toFixed(3)}`,
    );
    const facing = normal.toArray().map((v) => Math.round(v) + 0);
    return `x ${x} y ${y} z ${z} n ${facing} #${new THREE.Color().fromArray(colors[i]).getHexString()}`;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('コインパーキングの形', () => {
  it('舗装・柵・枠・看板・精算機・照明の各面を保つ', async () => {
    const { buildParkingLotsMesh } = await loadMeshes();
    const mesh = buildParkingLotsMesh([LOT]) as THREE.Mesh;
    expect(describeFaces(mesh)).toMatchSnapshot();
    expect(mesh.name).toBe('parkingLots');
    expect(mesh.userData.noOcclusion).toBe(true);
  });

  it('敷地いっぱいに舗装し、床から 5cm 浮かせる', async () => {
    const { buildParkingLotsMesh } = await loadMeshes();
    const [ground] = describeFaces(buildParkingLotsMesh([LOT]) as THREE.Mesh);
    expect(ground).toMatch(/^x -3\.000\.\.3\.000 y -3\.000\.\.3\.000 z 0\.050\.\.0\.050 n /);
  });

  it('車止めは、左右 85cm ずつの幅がある枠にだけ置く', async () => {
    const { buildParkingLotsMesh } = await loadMeshes();
    /**
     * 枠 1 つの駐車場の面の数
     * @param width 枠の幅 [m]
     * @returns 面の数
     */
    const faces = (width: number) =>
      describeFaces(buildParkingLotsMesh([{ ...LOT, stalls: [{ ...LOT.stalls[0], width }] }]) as THREE.Mesh).length;
    // 車止め 2 本 × 部品 2 個 × 5 面
    expect(faces(1.72) - faces(1.68)).toBe(20);
  });

  it('満車のときは表示灯だけが赤に変わる', async () => {
    const { buildParkingLotsMesh } = await loadMeshes();
    const vacant = describeFaces(buildParkingLotsMesh([LOT]) as THREE.Mesh);
    const full = describeFaces(buildParkingLotsMesh([{ ...LOT, isVacant: false }]) as THREE.Mesh);
    const changed = full.filter((line, i) => line !== vacant[i]);
    expect(changed).toHaveLength(5);
    expect(changed.every((line) => line.endsWith('#ef4444'))).toBe(true);
    expect(vacant.filter((line) => line.endsWith('#22c55e'))).toHaveLength(5);
  });

  it('地面の高さが分かるときは、敷地の中心の高さに合わせる', async () => {
    const { buildParkingLotsMesh } = await loadMeshes();
    const groundAt = vi.fn(() => 8);
    const mesh = buildParkingLotsMesh([LOT], groundAt) as THREE.Mesh;
    expect(groundAt.mock.calls).toEqual([[100, 200]]);
    expect(mesh.geometry.getAttribute('position').getY(0)).toBeCloseTo(8.05, 5);
  });
});

describe('バス停の標識柱の形', () => {
  it('基礎・柱・パネル枠・円盤の頂点と色を保つ', async () => {
    recordCanvas();
    const { buildBusStopPolesGroup } = await loadMeshes();
    const group = buildBusStopPolesGroup([STOP]) as THREE.Group;
    expect(group.name).toBe('busStopPoles');
    expect(group.children.map((child) => child.name)).toEqual(['busStopFrames', 'busStopDiscs', 'busStopPanels']);
    expect(describeVertices(group.children[0] as THREE.Mesh)).toMatchSnapshot();
  });

  it.each([
    // 円盤: 厚み 4cm の半分 + 2mm、中心の高さ 2.3 - 0.2
    ['円盤', 1, 0.022, 2.1],
    // パネル: 厚み 4.5cm の半分 + 2mm、中心の高さ 0.78 + 1.04 / 2
    ['パネル', 2, 0.0245, 1.3],
  ])('%sを、柱の表と裏へ外向きに貼る', async (_name, index, offset, height) => {
    recordCanvas();
    const { buildBusStopPolesGroup } = await loadMeshes();
    const group = buildBusStopPolesGroup([STOP, { ...STOP, poleX: 50 }]) as THREE.Group;
    const faces = group.children[index] as THREE.InstancedMesh;
    expect(faces.count).toBe(4);
    expect(faces.boundingSphere?.radius).toBeGreaterThan(20);
    for (const [i, x, angle] of [
      [0, 10, 0.6],
      [1, 10, 0.6 + Math.PI],
      [2, 50, 0.6],
      [3, 50, 0.6 + Math.PI],
    ]) {
      const matrix = new THREE.Matrix4();
      faces.getMatrixAt(i, matrix);
      const position = new THREE.Vector3().setFromMatrixPosition(matrix);
      const normal = new THREE.Vector3(0, 0, 1).transformDirection(matrix);
      const expected = [x + Math.cos(angle) * offset, 3 + height, 20 + Math.sin(angle) * offset];
      position.toArray().forEach((v, k) => expect(v).toBeCloseTo(expected[k], 4));
      [Math.cos(angle), 0, Math.sin(angle)].forEach((v, k) => expect(normal.toArray()[k]).toBeCloseTo(v, 5));
    }
  });

  it('表示面は直径 40cm の円と、枠より 2cm 小さい板で、両面を描く', async () => {
    recordCanvas();
    const { buildBusStopPolesGroup } = await loadMeshes();
    const group = buildBusStopPolesGroup([STOP]) as THREE.Group;
    const [disc, panel] = group.children.slice(1) as THREE.InstancedMesh[];
    expect((disc.geometry as THREE.CircleGeometry).parameters).toMatchObject({ radius: 0.2, segments: 20 });
    const { width, height } = (panel.geometry as THREE.PlaneGeometry).parameters;
    expect([width, height]).toEqual([expect.closeTo(0.38, 9), expect.closeTo(1.02, 9)]);
    const materials = [disc, panel].map((mesh) => mesh.material as THREE.MeshLambertMaterial);
    expect(materials.map((m) => [m.side, m.alphaTest, m.color.getHex(), m.map?.colorSpace])).toEqual([
      [THREE.DoubleSide, 0.2, 0xffffff, THREE.SRGBColorSpace],
      [THREE.DoubleSide, 0, 0xffffff, THREE.SRGBColorSpace],
    ]);
  });

  it('表示面の形と材質は、2 回目からも同じものを使う', async () => {
    recordCanvas();
    const { buildBusStopPolesGroup } = await loadMeshes();
    const [a, b] = [1, 2].map(() => (buildBusStopPolesGroup([STOP]) as THREE.Group).children[1] as THREE.InstancedMesh);
    expect(b.geometry).toBe(a.geometry);
    expect(b.material).toBe(a.material);
  });

  it.each([
    ['ブラウザの外', () => vi.stubGlobal('document', undefined)],
    ['Canvas を使えない環境', () => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)],
  ])('%sでは、絵の代わりに単色で塗る', async (_name, disable) => {
    const { buildBusStopPolesGroup } = await loadMeshes();
    disable();
    const faces = (buildBusStopPolesGroup([STOP]) as THREE.Group).children.slice(1) as THREE.InstancedMesh[];
    const materials = faces.map((mesh) => mesh.material as THREE.MeshLambertMaterial);
    expect(materials.map((m) => [m.map, m.color.getHex()])).toEqual([
      [null, 0x1f7a3e],
      [null, 0xeef3ee],
    ]);
  });

  it('円盤と時刻表の絵を保つ', async () => {
    const canvas = recordCanvas();
    const { buildBusStopPolesGroup } = await loadMeshes();
    buildBusStopPolesGroup([STOP]);
    expect(canvas.canvases.map(({ width, height }) => [width, height])).toEqual([
      [256, 256],
      [160, 416],
    ]);
    expect(canvas.log).toMatchSnapshot();
  });

  it('影は、40cm 角の基礎と、その上の幅 40cm・厚み 8.5cm の標識で作る', async () => {
    const { busStopShadowCasters } = await loadMeshes();
    const casters = busStopShadowCasters({ ...STOP, poleAngle: 0 });
    /**
     * 多角形の外形の大きさ
     * @param polygon 多角形
     * @returns [X 方向, Y 方向]
     */
    const size = (polygon: ReadonlyArray<readonly [number, number]>) =>
      [0, 1].map((axis) => {
        const values = polygon.map((p) => p[axis]);
        return expect.closeTo(Math.max(...values) - Math.min(...values), 9);
      });
    expect([0.4, 0.4]).toEqual(size(casters[0].polygon));
    expect([0.085, 0.4]).toEqual(size(casters[1].polygon));
    expect(casters.map((c) => [c.baseHeight, c.height])).toEqual([
      [3, 3.3],
      [3.3, 5.3],
    ]);
  });
});

describe('建物の看板の形', () => {
  it('壁の看板は、表示面と、壁へ 22cm 戻る暗い上枠の 2 面にする', async () => {
    recordCanvas();
    const { buildBuildingSignageMesh } = await loadMeshes();
    const mesh = buildBuildingSignageMesh([SIGN]) as THREE.Mesh;
    const [face, frame] = quadsOf(mesh, 'position');
    // +X を向く壁では、正面から見た左が +Y
    expect(face).toEqual([10, 3, 21, 10, 3, 19, 10, 6, 19, 10, 3, 21, 10, 6, 19, 10, 6, 21]);
    const back = expect.closeTo(9.78, 5);
    expect(frame).toEqual([10, 6, 21, 10, 6, 19, back, 6, 19, 10, 6, 21, back, 6, 19, back, 6, 21]);
    const [faceColor, frameColor] = quadsOf(mesh, 'color');
    expect(new Set(faceColor)).toEqual(new Set([1]));
    expect(frameColor).toEqual(frameColor.map(() => expect.closeTo(0.45, 6)));
    expect(mesh.name).toBe('buildingSignage');
    expect(mesh.userData.noOcclusion).toBe(true);
    expect(mesh.geometry.boundingSphere).not.toBeNull();
  });

  it.each([
    ['壁の看板', { kind: 'vertical_sign' }],
    ['突き出し看板', { kind: 'vertical_sign', projecting: true, depth: 1.4 }],
    ['奥行きの指定が無い突き出し看板', { kind: 'vertical_sign', projecting: true }],
  ] as const)('斜めの%sの頂点と色と絵の位置を保つ', async (_name, over) => {
    recordCanvas();
    const { buildBuildingSignageMesh } = await loadMeshes();
    const sign = { ...SIGN, angleRad: 0.6, colorHex: 0x3366cc, variant: 3, ...over };
    const mesh = buildBuildingSignageMesh([sign]) as THREE.Mesh;
    expect(describeVertices(mesh)).toMatchSnapshot();
  });

  it.each([
    // 絵は上半分に帯看板 2×2、下半分に縦長 8 列。UV は下が 0
    ['facade_banner', 0, [0, 0.75, 0.5, 1]],
    ['facade_banner', 1, [0.5, 0.75, 1, 1]],
    ['facade_banner', 2, [0, 0.5, 0.5, 0.75]],
    ['facade_banner', 7, [0.5, 0.5, 1, 0.75]],
    ['vertical_sign', 5, [0.625, 0, 0.75, 0.5]],
  ] as const)('%s の %i 番の絵の範囲を使う', async (kind, variant, expected) => {
    recordCanvas();
    const { buildBuildingSignageMesh } = await loadMeshes();
    const [uv] = quadsOf(buildBuildingSignageMesh([{ ...SIGN, kind, variant }]) as THREE.Mesh, 'uv');
    expect([uv[0], uv[1], uv[4], uv[5]]).toEqual(expected);
  });

  it('看板の絵を 512px 四方に描く', async () => {
    const canvas = recordCanvas();
    const { getBuildingSignageMaterial } = await loadMeshes();
    const material = getBuildingSignageMaterial();
    expect(getBuildingSignageMaterial()).toBe(material);
    expect(canvas.canvases.map(({ width, height }) => [width, height])).toEqual([[512, 512]]);
    expect(material).toMatchObject({ vertexColors: false, side: THREE.DoubleSide });
    expect(canvas.log).toMatchSnapshot();
  });

  it('絵を描けない環境では、頂点の色で塗る', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { getBuildingSignageMaterial } = await loadMeshes();
    expect(getBuildingSignageMaterial()).toMatchObject({ map: null, vertexColors: true });
  });

  it('夜の強さを 0〜1 に収め、描画中の看板へ伝える', async () => {
    recordCanvas();
    const meshes = await loadMeshes();
    const material = meshes.getBuildingSignageMaterial();
    const shader = compileShader(material, undefined, 'void main() {\n#include <dithering_fragment>\n}');
    expect(shader.fragmentShader).toBe(
      'uniform float uSignageNight;\nvoid main() {\ngl_FragColor.rgb *= mix(0.68, 0.94, uSignageNight);\n#include <dithering_fragment>\n}',
    );
    expect(material.customProgramCacheKey()).toContain('|buildingSignageGlow');
    expect(material.userData.buildingSignageGlow).toBe(true);
    expect(meshes.getBuildingSignageNightStrength()).toBe(0);
    for (const [given, used] of [
      [0.4, 0.4],
      [-1, 0],
      [3, 1],
    ]) {
      meshes.setBuildingSignageNightStrength(given);
      expect(meshes.getBuildingSignageNightStrength()).toBe(used);
      expect(shader.uniforms.uSignageNight.value).toBe(used);
    }
  });
});
