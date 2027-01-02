import type { WheelSurface } from '../../../domain/road/walkSurface';
import { TileType } from '../../../map/MapTypes';
import type { VehicleCategory } from '../../game/GameTypes';
import type { VehicleActor } from '../../game/VehicleActor';
import type { WorldState } from '../../game/WorldState';
import { computeDopplerRatio, type MovingPoint } from './Doppler';
import { computeVehicleTireAudioScale } from './SoundModel';
import { normalizeVehicleGain } from './VehicleEngineMix';

/** 車体付近で聞こえる低域・粒立ち・高域 [Hz] と、踏面の周期 [回/m]・振幅 */
const SURFACES = {
  road: [155, 950, 2900, 12, 0.064],
  sidewalk: [210, 1380, 3950, 2.5, 0.24],
  park: [110, 490, 1600, 5, 0.32],
  rail: [180, 1650, 4400, 1.6, 0.42],
} as const;
const RANGE = 70;
const MAX_ROAD_VOICES = 8;

/** 接地中の他車 1 台分の音。速度は実速度、周波数にはドップラー効果を含める。 */
export interface RoadNoisePlayback {
  vehicleId: string;
  category: VehicleCategory;
  surface: WheelSurface;
  gain: number;
  pan: number;
  speed: number;
  dtSec: number;
  rumbleHz: number;
  grainHz: number;
  hissHz: number;
  treadHz: number;
  depth: number;
}

/**
 * 車両中心の接地面を調べる。描画メッシュがない場所ではタイヤ痕と同じ地表を使う。
 * @param world 接地高さと地表の参照元
 * @param car 車両
 * @returns 接地面。空中・水面は無音
 */
function contactSurface(world: WorldState, car: VehicleActor): WheelSurface | null {
  const { x, y, z } = car;
  const ground = world.getGroundElevationAt(x, y, z);
  if (z > ground + 0.15) return null;
  const surface = world.roadSurfaces?.wheelSurfaceAt?.(x, y, ground);
  if (surface) return surface;
  switch (world.getTileAtWorld(x, y)) {
    case TileType.WATER:
      return null;
    case TileType.PARK:
      return 'park';
    case TileType.SIDEWALK:
      return 'sidewalk';
    case TileType.RAIL:
      return 'rail';
    default:
      return 'road';
  }
}

/** 路面を調べる前に確定する音量と、採用後の音色計算に使う値。 */
interface RoadNoiseCandidate {
  car: VehicleActor;
  distance: number;
  speed: number;
  gain: number;
  tirePitch: number;
}

/**
 * 接地面に依存しない音量を先に求める。
 * @param car 音源
 * @param listener 聞き手
 * @returns 音量順に並べる候補
 */
function roadCandidate(car: VehicleActor, listener: MovingPoint): RoadNoiseCandidate {
  const dx = car.x - listener.x;
  const distance = Math.hypot(dx, car.y - listener.y, 1.1);
  const speed = Math.hypot(car.vx, car.vy);
  const tire = computeVehicleTireAudioScale(car.category);
  const near = (7 / (7 + Math.max(0, distance - 4))) ** 1.06 * Math.min(1, Math.max(0, RANGE - distance) / 12);
  const gain = 0.16 * near * Math.min(1.6, speed / 15) ** 1.17 * tire.level * (car.spec.widthMeters / 2) ** 0.32;
  return { car, distance, speed, gain, tirePitch: tire.pitch };
}

/**
 * 採用した車両の路面とドップラー効果を音色に反映する。
 * @param candidate 音量を計算済みの車両
 * @param listener 聞き手
 * @param surface 接地面
 * @param dtSec 経過時間
 * @returns 1台分の再生指定
 */
function passingNoise(
  candidate: RoadNoiseCandidate,
  listener: MovingPoint,
  surface: WheelSurface,
  dtSec: number,
): RoadNoisePlayback {
  const { car, distance, speed, gain, tirePitch } = candidate;
  const dx = car.x - listener.x;
  const rate = computeDopplerRatio(car, listener);
  const pitch = tirePitch * rate;
  const [bass, grain, hiss, tread, depth] = SURFACES[surface];
  return {
    vehicleId: car.id,
    category: car.category,
    surface,
    gain,
    // 参考実装の左右ゲイン 1 ± 0.34 × 方向を等電力パンの角度に変換する。
    pan: (4 / Math.PI) * Math.atan((0.34 * dx) / distance),
    speed,
    dtSec,
    rumbleHz: bass * pitch,
    grainHz: grain * pitch,
    hissHz: (hiss * pitch) / (1 + distance * 0.021),
    treadHz: tread * speed * rate,
    depth,
  };
}

/**
 * 再生対象になり得る他車を音量順に並べる。同音量なら車両の登録順を保つ。
 * @param world 試合
 * @param listener 聞き手
 * @returns 接地確認前の候補
 */
function rankRoadVehicles(
  world: WorldState,
  listener: MovingPoint & { vehicleId?: string | null },
): RoadNoiseCandidate[] {
  const candidates: RoadNoiseCandidate[] = [];
  const trains = world.getRailVehicles();
  for (const car of world.vehicles.values()) {
    if (car.id === listener.vehicleId || car.exploded || car.towingTractorId !== null) continue;
    if ((car.x - listener.x) ** 2 + (car.y - listener.y) ** 2 >= RANGE ** 2) continue;
    if (car.vx ** 2 + car.vy ** 2 <= 0.15 ** 2 || trains.some((train) => train.id === car.id)) continue;
    candidates.push(roadCandidate(car, listener));
  }

  return candidates.sort((a, b) => b.gain - a.gain);
}

/**
 * 聞こえる他車だけ路面を調べる。線路を走る編成は専用の転動音と継ぎ目音で扱う。
 * @param world 試合
 * @param listener 聞き手
 * @param dtSec 経過時間
 * @returns 音量の大きい順に最大 8 台
 */
export function mixRoadNoise(
  world: WorldState,
  listener: MovingPoint & { vehicleId?: string | null },
  dtSec: number,
): RoadNoisePlayback[] {
  // 空中・水上の車両は次点から補い、再生枠が埋まったら検索を終える。
  const candidates = rankRoadVehicles(world, listener);
  const list: RoadNoisePlayback[] = [];
  for (const candidate of candidates) {
    const surface = contactSurface(world, candidate.car);
    if (!surface) continue;
    list.push(passingNoise(candidate, listener, surface, dtSec));
    if (list.length === MAX_ROAD_VOICES) break;
  }
  return normalizeVehicleGain(list, 0.32);
}
