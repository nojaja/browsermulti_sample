/**
 * マップ定義マスターデータ（マップファイル側で保持）
 */

/** マップ識別子 */
export type MapId = 'shibuya' | 'shinjuku' | 'tokyo' | 'yamanote_full' | 'test_layers';

/** マップ仕様定義 */
export interface MapSpec {
  /** マップ識別子 */
  id: MapId;
  /** ロビー画面等に表示するマップ名称 */
  name: string;
  /** マップの特徴・推奨人数の説明文 */
  description: string;
  /** マップ横幅（タイル数。1タイル = 4.0m） */
  width: number;
  /** マップ縦幅（タイル数。1タイル = 4.0m） */
  height: number;
  /** プロシージャル生成用の乱数シード値 */
  seed: number;
  /** 山手線などの環状鉄道が走行するか */
  hasCircularTrain: boolean;
}

/** 利用可能な全マップ仕様一覧 */
export const MAPS: MapSpec[] = [
  {
    id: 'shibuya',
    name: '渋谷スクランブル・アリーナ',
    description: '密集商業ビルと交差点での乱戦向き（1〜6人）',
    width: 96,
    height: 96,
    seed: 101,
    hasCircularTrain: false,
  },
  {
    id: 'shinjuku',
    name: '新宿西口・歌舞伎町エリア',
    description: '高層ビル街とネオン路地裏の二面性（2〜6人）',
    width: 112,
    height: 112,
    seed: 202,
    hasCircularTrain: false,
  },
  {
    id: 'tokyo',
    name: '東京・皇居外苑エリア',
    description: '広い大通りとお濠を巡る高速チェイス（2〜6人）',
    width: 128,
    height: 96,
    seed: 303,
    hasCircularTrain: false,
  },
  {
    id: 'yamanote_full',
    name: '山手線 全域マップ',
    description: '環状列車が走るフルスケール都市（4〜6人/探索）',
    width: 320,
    height: 560,
    seed: 404,
    hasCircularTrain: true,
  },
  {
    id: 'test_layers',
    name: 'テスト区画（坂・段差・3レイヤー検証）',
    description: '坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ',
    width: 96,
    height: 96,
    seed: 505,
    hasCircularTrain: true,
  },
];

let catalogLoadPromise: Promise<MapSpec[]> | null = null;

/**
 * ビルド時に生成された public/maps/v3/index.json からマップ一覧を読み込み MAPS を更新する
 * @returns 読み込み後のマップ一覧（同時呼び出しは同じ Promise を共有する）
 */
export function loadMapCatalog(): Promise<MapSpec[]> {
  if (typeof fetch !== 'function') {
    return Promise.resolve(MAPS);
  }
  if (!catalogLoadPromise) {
    catalogLoadPromise = fetch('./maps/v3/index.json')
      .then(async (res) => {
        if (!res.ok) return MAPS;
        const list = (await res.json()) as Array<MapSpec & { file?: string }>;
        if (Array.isArray(list) && list.length > 0) {
          MAPS.splice(0, MAPS.length, ...list);
        }
        return MAPS;
      })
      .catch(() => MAPS);
  }
  return catalogLoadPromise;
}
