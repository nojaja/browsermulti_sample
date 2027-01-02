// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StationMaterial, StationSign, StationSolid } from '../../../src/domain/rail/stationStructure';
import { buildStationGroup, stationShadowCasters } from '../../../src/map/buildings/StationMesh';
import { installRecordingCanvas2d, type RecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';

let canvas: RecordingCanvas2d;

beforeEach(() => {
  canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** 長さ 6m・幅 2m で、始端から終端へ 1m 上がる部材 */
const SLOPE: StationSolid = {
  material: 'platform',
  base: [
    [10, 20],
    [10, 22],
    [16, 22],
    [16, 20],
  ],
  bottom: [3, 4],
  top: [5, 6.5],
};

/** 素材ごとの色 */
const COLORS: Record<StationMaterial, number> = {
  platform: 0xa9adb0,
  edge: 0xf4f4f0,
  tactile: 0xe8b414,
  wall: 0xd9dcdb,
  roof: 0x9fb0ba,
  rib: 0xd5dde1,
  skylight: 0x7fa6b8,
  fascia: 0x1f8f4d,
  steel: 0x7d8a94,
  deck: 0xb4aea4,
  house: 0xe6e0d4,
  glass: 0x35566b,
  stairs: 0x5d6469,
};

/**
 * 駅名の看板
 * @param over 変える項目
 * @returns 看板
 */
function sign(over: Partial<StationSign> = {}): StationSign {
  return { style: 'board', name: '試験', x: 30, y: 40, z: 8, facing: 0, width: 2, height: 1, ...over };
}

/**
 * 駅を作り、部材のメッシュと看板の面へ分ける
 * @param solids 部材
 * @param signs 看板
 * @returns 部材のメッシュと看板の面
 */
function build(solids: StationSolid[], signs: StationSign[] = []) {
  const group = buildStationGroup({ solids, signs });
  if (!group) throw new Error('駅が無い');
  const [body, ...faces] = group.children as Array<THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>>;
  return { group, body, faces };
}

/**
 * メッシュの頂点（ワールドの X・Y・高さ）
 * @param mesh メッシュ
 * @returns 頂点
 */
function pointsOf(mesh: THREE.Mesh): number[][] {
  const pos = mesh.geometry.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) =>
    [pos.getX(i), pos.getZ(i), pos.getY(i)].map((v) => Number(v.toFixed(3))),
  );
}

/**
 * 点の一覧を重複なく並べる
 * @param points 点
 * @returns 文字列にした点
 */
function distinct(points: number[][]): string[] {
  return [...new Set(points.map(String))].sort();
}

describe('駅の部材', () => {
  it('始端と終端で高さの違う箱を、6 つの面で囲む', () => {
    const { group, body } = build([SLOPE]);
    expect([group.name, body.name]).toEqual(['station', 'stationStructure']);
    const points = pointsOf(body);
    const corners = SLOPE.base.flatMap(([x, y], i) => {
      const end = i < 2 ? 0 : 1;
      return [SLOPE.bottom[end], SLOPE.top[end]].map((z) => [x, y, z]);
    });
    expect(distinct(points)).toEqual(distinct(corners));
    // 2 枚の三角形ごとに 1 つの面。どの面も別の 4 隅を使う
    const faces = Array.from({ length: points.length / 6 }, (_, i) => distinct(points.slice(i * 6, i * 6 + 6)));
    expect(faces.map((f) => f.length)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(new Set(faces.map(String)).size).toBe(6);
  });

  it('面の表と裏は、側面・上面・下面でそろう', () => {
    const { body } = build([{ ...SLOPE, bottom: [3, 3], top: [5, 5] }]);
    const [points, normal] = [pointsOf(body), body.geometry.getAttribute('normal')];
    const facing = points.map(([x, y, z], i) =>
      Math.sign((x - 13) * normal.getX(i) + (y - 21) * normal.getZ(i) + (z - 4) * normal.getY(i)),
    );
    // 並びの向きは全部の面でそろう
    expect(new Set(facing).size).toBe(1);
  });

  it('素材ごとの色を付ける', () => {
    const materials = Object.keys(COLORS) as StationMaterial[];
    const { body } = build(materials.map((material) => ({ ...SLOPE, material })));
    const color = body.geometry.getAttribute('color');
    const actual = materials.map((_, i) => {
      const at = i * 36;
      return new THREE.Color(color.getX(at), color.getY(at), color.getZ(at)).getHex();
    });
    expect(actual).toEqual(materials.map((m) => COLORS[m]));
  });

  it('部材か看板のどちらかがあれば駅を作り、どちらも無ければ作らない', () => {
    expect(buildStationGroup({ solids: [], signs: [] })).toBeNull();
    expect(build([SLOPE]).faces).toHaveLength(0);
    expect(build([], [sign()]).faces).toHaveLength(1);
  });
});

describe('駅名の看板', () => {
  it('絵より上下左右に 8cm 大きい、厚さ 16cm の板を付ける', () => {
    const { body } = build([], [sign({ facing: Math.PI / 2 })]);
    const points = pointsOf(body);
    expect([0, 1, 2].map((axis) => points.map((p) => p[axis])).map((v) => [Math.min(...v), Math.max(...v)])).toEqual([
      [28.92, 31.08],
      [39.92, 40.08],
      [7.42, 8.58],
    ]);
    const color = body.geometry.getAttribute('color');
    expect(new THREE.Color(color.getX(0), color.getY(0), color.getZ(0)).getHex()).toBe(0x3b444b);
  });

  it.each([0, 0.7, Math.PI / 2, -2])('絵の面は板から 2cm 浮かせ、正面の向き %f へ向ける', (facing) => {
    const [face] = build([], [sign({ facing })]).faces;
    const normal = new THREE.Vector3(0, 0, 1).applyEuler(face.rotation);
    expect([normal.x, normal.z]).toEqual([expect.closeTo(Math.cos(facing), 9), expect.closeTo(Math.sin(facing), 9)]);
    expect(face.position.toArray()).toEqual([
      expect.closeTo(30 + Math.cos(facing) * 0.1, 9),
      8,
      expect.closeTo(40 + Math.sin(facing) * 0.1, 9),
    ]);
    face.geometry.computeBoundingBox();
    expect(face.geometry.boundingBox?.max.toArray()).toEqual([1, 0.5, 0]);
  });

  it('ホームの駅名標は、白地に駅名と、線路の色の帯を描く', () => {
    build([], [sign({ name: '駅名標', width: 3, height: 1 })]);
    expect(canvas.canvases[0]).toMatchObject({ width: 192, height: 64 });
    expect(canvas.opsOf(0)).toEqual([
      'textAlign=center',
      'textBaseline=middle',
      'fillStyle=#fbfbf8',
      'fillRect(0,0,192,64)',
      'fillStyle=#1f8f4d',
      'fillRect(0,46.08,192,8.32)',
      'fillStyle=#14532d',
      'fillRect(84.48,46.08,23.04,8.32)',
      'fillStyle=#16191c',
      'font=bold 28px sans-serif',
      'fillText(駅名標,96,24.32,172.8)',
    ]);
  });

  it('入口の看板は、緑地に「駅」を付けた名前を描く', () => {
    build([], [sign({ style: 'gate', name: '入口', width: 5, height: 1.5 })]);
    expect(canvas.canvases[0]).toMatchObject({ width: 320, height: 96 });
    expect(canvas.opsOf(0)).toEqual([
      'textAlign=center',
      'textBaseline=middle',
      'fillStyle=#14703c',
      'fillRect(0,0,320,96)',
      'fillStyle=#f7f9f5',
      'fillRect(0,82.56,320,5.76)',
      'font=bold 58px sans-serif',
      'fillText(入口駅,160,43.2,294.4)',
    ]);
  });

  it('夜も読めるように絵を弱く光らせ、裏からも見えるようにする', () => {
    const { material } = build([], [sign({ name: '光る' })]).faces[0];
    expect(material.map).toBeInstanceOf(THREE.CanvasTexture);
    expect(material.emissiveMap).toBe(material.map);
    expect([material.emissive.getHex(), material.emissiveIntensity]).toEqual([0xffffff, 0.35]);
    expect(material.side).toBe(THREE.DoubleSide);
  });

  it('駅名・種類・大きさが同じ看板だけが、絵を共有する', () => {
    const base = sign({ name: '共有' });
    const variants = [
      { ...base, x: 99, facing: 2 },
      { ...base, name: '別の駅' },
      { ...base, style: 'gate' as const },
      { ...base, width: 2.5 },
      { ...base, height: 1.5 },
    ];
    const materials = build([], [base, ...variants]).faces.map((f) => f.material);
    expect(materials.map((m) => materials.indexOf(m))).toEqual([0, 0, 2, 3, 4, 5]);
    expect(canvas.canvases).toHaveLength(5);
  });
});

describe('駅が落とす影', () => {
  it('床・屋根・人工地盤・駅舎だけが、地面からの高さで影を落とす', () => {
    const materials = Object.keys(COLORS) as StationMaterial[];
    const ground = vi.fn((x: number, y: number) => (x === 10 && y === 20 ? 2 : 99));
    const casters = materials.map((material) => stationShadowCasters([{ ...SLOPE, material }], ground));
    expect(materials.filter((_, i) => casters[i].length > 0)).toEqual(['platform', 'roof', 'deck', 'house']);
    expect(casters[0]).toEqual([{ polygon: SLOPE.base, height: 4.5, baseHeight: 1 }]);
  });

  it('地面より下へ延びる部材は、地面から影を落とす', () => {
    expect(stationShadowCasters([SLOPE], () => 3.5)[0]).toMatchObject({ height: 3, baseHeight: 0 });
  });
});
