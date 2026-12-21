import {
  findRailTrackById,
  isOutsideSafeArea,
  type RailTrack,
  resolveRailSpawn,
} from '../../../../domain/rail/trainTracks';
import { VEHICLES } from '../../constants';
import type { RailVehicle } from '../../VehicleActor';
import type { IWorldState as WorldState } from '../../WorldTypes';

/** 駅・終点での停車時間（秒） */
const STATION_STOP_SEC = 3.0;
/** 開放線のセーフエリア内終点へ接近した際に ATOS チャイムを鳴らす手前距離（m） */
const TERMINAL_APPROACH_DIST = 45;

/**
 * 列車位置が矩形領域の内側に含まれるか判定する。
 * @param train 列車エンティティ
 * @param r 判定矩形
 * @param r.x 左上 X
 * @param r.y 左上 Y
 * @param r.w 幅
 * @param r.h 高さ
 * @returns 矩形内なら true
 */
function isTrainInRect(train: RailVehicle, r: { x: number; y: number; w: number; h: number }): boolean {
  return train.x >= r.x && train.x <= r.x + r.w && train.y >= r.y && train.y <= r.y + r.h;
}

/**
 * 巡回列車および開放線列車の運行・駅進入・終点停車・折り返し・チャイム発火を制御するコントローラ。
 */
export class TrainRailController {
  /**
   * 列車運行コントローラの初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {}

  /**
   * 全路線の列車運行を更新する。
   * @param dt 経過時間（秒）
   */
  updateTrain(dt: number): void {
    const trains = this.world.getRailVehicles();
    if (trains.length === 0) {
      const legacy = this.world.getRailVehicle();
      if (legacy) this.updateSingleTrain(legacy, dt);
      return;
    }
    for (const train of trains) {
      this.updateSingleTrain(train, dt);
    }
  }

  /**
   * 単一列車の駅進入・停車・発車・移動・折り返しを更新する。
   * @param train 列車エンティティ
   * @param dt 経過時間（秒）
   */
  private updateSingleTrain(train: RailVehicle, dt: number): void {
    if (!train.active) return;
    const track = findRailTrackById(this.world.map.railTracks, this.world.map.trainLoopWaypoints, train.trackId);
    if (!track) return;

    const maxSpeed = VEHICLES.train.maxSpeed;
    if (train.speed === 0 && train.stationPhase === 'cruise') train.speed = maxSpeed;
    this.updateTrainStationPhase(train);

    if (train.stationPhase === 'platform') {
      this.tickPlatformStop(train, dt);
      return;
    }

    train.speed =
      train.stationPhase === 'entry' ? Math.max(4, train.speed - 14 * dt) : Math.min(maxSpeed, train.speed + 12 * dt);
    this.stepTrainAlongSegment(train, track, dt);
  }

  /**
   * 駅・終点での停車タイマーを進め、満了時に発車メロディを通知する。
   * @param train 列車エンティティ
   * @param dt 経過時間（秒）
   */
  private tickPlatformStop(train: RailVehicle, dt: number): void {
    train.stationTimer -= dt;
    train.speed = 0;
    if (train.stationTimer <= 0) {
      train.stationPhase = 'exit';
      train.departureMelodySeq++;
    }
  }

  /**
   * 現在の目標ウェイポイントへ向けて列車を前進させる。
   * @param train 列車エンティティ
   * @param track 路線定義
   * @param dt 経過時間（秒）
   */
  private stepTrainAlongSegment(train: RailVehicle, track: RailTrack, dt: number): void {
    const wp = track.points[train.waypointIndex];
    if (!wp) return;

    const dx = wp.x - train.x;
    const dy = wp.y - train.y;
    const dist = Math.hypot(dx, dy);
    this.checkTerminalApproach(train, track, dist);

    const step = train.speed * dt;
    if (dist <= step) {
      this.advanceTrainWaypoint(train, track, wp);
      return;
    }
    train.angle = Math.atan2(dy, dx);
    train.x += (dx / dist) * step;
    train.y += (dy / dist) * step;
    if (wp.z !== undefined) {
      const baseZ = train.elevationZ ?? wp.z;
      train.elevationZ = baseZ + (wp.z - baseZ) * Math.min(1, step / dist);
    }
  }

  /**
   * 開放線のセーフエリア内終点接近時に減速・ATOS チャイム通知を行う。
   * @param train 列車エンティティ
   * @param track 路線定義
   * @param dist 終点までの距離（m）
   */
  private checkTerminalApproach(train: RailVehicle, track: RailTrack, dist: number): void {
    if (dist > TERMINAL_APPROACH_DIST || train.terminalApproachNotified) return;
    if (!this.isTerminalEndpoint(track, train.waypointIndex)) return;
    train.terminalApproachNotified = true;
    train.stationPhase = 'entry';
    train.approachChimeSeq++;
  }

  /**
   * ウェイポイントインデックスが開放線のセーフエリア内終点か判定する。
   * @param track 路線定義
   * @param wpIdx ウェイポイントインデックス
   * @returns セーフエリア内の端末なら true
   */
  private isTerminalEndpoint(track: RailTrack, wpIdx: number): boolean {
    if (track.closed) return false;
    if (wpIdx !== 0 && wpIdx !== track.points.length - 1) return false;
    const pt = track.points[wpIdx];
    return !isOutsideSafeArea(pt.x, pt.y, this.world.map.playableBounds);
  }

  /**
   * 列車の駅進入・停止・発車フェーズ更新。
   * @param train 列車エンティティ
   */
  private updateTrainStationPhase(train: RailVehicle): void {
    for (const st of this.world.map.trainStations) {
      if (isTrainInRect(train, st.stop) && train.stationPhase === 'entry') {
        train.stationPhase = 'platform';
        train.stationTimer = STATION_STOP_SEC;
        train.speed = 0;
        train.currentStationId = st.id;
      } else if (isTrainInRect(train, st.entry) && train.stationPhase === 'cruise') {
        train.stationPhase = 'entry';
        train.currentStationId = st.id;
        train.approachChimeSeq++;
      } else if (isTrainInRect(train, st.exit) && (train.stationPhase === 'exit' || train.stationPhase === 'entry')) {
        train.stationPhase = 'cruise';
        train.currentStationId = null;
      }
    }
  }

  /**
   * 列車のウェイポイント到達時の遷移（終点反転・進入禁止エリア外での再スポーンを含む）。
   * @param train 列車エンティティ
   * @param track 路線定義
   * @param wp 到達したウェイポイント
   * @param wp.x X 座標
   * @param wp.y Y 座標
   * @param wp.z 標高（任意）
   */
  private advanceTrainWaypoint(train: RailVehicle, track: RailTrack, wp: { x: number; y: number; z?: number }): void {
    if (track.closed) {
      this.advanceClosedLoopWaypoint(train, track, wp);
      return;
    }

    train.x = wp.x;
    train.y = wp.y;
    train.elevationZ = wp.z;
    const nextIdx = train.waypointIndex + train.direction;
    if (nextIdx >= 0 && nextIdx < track.points.length) {
      train.waypointIndex = nextIdx;
      return;
    }

    if (isOutsideSafeArea(wp.x, wp.y, this.world.map.playableBounds)) {
      this.respawnOpenLineTrain(train, track);
    } else {
      this.turnAroundAtTerminal(train, track);
    }
  }

  /**
   * 環状線のウェイポイント到達時遷移（境界外での再スポーン対応）。
   * @param train 列車エンティティ
   * @param track 路線定義
   * @param wp 到達ウェイポイント
   * @param wp.x X 座標
   * @param wp.y Y 座標
   * @param wp.z 標高（任意）
   */
  private advanceClosedLoopWaypoint(
    train: RailVehicle,
    track: RailTrack,
    wp: { x: number; y: number; z?: number },
  ): void {
    const wps = track.points;
    const n = wps.length;
    if (isOutsideSafeArea(wp.x, wp.y, this.world.map.playableBounds)) {
      const nextWpIdx = this.findNextBorderSpawnIndex(track, train.waypointIndex);
      if (nextWpIdx !== null) {
        const spawnPt = wps[nextWpIdx];
        train.x = spawnPt.x;
        train.y = spawnPt.y;
        train.elevationZ = spawnPt.z;
        train.waypointIndex = (nextWpIdx + 1) % n;
        return;
      }
    }
    train.x = wp.x;
    train.y = wp.y;
    train.elevationZ = wp.z;
    train.waypointIndex = (train.waypointIndex + 1) % n;
  }

  /**
   * 開放線のセーフエリア外端末到達時に反対側または初期スポーン端へ再配置する。
   * @param train 列車エンティティ
   * @param track 路線定義
   */
  private respawnOpenLineTrain(train: RailVehicle, track: RailTrack): void {
    const wps = track.points;
    const n = wps.length;
    const bounds = this.world.map.playableBounds;
    const bothOut =
      isOutsideSafeArea(wps[0].x, wps[0].y, bounds) && isOutsideSafeArea(wps[n - 1].x, wps[n - 1].y, bounds);
    const spawn = bothOut
      ? train.waypointIndex === n - 1
        ? { startIndex: 0, nextWaypointIndex: 1, direction: 1 as const }
        : { startIndex: n - 1, nextWaypointIndex: n - 2, direction: -1 as const }
      : resolveRailSpawn(track, bounds);
    const pt = wps[spawn.startIndex];
    train.x = pt.x;
    train.y = pt.y;
    train.elevationZ = pt.z;
    train.waypointIndex = spawn.nextWaypointIndex;
    train.direction = spawn.direction;
    train.stationPhase = 'cruise';
    train.terminalApproachNotified = false;
    train.speed = VEHICLES.train.maxSpeed;
  }

  /**
   * セーフエリア内の終点で停車し、進行方向を反転する。
   * @param train 列車エンティティ
   * @param track 路線定義
   */
  private turnAroundAtTerminal(train: RailVehicle, track: RailTrack): void {
    train.direction = (train.direction * -1) as 1 | -1;
    train.waypointIndex += train.direction;
    train.angle += Math.PI;
    train.stationPhase = 'platform';
    train.stationTimer = STATION_STOP_SEC;
    train.speed = 0;
    train.currentStationId = `${track.id}_terminal_${train.waypointIndex}`;
    train.terminalApproachNotified = false;
  }

  /**
   * 環状線で進入禁止エリア内の次のスポーン起点ウェイポイントを探す。
   * @param track 路線定義
   * @param currentIdx 現在のウェイポイントインデックス
   * @returns 見つかったインデックス（無ければ null）
   */
  private findNextBorderSpawnIndex(track: RailTrack, currentIdx: number): number | null {
    const wps = track.points;
    for (let offset = 1; offset < wps.length; offset++) {
      const idx = (currentIdx + offset) % wps.length;
      if (isOutsideSafeArea(wps[idx].x, wps[idx].y, this.world.map.playableBounds)) return idx;
    }
    return null;
  }
}
