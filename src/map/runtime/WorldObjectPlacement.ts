/**
 * 配置オブジェクトと信号機をランタイムの一覧とタイルへ反映する
 */
import { collectTrafficSignalJunctions } from '../../domain/index';
import { SCRAMBLE_SIGNAL_CYCLE_SEC, SIGNAL_CYCLE_SEC } from '../../domain/road/signalTiming';
import type { MapProject } from '../../domain/schema/mapSchema';
import { type CityMapData, TileType, type WeaponId } from '../MapTypes';

/**
 * 配置オブジェクト（アイテム・施設・信号）をランタイムの各一覧とタイルへ反映する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function applyWorldObjects(cityMap: CityMapData, project: MapProject, ts: number): void {
  // ゲーム本体では自動生成を行わず、project.objects に手動配置されたオブジェクトのみを反映する
  cityMap.pickupSpawns = [];
  cityMap.trafficLightZones = [];
  cityMap.paintShops = [];
  cityMap.crushers = [];
  for (const [i, tile] of cityMap.tiles.entries()) {
    if (tile === TileType.PAINT_SHOP || tile === TileType.CRUSHER) cityMap.tiles[i] = TileType.PARK;
  }
  for (const obj of project.objects ?? []) {
    const tx = Math.max(0, Math.min(cityMap.width - 1, Math.floor(obj.x / ts)));
    const ty = Math.max(0, Math.min(cityMap.height - 1, Math.floor(obj.y / ts)));
    const tileIdx = ty * cityMap.width + tx;
    switch (obj.kind) {
      case 'pickup_weapon':
        cityMap.pickupSpawns.push({
          id: obj.id,
          x: obj.x,
          y: obj.y,
          kind: 'weapon',
          weaponId: (obj.weaponId as WeaponId | undefined) ?? 'pistol',
        });
        break;
      case 'pickup_health':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'health' });
        break;
      case 'pickup_armor':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'armor' });
        break;
      case 'pickup_powerup':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'powerup', powerupType: 'invuln' });
        break;
      case 'paint_shop':
        cityMap.paintShops.push({ x: obj.x, y: obj.y });
        cityMap.tiles[tileIdx] = TileType.PAINT_SHOP;
        break;
      case 'crusher':
        cityMap.crushers.push({ x: obj.x, y: obj.y });
        cityMap.tiles[tileIdx] = TileType.CRUSHER;
        break;
      case 'vehicle':
        cityMap.vehicleSpawns.push({
          id: obj.id,
          x: obj.x,
          y: obj.y,
          z: obj.heightMode === 'manual' ? obj.z : undefined,
          angle: obj.rotationRad ?? 0,
          category: obj.subKind ?? 'taxi',
        });
        break;
      default:
        break;
    }
  }
  applyProceduralTrafficLights(cityMap, project);
}

/**
 * 交差点のプロシージャル判定から信号機ゾーンを生成する
 * @param cityMap コンパイル済みマップ
 * @param project v3 マッププロジェクト
 */
function applyProceduralTrafficLights(cityMap: CityMapData, project: MapProject): void {
  const signals = collectTrafficSignalJunctions(project.nodes, project.edges);
  for (const sig of signals) {
    cityMap.trafficLightZones.push({
      id: `tl_${sig.nodeId}`,
      x: sig.x,
      y: sig.y,
      radius: sig.radius,
      cycleSec: sig.isScramble ? SCRAMBLE_SIGNAL_CYCLE_SEC : SIGNAL_CYCLE_SEC,
      phaseOffsetSec: sig.phaseOffsetSec,
      ...(sig.isScramble ? { isScramble: true } : {}),
    });
  }
  // スクランブル指定が 2 枝等の非信号交差点に付いている場合もスクランブル信号ゾーンを補完する
  for (const node of project.nodes) {
    if (node.override !== 'scramble') continue;
    if (cityMap.trafficLightZones.some((tl) => Math.hypot(tl.x - node.x, tl.y - node.y) <= 24)) continue;
    cityMap.trafficLightZones.push({
      id: `tl_scramble_${node.id}`,
      x: node.x,
      y: node.y,
      radius: 24,
      cycleSec: SCRAMBLE_SIGNAL_CYCLE_SEC,
      phaseOffsetSec: 0,
      isScramble: true,
    });
  }
}
