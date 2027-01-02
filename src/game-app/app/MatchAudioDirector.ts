import { closestPointOnSegment } from '../../domain/math/scalar';
import {
  TRAIN_CONSIST,
  TRAIN_CAR_SPACING,
  buildRailArcLengths,
  projectTrainArcDistance,
  type RailTrack,
  findRailTrackById,
  railStructureAt,
} from '../../domain/rail/trainTracks';
import { type PedestrianSignalAudioMode, pedestrianSignalAudioModeAt } from '../../domain/road/signalTiming';
import { VehicleAirBrakeTracker } from '../engine/audio/AirBrakeAudio';
import {
  type AudioEngine,
  computeSpatialAttenuationAndPan,
  getEngineSoundProfile,
  getHornSoundProfile,
  isPlayerBlownAirborne,
  isTrainEngineProfile,
  type VehicleMusicPlayback,
} from '../engine/audio/AudioEngine';
import { BuildingEchoProbe } from '../engine/audio/BuildingEcho';
import { computeDopplerRatio, type MovingPoint } from '../engine/audio/Doppler';
import { mixOtherVehicleSkids } from '../engine/audio/OtherVehicleSkids';
import { FRONT_WHEEL_FROM_CENTER } from '../engine/audio/RailJointModel';
import type { RailWheelPosition } from '../engine/audio/RailRoadNoise';
import { mixRoadNoise } from '../engine/audio/RoadNoiseMix';
import type { TrainChimePlayback } from '../engine/audio/TrainChimeAudio';
import {
  resolveRoadVehicleTrainDrive,
  resolveTrainDrive,
  TRAIN_RUN_MAX_DISTANCE,
  type TrainRunPlayback,
} from '../engine/audio/TrainRunModel';
import { CruiseEngines, mixOtherVehicleEngines } from '../engine/audio/VehicleEngineMix';
import { computeVehicleMusicGain, isVehicleMusicPlaying, isVehicleRadioAllowed } from '../engine/audio/VehicleMusic';
import type { CameraController } from '../engine/camera/CameraController';
import { VEHICLES } from '../game/constants';
import type { ExplosionClass } from '../game/GameTypes';
import type { RailVehicle, VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { InputAction, type PlayerInputState } from '../input/InputManager';

/** 先頭車から最後尾の車両までの長さ [m]（4 両編成） */
const TRAIN_TAIL_METERS = (TRAIN_CONSIST.length - 1) * TRAIN_CAR_SPACING;

/**
 * 近い音源を残す。同距離なら先に選んだ編成を優先する。
 * @param current 選択中の音源
 * @param candidate 比較対象
 * @returns 最寄りの音源
 */
function nearerTrain(current: TrainRunPlayback | null, candidate: TrainRunPlayback): TrainRunPlayback {
  return current && current.distance <= candidate.distance ? current : candidate;
}

type SirenKind = 'none' | 'police' | 'ambulance';
type HornKind = 'car' | 'truck';

interface NearbyVehicleAudioState {
  sirenType: SirenKind;
  sirenDistance: number;
  sirenDoppler: number;
  hornActive: boolean;
  hornProfile: HornKind;
  hornDistance: number;
  hornPan: number;
  hornDoppler: number;
  /** 周囲の車両 BGM（曲ごとに最も大きく聞こえる車両） */
  vehicleMusic: VehicleMusicPlayback[];
}

/** 音を聞く位置（プレイヤー、または実ゲームプレビューのカメラの注視点） */
export interface AudioListenerPosition extends MovingPoint {
  /** 高さ（省略時は地面） */
  z?: number;
  /** 自分が乗っている車両（そのエンジン音は自車の音として別に鳴らす） */
  vehicleId?: string | null;
}

/** 爆発衝撃波コールバック型 */
export type ExplosionShockCallback = (
  x: number,
  y: number,
  z: number,
  explosionClass: ExplosionClass,
  lx: number,
  ly: number,
) => void;

/**
 * 試合中の効果音イベント再生・車載ラジオ制御・空間音響（サイレン/クラクション/列車/ロケット/車両BGM）・悲鳴を担当するディレクタ。
 */
export class MatchAudioDirector {
  private readonly trackLengths = new WeakMap<RailTrack, ReturnType<typeof buildRailArcLengths>>();
  private lastRadioPressed = false;
  /** 吹き飛び中のプレイヤー ID（悲鳴を吹き飛んだ瞬間に 1 回だけ鳴らすため） */
  private readonly blownPlayerIds = new Set<string>();
  private readonly trainApproachSeqById = new Map<string, number>();
  private readonly trainDepartureSeqById = new Map<string, number>();
  /** 鳴っている駅の音と、鳴り始めた位置（列車が走り去っても音は駅に残る） */
  private stationChimes: Array<{ x: number; y: number; playback: TrainChimePlayback }> = [];
  /** バス・トラックの空気ブレーキの記録 */
  private readonly airBrakes = new VehicleAirBrakeTracker();
  /** 変速を計算していない車両の、エンジンの回転 */
  private readonly cruiseEngines = new CruiseEngines();
  /** 周りのビルによる反響の強さ */
  private readonly buildingEcho = new BuildingEchoProbe();
  private lastVehicleId: string | null = null;
  private lastRadioSlotMask = 0;

  /**
   * 音響ディレクタの初期化。
   * @param audio オーディオエンジンインスタンス
   */
  constructor(private readonly audio: AudioEngine) {}

  /**
   * 試合開始・ループ開始時にラジオ・悲鳴追跡状態をリセットする。
   */
  reset(): void {
    this.blownPlayerIds.clear();
    this.trainApproachSeqById.clear();
    this.trainDepartureSeqById.clear();
    this.stationChimes = [];
    this.airBrakes.reset();
    this.buildingEcho.reset();
    this.lastVehicleId = null;
    this.lastRadioSlotMask = 0;
    this.lastRadioPressed = false;
  }

  /**
   * ホスト側音響イベント処理（戦闘・環境・アイテム効果音および爆発シェイク）
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   * @param cameraCtrl カメラコントローラ
   * @param onExplosionShock 爆発衝撃波トリガーコールバック
   */
  processHostAudioEvents(
    world: WorldState,
    localPlayerId: string,
    lx: number,
    ly: number,
    cameraCtrl: CameraController | null,
    onExplosionShock: ExplosionShockCallback,
  ): void {
    this.processHostCombatAudio(world, localPlayerId, lx, ly, cameraCtrl, onExplosionShock);
    this.processHostEnvironmentAudio(world, localPlayerId, lx, ly);
  }

  /**
   * ホスト側戦闘効果音・爆発シェイク処理
   * 銃声・近接攻撃・爆発の効果音とカメラシェイクを再生する。
   * processHostAudioEventsの認知的複雑度を10以下に抑えるために実装。
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   * @param cameraCtrl カメラコントローラ
   * @param onExplosionShock 爆発衝撃波トリガーコールバック
   */
  processHostCombatAudio(
    world: WorldState,
    localPlayerId: string,
    lx: number,
    ly: number,
    cameraCtrl: CameraController | null,
    onExplosionShock: ExplosionShockCallback,
  ): void {
    for (const s of world.recentShots) {
      if (s.playerId === localPlayerId || Math.hypot(s.x - lx, s.y - ly) < 35) {
        this.audio.playShot(s.weaponId);
      }
    }
    for (const mh of world.recentMeleeHits) {
      if (mh.attackerId === localPlayerId || Math.hypot(mh.x - lx, mh.y - ly) < 35) {
        this.audio.playPunchHit();
      }
    }
    for (const exp of world.recentExplosions) {
      this.audio.playExplosion(Math.hypot(exp.x - lx, exp.y - ly));
      cameraCtrl?.triggerExplosionShake(exp.x, exp.y, exp.explosionClass);
      onExplosionShock(exp.x, exp.y, exp.z, exp.explosionClass, lx, ly);
    }
    for (const impact of world.recentMolotovImpacts) {
      this.audio.playExplosion(Math.hypot(impact.x - lx, impact.y - ly));
      cameraCtrl?.triggerExplosionShake(impact.x, impact.y, 'EXPLODE_SMALL');
      onExplosionShock(impact.x, impact.y, 0, 'EXPLODE_SMALL', lx, ly);
    }
  }

  /**
   * ホスト側環境・アイテム効果音処理
   * 車両衝突・轢き・ピックアップ取得・警察無線の手配度上昇音を再生する。
   * processHostAudioEventsの認知的複雑度を10以下に抑えるために実装。
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private processHostEnvironmentAudio(world: WorldState, localPlayerId: string, lx: number, ly: number): void {
    this.playNearbyCollisionAndRunOverAudio(world, lx, ly);
    for (const pk of world.recentPickups) {
      if (pk.playerId === localPlayerId) {
        this.audio.playPickup();
      }
    }
    if (world.recentWantedIncreases.includes(localPlayerId)) {
      this.audio.playPoliceRadio();
    }
  }

  /**
   * 近接車両衝突・轢き効果音再生
   * ローカルプレイヤー周辺で発生した車両衝突および轢きイベントの効果音を再生する。
   * processHostEnvironmentAudioの認知的複雑度を10以下に抑えるために実装。
   * @param world ワールド状態
   * @param lx ローカルプレイヤーX座標
   * @param ly ローカルプレイヤーY座標
   */
  private playNearbyCollisionAndRunOverAudio(world: WorldState, lx: number, ly: number): void {
    for (const col of world.recentCollisions) {
      if (Math.hypot(col.x - lx, col.y - ly) < 40) {
        this.audio.playCollision(col.speed);
      }
    }
    for (const ro of world.recentVehicleRunOvers) {
      const dist = Math.hypot(ro.x - lx, ro.y - ly);
      if (dist < 45) {
        this.audio.playVehicleRunOver(dist, ro.speed);
      }
    }
  }

  /**
   * ローカルプレイヤーのラジオ・エンジン音・空間音響を更新する。
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   * @param veh 乗車中の車両（徒歩時は null）
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   */
  updatePlayerAudio(
    world: WorldState,
    local: PlayerEntity,
    veh: VehicleActor | null,
    rawDt: number,
    lastSampledInput: PlayerInputState | null,
  ): void {
    this.updateVehicleRadioState(veh, lastSampledInput);

    const speed = veh ? Math.hypot(veh.vx, veh.vy) : Math.hypot(local.vx, local.vy);
    const isAirborne = veh ? veh.z > world.getGroundElevationAt(veh.x, veh.y, veh.z) + 0.15 : false;
    const engineExtras = veh
      ? {
          airborne: isAirborne,
          throttleActive:
            veh.throttleActive || (isAirborne && Boolean(lastSampledInput && lastSampledInput.moveY < -0.1)),
          braking: veh.braking,
          handbraking: veh.handbraking,
          drifting: Boolean(veh.drifting),
          skidding: veh.skidding,
          latSpeed: Math.abs(veh.vx * -Math.sin(veh.angle) + veh.vy * Math.cos(veh.angle)),
          maxSpeed: VEHICLES[veh.category].maxSpeed,
          shiftTimer: veh.shiftTimer,
          shiftDown: veh.shiftDown,
          skidIntensity: veh.skidIntensity,
        }
      : undefined;
    this.audio.updateEngine(Boolean(veh), speed, veh ? veh.gear : 1, rawDt, veh?.category, engineExtras);

    this.updateSpatialAmbienceForPlayer(world, local, Boolean(veh), rawDt);
  }

  /**
   * 乗車車両 ID に応じた車載ラジオの入退場同期
   * @param currentVehicleId ラジオ再生が許可された乗車車両 ID（無効時は null）
   */
  private syncVehicleRadioPresence(currentVehicleId: string | null): void {
    if (currentVehicleId === this.lastVehicleId) return;
    if (this.lastVehicleId) this.audio.exitVehicleRadio(this.lastVehicleId);
    if (currentVehicleId) this.audio.enterVehicleRadio(currentVehicleId);
    this.lastVehicleId = currentVehicleId;
  }

  /**
   * 乗車車両ラジオ状態の更新
   * 乗降時のラジオ切替および数字キー(1〜3。入力の weaponSlot)／ラジオボタンによる局変更を処理する。
   * updateLocalPlayerPresentationの認知的複雑度を下げるために実装。
   * @param veh 乗車中の車両（徒歩時は null）
   * @param lastSampledInput 直近の入力状態
   */
  private updateVehicleRadioState(veh: VehicleActor | null, lastSampledInput: PlayerInputState | null): void {
    const radioAllowed = Boolean(veh && isVehicleRadioAllowed(VEHICLES[veh.category]));
    this.syncVehicleRadioPresence(radioAllowed && veh ? veh.id : null);

    const actions = lastSampledInput?.actions ?? 0;
    const radioSlot = lastSampledInput?.weaponSlot ?? 0;
    const radioPressed = (actions & InputAction.RADIO) !== 0;
    if (radioAllowed) {
      // 乗車中は数字キー 1〜3 がラジオ局の選択（押した瞬間だけ）
      if (radioSlot >= 1 && radioSlot <= 3 && radioSlot !== this.lastRadioSlotMask) {
        this.audio.selectRadioStation(radioSlot);
      }
      if (radioPressed && !this.lastRadioPressed) this.audio.cycleRadioStation();
    }
    this.lastRadioSlotMask = radioSlot;
    this.lastRadioPressed = radioPressed;
  }

  /**
   * プレイヤー周囲の空間音響更新
   * 近接するサイレン・クラクション・電車・歩行者信号の距離とパンを計算し音響エンジンへ反映する。
   * @param world ワールド状態
   * @param local 聞く位置（フォーカス対象プレイヤー・プレビューの注視点）
   * @param inVehicle 車両乗車中フラグ
   * @param rawDt フレーム経過時間（秒）
   */
  updateSpatialAmbienceForPlayer(
    world: WorldState,
    local: AudioListenerPosition,
    inVehicle: boolean,
    rawDt: number,
  ): void {
    const vehicleAudio = this.scanNearbyVehicleAudio(world, local);
    this.updateStationChimes(local);
    this.playVehicleAirBrakes(world, local, rawDt);
    for (const rail of world.getRailVehicles()) {
      if (!rail.active) continue;
      const d = Math.hypot(rail.x - local.x, rail.y - local.y);
      const prevApp = this.trainApproachSeqById.get(rail.id) ?? 0;
      if (rail.approachChimeSeq > prevApp) {
        this.trainApproachSeqById.set(rail.id, rail.approachChimeSeq);
        this.trackStationChime(rail, this.audio.playTrainApproachChime(d));
      }
      const prevDep = this.trainDepartureSeqById.get(rail.id) ?? 0;
      if (rail.departureMelodySeq > prevDep) {
        this.trainDepartureSeqById.set(rail.id, rail.departureMelodySeq);
        this.trackStationChime(rail, this.audio.playTrainDepartureMelody(d));
      }
    }
    const pedSignal = this.findNearestPedestrianSignal(world, local);
    this.cruiseEngines.beginFrame(rawDt);
    this.audio.updateSpatialAmbience({
      inGame: true,
      inVehicle,
      ...vehicleAudio,
      otherEngines: mixOtherVehicleEngines(world.vehicles.values(), local, local.vehicleId ?? null, this.cruiseEngines),
      otherSkids: mixOtherVehicleSkids(world.vehicles.values(), local, local.vehicleId ?? null),
      buildingEcho: this.measureBuildingEcho(world, local, rawDt),
      ...this.findNearestRocketAudio(world, local),
      roadNoise: mixRoadNoise(world, local, rawDt),
      ...this.findNearestTrain(world, local, rawDt),
      pedSignal: { ...pedSignal, dtSec: rawDt },
    });
    this.playBlownPlayerScreams(world, local);
  }

  /**
   * 聞く位置の周りのビルによる反響の強さを求める
   * @param world ワールド状態
   * @param local 聞く位置
   * @param dtSec 経過時間 [s]
   * @returns 反響の強さ（0〜1）
   */
  private measureBuildingEcho(world: WorldState, local: AudioListenerPosition, dtSec: number): number {
    const z = local.z ?? world.getGroundElevationAt(local.x, local.y);
    return this.buildingEcho.update({ x: local.x, y: local.y, z }, dtSec, (x, y) =>
      world.mapQuery.surface.getBuildingTopAt(x, y),
    );
  }

  /**
   * 最も近い E231系500番台音源（engineSound === 'e231_500'）車両の走行音状態を返す。
   * 線路上の編成だけでなく、道路車両に engineSound === 'e231_500' が指定されている場合も共通の TrainRunSynth で鳴らすため。
   * @param world ワールド状態
   * @param local 聞く位置
   * @param dtSec 経過時間 [s]
   * @returns 車両音と線路音の対象（それぞれ独立に選ぶ）
   */
  private findNearestTrain(world: WorldState, local: AudioListenerPosition, dtSec: number) {
    let train: TrainRunPlayback | null = null;
    let railNoise: TrainRunPlayback | null = null;
    let nearest: RailVehicle | null = null;
    for (const rail of world.getRailVehicles()) {
      if (!rail.active || rail.exploded) continue;
      const state = this.railPlayback(world, local, dtSec, rail);
      railNoise = nearerTrain(railNoise, state);
      if (railNoise === state) nearest = rail;
      if (!isTrainEngineProfile(getEngineSoundProfile(rail.category ?? 'train'))) continue;
      train = nearerTrain(train, state);
    }
    const road = this.findNearestRoadE231(world, local, dtSec);
    if (road) train = nearerTrain(train, road);
    if (nearest && railNoise && railNoise.distance < TRAIN_RUN_MAX_DISTANCE) {
      railNoise = { ...railNoise, ...this.wheelPosition(world, local, nearest) };
    }
    return { train, railNoise };
  }

  /**
   * 描画と同じ路線の累積距離で、折り返しを含めた車輪の通過位置を求める。
   * @param world ワールド状態
   * @param local 聞き手
   * @param rail 軌道車両
   * @returns 進行方向を正とした車輪位置。路線がなければ速度で補間する
   */
  private wheelPosition(world: WorldState, local: AudioListenerPosition, rail: RailVehicle): RailWheelPosition | null {
    const track = findRailTrackById(world.map.railTracks, world.map.trainLoopWaypoints, rail.trackId);
    if (!track || !rail.direction) return null;
    const lengths = this.trackLengths.get(track) ?? buildRailArcLengths(track.points, track.closed);
    this.trackLengths.set(track, lengths);
    const head = projectTrainArcDistance(track, lengths.cumulative, rail.x, rail.y, rail.waypointIndex, rail.direction);
    const frontMeters = head * rail.direction + FRONT_WHEEL_FROM_CENTER;
    const listenerOffset =
      (rail.x - local.x) * Math.cos(rail.angle) + (rail.y - local.y) * Math.sin(rail.angle) + FRONT_WHEEL_FROM_CENTER;
    if (track.closed) return { frontMeters, listenerOffset };
    const end = lengths.totalLength * rail.direction;
    return { frontMeters, listenerOffset, minMeters: Math.min(0, end), maxMeters: Math.max(0, end) };
  }

  /**
   * 編成上で最も近い位置を使い、車両音と線路音に共通する状態を求める。
   * @param world ワールド状態
   * @param local 聞く位置
   * @param dtSec 経過時間 [s]
   * @param rail 軌道上の編成
   * @returns 軌道車両の再生指定
   */
  private railPlayback(
    world: WorldState,
    local: AudioListenerPosition,
    dtSec: number,
    rail: RailVehicle,
  ): TrainRunPlayback {
    const tailX = rail.x - Math.cos(rail.angle) * TRAIN_TAIL_METERS;
    const tailY = rail.y - Math.sin(rail.angle) * TRAIN_TAIL_METERS;
    const at = closestPointOnSegment(local.x, local.y, rail.x, rail.y, tailX, tailY);
    const category = rail.category ?? 'train';
    const track = findRailTrackById(world.map.railTracks, world.map.trainLoopWaypoints, rail.trackId);
    return {
      id: rail.id,
      speed: rail.speed,
      drive: resolveTrainDrive(rail, VEHICLES[category].maxSpeed),
      distance: at.dist,
      pan: computeSpatialAttenuationAndPan(at.x - local.x, 0, TRAIN_RUN_MAX_DISTANCE).pan,
      structure: railStructureAt(track, rail.waypointIndex, rail.direction),
      dtSec,
    };
  }

  /**
   * 最も近い道路上の E231系500番台音源（engineSound === 'e231_500'）車両の走行音状態を返す。
   * 任意の道路車両に engineSound === 'e231_500' を指定した場合でも電車走行音を共通利用できるようにするため。
   * @param world ワールド状態
   * @param local 聞く位置
   * @param dtSec 経過時間 [s]
   * @returns 道路車両の走行音状態（無ければ null）
   */
  private findNearestRoadE231(world: WorldState, local: AudioListenerPosition, dtSec: number): TrainRunPlayback | null {
    let best: { v: VehicleActor; speed: number; distance: number } | null = null;
    const tracks = world.getRailVehicles();
    for (const v of world.vehicles.values()) {
      const candidate = this.evaluateRoadE231Candidate(v, local);
      if (candidate && tracks.some((rail) => rail.id === v.id)) continue;
      if (candidate && (!best || candidate.distance < best.distance)) best = candidate;
    }
    if (!best) return null;
    const { v, speed, distance } = best;
    const isOwn = v.id === local.vehicleId;
    return {
      id: v.id,
      speed,
      drive: resolveRoadVehicleTrainDrive({
        speed,
        throttleActive: v.throttleActive,
        braking: v.braking,
        handbraking: v.handbraking,
        assumePowerWhenMoving: !isOwn && v.driverId === null && v.lightsOccupied === true,
      }),
      distance,
      pan: isOwn ? 0 : computeSpatialAttenuationAndPan(v.x - local.x, 0, TRAIN_RUN_MAX_DISTANCE).pan,
      structure: { viaduct: false, tunnel: false },
      dtSec,
    };
  }

  /**
   * 単一の道路車両が E231系500番台走行音の鳴動対象かを評価し、距離と速度を返す。
   * findNearestRoadE231 の認知的複雑度を 10 以下に抑えるため切り出している。
   * @param v 対象車両
   * @param local 聞く位置
   * @returns 鳴動対象であれば車両・速度・距離、対象外であれば null
   */
  private evaluateRoadE231Candidate(
    v: VehicleActor,
    local: AudioListenerPosition,
  ): { v: VehicleActor; speed: number; distance: number } | null {
    if (v.exploded || v.towingTractorId !== null) return null;
    if (!isTrainEngineProfile(getEngineSoundProfile(v.category))) return null;
    const speed = Math.hypot(v.vx, v.vy);
    const isOwn = v.id === local.vehicleId;
    const occupied = isOwn || v.driverId !== null || v.lightsOccupied === true;
    if (!occupied && speed <= 0.15) return null;
    const distance = isOwn ? 0 : Math.hypot(v.x - local.x, v.y - local.y);
    return { v, speed, distance };
  }

  /**
   * 空気ブレーキの車両（バス・トラック）が止まったとき・ブレーキを緩めたときに、エア排気音を鳴らす
   * @param world ワールド状態
   * @param local 聞く位置
   * @param dtSec 経過時間 [s]
   */
  private playVehicleAirBrakes(world: WorldState, local: AudioListenerPosition, dtSec: number): void {
    for (const v of world.vehicles.values()) {
      if (!VEHICLES[v.category].airBrake || v.exploded) continue;
      const kind = this.airBrakes.step(v.id, v.braking, Math.hypot(v.vx, v.vy), dtSec);
      if (!kind) continue;
      const { distance, pan } = computeSpatialAttenuationAndPan(v.x - local.x, v.y - local.y, 1);
      this.audio.playVehicleAirBrake(kind, distance, pan);
    }
    this.airBrakes.endFrame();
  }

  /**
   * 鳴り始めた駅の音を、鳴り終わるまで音量を変え続ける対象に加える
   * @param at 鳴り始めた位置
   * @param at.x ワールド X
   * @param at.y ワールド Y
   * @param playback 再生中の音（鳴らなかった場合は null）
   */
  private trackStationChime(at: { x: number; y: number }, playback: TrainChimePlayback | null): void {
    if (playback) this.stationChimes.push({ x: at.x, y: at.y, playback });
  }

  /**
   * 鳴っている駅の音の音量を、今の距離に合わせる
   * @param local 聞く位置
   */
  private updateStationChimes(local: AudioListenerPosition): void {
    this.stationChimes = this.stationChimes.filter((c) =>
      c.playback.setDistance(Math.hypot(c.x - local.x, c.y - local.y)),
    );
  }

  /**
   * プレイヤーから最も近い歩行者用音響信号（通常・スクランブル）の状態を取得する
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   * @returns 最寄り信号交差点 ID・鳴動モード・距離
   */
  private findNearestPedestrianSignal(
    world: WorldState,
    local: AudioListenerPosition,
  ): { signalId: string | null; mode: PedestrianSignalAudioMode; distance: number } {
    let bestId: string | null = null;
    let bestMode: PedestrianSignalAudioMode = 'none';
    let bestDist = Infinity;
    for (const tl of world.map.trafficLightZones) {
      const dist = Math.hypot(tl.x - local.x, tl.y - local.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = tl.id;
        bestMode = pedestrianSignalAudioModeAt(tl, world.elapsedSec);
      }
    }
    return { signalId: bestId, mode: bestMode, distance: bestDist };
  }

  /**
   * 処理名: 最も近い飛行中のロケット弾の距離・定位
   * 処理概要: 飛行中のロケット弾（weaponId === 'rocket'）のうち自機に最も近いものの距離とステレオパンを返す。
   * 実装理由: ロケット飛行音のループを最も近いロケットで鳴らすため（shadow_sfx_and_casual_controls.md §2.2）。
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   * @returns 距離とパン（ロケットが無ければ距離は Infinity）
   */
  private findNearestRocketAudio(
    world: WorldState,
    local: AudioListenerPosition,
  ): { rocketDistance: number; rocketPan: number } {
    let rocketDistance = Number.POSITIVE_INFINITY;
    let rocketPan = 0;
    for (const prj of world.projectiles) {
      if (prj.weaponId !== 'rocket') continue;
      const spatial = computeSpatialAttenuationAndPan(prj.x - local.x, prj.y - local.y, 80);
      if (spatial.distance < rocketDistance) {
        rocketDistance = spatial.distance;
        rocketPan = spatial.pan;
      }
    }
    return { rocketDistance, rocketPan };
  }

  /**
   * 処理名: 吹き飛んだプレイヤーの悲鳴
   * 処理概要: 爆発で吹き飛んだ瞬間（吹き飛び状態になった最初のフレーム）のプレイヤーごとに悲鳴を 1 回鳴らす。
   * 実装理由: 爆発で吹き飛ぶ演出を音でも強調するため（shadow_sfx_and_casual_controls.md §2.2）。
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー（距離減衰の基準）
   */
  private playBlownPlayerScreams(world: WorldState, local: AudioListenerPosition): void {
    for (const p of world.players.values()) {
      // 爆発による撃破待ちは高さによらず、通常の立ち姿では悲鳴を鳴らさない。
      const ground = p.downed && !p.pendingExplosionKill ? world.getGroundElevationAt(p.x, p.y, p.z) : 0;
      const blown = isPlayerBlownAirborne(p, ground);
      if (blown && !this.blownPlayerIds.has(p.id)) {
        this.audio.playPlayerBlownScream(Math.hypot(p.x - local.x, p.y - local.y));
      }
      if (blown) this.blownPlayerIds.add(p.id);
      else this.blownPlayerIds.delete(p.id);
    }
  }

  /**
   * 近接車両のサイレン・クラクション音響走査
   * ワールド内の未爆発車両から最も近いサイレンおよびクラクションの音響パラメータを算出する。
   * updateSpatialAmbienceForPlayerの認知的複雑度を10以下に抑えるために実装。
   * @param world ワールド状態
   * @param local フォーカス対象プレイヤー
   * @returns サイレン種別・距離およびクラクション状態・プロファイル・距離・パン
   */
  private scanNearbyVehicleAudio(world: WorldState, local: AudioListenerPosition): NearbyVehicleAudioState {
    const state: NearbyVehicleAudioState = {
      sirenType: 'none',
      sirenDistance: Infinity,
      sirenDoppler: 1,
      hornActive: false,
      hornProfile: 'car',
      hornDistance: Infinity,
      hornPan: 0,
      hornDoppler: 1,
      vehicleMusic: [],
    };

    for (const v of world.vehicles.values()) {
      if (!v.exploded) {
        this.accumulateVehicleAudio(v, local, state);
      }
    }
    return state;
  }

  /**
   * 単一車両の車両 BGM 状態を評価して集約状態へ反映する
   * @param v 評価対象の車両エンティティ
   * @param local 聞く位置
   * @param d 聞く位置からの距離
   * @param state 集約状態
   */
  private accumulateVehicleMusic(
    v: VehicleActor,
    local: AudioListenerPosition,
    d: number,
    state: NearbyVehicleAudioState,
  ): void {
    const music = VEHICLES[v.category]?.music;
    if (!music || !isVehicleMusicPlaying(music, v)) return;
    // 曲ごとに最も大きく聞こえる車両の音量・定位で流す
    const gain = computeVehicleMusicGain(music, d);
    const current = state.vehicleMusic.find((m) => m.track === music.track);
    const pan = computeSpatialAttenuationAndPan(v.x - local.x, v.y - local.y, music.maxDistance).pan;
    const doppler = computeDopplerRatio(v, local);
    if (gain > 0 && !current) {
      state.vehicleMusic.push({
        track: music.track,
        gain,
        pan,
        doppler,
        ...(music.randomStart ? { randomStart: true } : {}),
      });
    } else if (current && gain > current.gain) Object.assign(current, { gain, pan, doppler });
  }

  /**
   * 単一車両のサイレン・クラクション距離評価
   * 対象車両が現在の最短サイレン／クラクションより近い場合に音響状態を更新する。
   * scanNearbyVehicleAudioの認知的複雑度を10以下に抑えるために実装。
   * @param v 評価対象の車両エンティティ
   * @param local フォーカス対象プレイヤー
   * @param state 最短音響状態を保持する集約オブジェクト
   */
  private accumulateVehicleAudio(v: VehicleActor, local: AudioListenerPosition, state: NearbyVehicleAudioState): void {
    if (!v.sirenActive && !v.honking && !VEHICLES[v.category]?.music) return;
    const dx = v.x - local.x;
    const dy = v.y - local.y;
    const d = Math.hypot(dx, dy);
    if (v.sirenActive && d < state.sirenDistance) {
      state.sirenDistance = d;
      state.sirenDoppler = computeDopplerRatio(v, local);
      state.sirenType = v.category === 'ambulance' ? 'ambulance' : 'police';
    }
    this.accumulateVehicleMusic(v, local, d, state);
    if (v.honking && d < state.hornDistance) {
      state.hornActive = true;
      state.hornDistance = d;
      state.hornProfile = getHornSoundProfile(v.category);
      state.hornDoppler = computeDopplerRatio(v, local);
      state.hornPan = computeSpatialAttenuationAndPan(dx, dy, 55).pan;
    }
  }
}
