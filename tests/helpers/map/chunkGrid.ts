/**
 * ChunkRenderer 検証用の小さな合成マップと、生成メッシュの読み取りヘルパー
 * 文字グリッドからタイル配列を作り、各オーバーレイ配列を任意に上書き・省略できる。
 */
import * as THREE from 'three';
import { ChunkRenderer } from '../../../src/game-app/engine/world/ChunkRenderer';
import { TerrainAssets } from '../../../src/game-app/engine/world/TerrainAssets';
import { type CityMapData, TileType } from '../../../src/map/MapData';

/** テスト用タイルサイズ（m）。1 以外にして乗除の変異を区別できるようにする */
export const TS = 4;

/** 文字 → タイル種別 */
const CHAR_TILE: Record<string, TileType> = {
  '.': TileType.SIDEWALK,
  R: TileType.ROAD,
  B: TileType.BUILDING,
  P: TileType.PARK,
  W: TileType.WATER,
  L: TileType.RAIL,
  S: TileType.PAINT_SHOP,
  C: TileType.CRUSHER,
};

/** 上書き可能なタイル単位の配列 */
export type LayerKey =
  | 'heights'
  | 'baseElevations'
  | 'slopeTiles'
  | 'elevatedTiles'
  | 'elevatedHeights'
  | 'medianTiles'
  | 'biomes'
  | 'crosswalks'
  | 'roadArrows'
  | 'stopLines';

const LAYER_KEYS: LayerKey[] = [
  'heights',
  'baseElevations',
  'slopeTiles',
  'elevatedTiles',
  'elevatedHeights',
  'medianTiles',
  'biomes',
  'crosswalks',
  'roadArrows',
  'stopLines',
];

/** 配列の上書き指定（undefined を明示すると配列自体を省略する） */
export type LayerOverrides = Partial<Record<LayerKey, number[] | undefined>>;

/**
 * 文字グリッドから合成マップを作る
 * @param rows 各行の文字列（'.' 歩道 / R 道路 / B 建物 / P 公園 / W 水 / L 線路 / S 塗装 / C クラッシャー）
 * @param layers タイル配列の上書き
 * @returns 合成マップ
 */
export function gridMap(rows: string[], layers: LayerOverrides = {}): CityMapData {
  const height = rows.length;
  const width = rows[0].length;
  const tiles = Uint8Array.from(rows.join('').split(''), (ch) => CHAR_TILE[ch]);
  const map: Record<string, unknown> = { id: 'chunk_test', width, height, chunkSize: 8, tileSize: TS, tiles };
  for (const key of LAYER_KEYS) {
    if (key in layers) {
      const v = layers[key];
      map[key] = v === undefined ? undefined : Uint8Array.from(v);
    } else {
      map[key] = new Uint8Array(width * height);
    }
  }
  return map as unknown as CityMapData;
}

/**
 * 自動読み込みしない地形アセットでレンダラーを作る
 * @param map 合成マップ
 * @param timeOfDay 時間帯
 * @returns レンダラーと使用したアセット
 */
export function render(
  map: CityMapData,
  timeOfDay: 'noon' | 'dusk' | 'night' = 'noon',
): { renderer: ChunkRenderer; assets: TerrainAssets } {
  const assets = new TerrainAssets(false);
  return { renderer: new ChunkRenderer(map, timeOfDay, assets), assets };
}

/** 読み取ったインスタンス配置（回転は X=-90° 前提の Z 回転を 90° 単位で表す） */
export interface Placement {
  x: number;
  y: number;
  z: number;
  quarter: number;
}

/**
 * 数値を小数3桁に丸める（-0 は 0 にそろえる）
 * @param v 値
 * @returns 丸めた値
 */
function r3(v: number): number {
  return Math.round(v * 1000) / 1000 + 0;
}

/**
 * インスタンスの行列を位置・回転・スケールへ分解する
 * @param mesh 対象メッシュ
 * @param k インスタンス番号
 * @returns 位置・オイラー角・スケール
 */
export function decompose(
  mesh: THREE.InstancedMesh,
  k: number,
): { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 } {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(k, m);
  const pos = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  m.decompose(pos, q, scale);
  return { pos, rot: new THREE.Euler().setFromQuaternion(q), scale };
}

/**
 * 路面マーキング（X=-90° の板）の配置を一覧化する
 * @param mesh 対象メッシュ
 * @returns 各インスタンスの位置と 90° 単位の Z 回転
 */
export function placements(mesh: THREE.InstancedMesh): Placement[] {
  const out: Placement[] = [];
  for (let k = 0; k < mesh.count; k++) {
    const { pos, rot } = decompose(mesh, k);
    out.push({ x: r3(pos.x), y: r3(pos.y), z: r3(pos.z), quarter: Math.round(rot.z / (Math.PI / 2)) + 0 });
  }
  return out;
}

/**
 * インスタンス色を取得する
 * @param mesh 対象メッシュ
 * @param k インスタンス番号
 * @returns RGB 成分
 */
export function colorAt(mesh: THREE.InstancedMesh, k: number): [number, number, number] {
  const c = new THREE.Color();
  mesh.getColorAt(k, c);
  return [c.r, c.g, c.b];
}

/**
 * 16 進色をレンダラーと同じ色空間の RGB 成分にする
 * @param hex 16 進色
 * @returns RGB 成分
 */
export function hexRgb(hex: number): [number, number, number] {
  const c = new THREE.Color().setHex(hex);
  return [c.r, c.g, c.b];
}

/**
 * RGB 成分の近似一致を検証する
 * @param actual 実際の値
 * @param expected 期待値
 */
export function expectRgb(actual: [number, number, number], expected: [number, number, number]): void {
  for (let i = 0; i < 3; i++) {
    if (Math.abs(actual[i] - expected[i]) > 1e-5) {
      throw new Error(`color[${i}] ${actual[i]} != ${expected[i]} (actual ${actual.join(',')})`);
    }
  }
}

/**
 * 名前付きレイヤーを取得する
 * @param renderer レンダラー
 * @param name レイヤー名
 * @returns InstancedMesh（無ければ undefined）
 */
export function layer(renderer: ChunkRenderer, name: string): THREE.InstancedMesh | undefined {
  return renderer.group.getObjectByName(name) as THREE.InstancedMesh | undefined;
}
