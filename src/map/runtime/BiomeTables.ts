/**
 * バイオームの出現テーブルとチャンクごとの割り当て
 */
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import { BIOME_LIST, type BiomeId, type BiomeSpawnConfig, type CityMapData } from '../MapTypes';

/**
 * マップメタ情報のバイオーム定義からランタイム用出現テーブルを生成する
 * @param project マッププロジェクト
 * @returns バイオーム別出現テーブル
 */
export function buildBiomeSpawnsFromMeta(project: MapProject): Record<BiomeId, BiomeSpawnConfig> {
  const table = {} as Record<BiomeId, BiomeSpawnConfig>;
  for (const b of project.spec.biomes) {
    const pedCounts = {
      civilian: Math.max(0, Math.round(b.civilianCount ?? 0)),
      cop: Math.max(0, Math.round(b.policePedCount ?? 0)),
      car_thief: Math.max(0, Math.round(b.carthiefCount ?? 0)),
      mugger: Math.max(0, Math.round(b.muggerCount ?? 0)),
      side_by_side_walker: Math.max(0, Math.round(b.sideBySideWalkerCount ?? 0)),
      hansya_member: Math.max(0, Math.round(b.hansyaCharCount ?? 0)),
    };
    const totalPeds =
      pedCounts.civilian +
      pedCounts.cop +
      pedCounts.car_thief +
      pedCounts.mugger +
      pedCounts.side_by_side_walker +
      pedCounts.hansya_member;
    const carCounts = {
      good_car: Math.max(0, Math.round(b.goodCarCount ?? 0)),
      bad_car: Math.max(0, Math.round(b.badCarCount ?? 0)),
      police: Math.max(0, Math.round(b.policeCarCount ?? 0)),
      hansya_car: Math.max(0, Math.round(b.hansyaCarCount ?? 0)),
    };
    const totalCars = carCounts.good_car + carCounts.bad_car + carCounts.police + carCounts.hansya_car;
    table[b.id as BiomeId] = {
      car_density: totalCars > 0 ? 600 : 0,
      ped_density: totalPeds > 0 ? 600 : 0,
      car_multiplier: b.carMultiplier ?? 1.0,
      car_counts: carCounts,
      ped_counts: pedCounts,
      good_car_ratio: b.goodCarRatio,
      bad_car_ratio: b.badCarRatio,
      police_car_ratio: b.policeCarRatio,
      hansya_car_ratio: b.hansyaCarRatio,
    };
  }
  return table;
}

/**
 * プロジェクト定義の全バイオームを含むインデックス対応表を構築する
 * @param project マッププロジェクト
 * @returns バイオーム ID 一覧と ID→インデックスのマップ
 */
function buildBiomeIndexMap(project: MapProject): { biomeIds: string[]; idxOf: Map<string, number> } {
  const biomeIds = [...BIOME_LIST] as string[];
  const idxOf = new Map<string, number>(biomeIds.map((id, idx) => [id, idx]));
  for (const b of project.spec.biomes) {
    if (!idxOf.has(b.id)) {
      idxOf.set(b.id, biomeIds.length);
      biomeIds.push(b.id);
    }
  }
  return { biomeIds, idxOf };
}

/**
 * chunkBiomes の設定を CityMapData.biomes へ同期する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function applyChunkBiomes(cityMap: CityMapData, project: MapProject, ts: number): void {
  const { biomeIds, idxOf } = buildBiomeIndexMap(project);
  cityMap.biomeIds = biomeIds;
  const chunkBiomes = project.chunkBiomes;
  if (!chunkBiomes) return;
  for (let ty = 0; ty < cityMap.height; ty++) {
    const cy = Math.floor((ty * ts) / CHUNK_METERS);
    for (let tx = 0; tx < cityMap.width; tx++) {
      const cx = Math.floor((tx * ts) / CHUNK_METERS);
      const bId = chunkBiomes[`${cx},${cy}`];
      const resolved = bId !== undefined ? idxOf.get(bId) : undefined;
      if (resolved !== undefined) {
        cityMap.biomes[ty * cityMap.width + tx] = resolved;
      }
    }
  }
}
