import { VEHICLES } from '../../constants';
import type { RailVehicle } from '../../VehicleActor';
import type { IWorldState as WorldState } from '../../WorldTypes';

/**
 * 巡回列車の駅進入・停止・発車フェーズおよびウェイポイント周回運行を制御するコントローラ。
 */
export class TrainRailController {
  /**
   * 列車運行コントローラの初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {}

  /**
   * 列車の駅進入・停止・発車フェーズ更新。
   * マップ上の各駅ゾーン判定を行い、列車のステーションフェーズと速度を遷移させる。
   * updateTrain の認知的複雑度を10以下に抑えるため分離している。
   * @param train 列車エンティティ
   */
  private updateTrainStationPhase(train: RailVehicle): void {
    /**
     * 列車位置の矩形領域内判定。
     * 列車の現在座標が指定された駅ゾーン矩形の内側に含まれるかを返す。
     * 進入・停車・発車ゾーンの判定で矩形境界チェックを共通化するため。
     * @param r 判定対象の矩形領域
     * @param r.x 矩形左上X座標
     * @param r.y 矩形左上Y座標
     * @param r.w 矩形の幅
     * @param r.h 矩形の高さ
     * @returns 矩形内に含まれる場合は true
     */
    const inRect = (r: { x: number; y: number; w: number; h: number }) =>
      train.x >= r.x && train.x <= r.x + r.w && train.y >= r.y && train.y <= r.y + r.h;

    for (const st of this.world.map.trainStations) {
      if (inRect(st.stop) && train.stationPhase === 'entry') {
        train.stationPhase = 'platform';
        train.stationTimer = 2.0;
        train.speed = 0;
        train.currentStationId = st.id;
      } else if (inRect(st.entry) && train.stationPhase === 'cruise') {
        train.stationPhase = 'entry';
        train.currentStationId = st.id;
      } else if (inRect(st.exit) && (train.stationPhase === 'exit' || train.stationPhase === 'entry')) {
        train.stationPhase = 'cruise';
        train.currentStationId = null;
      }
    }
  }

  /**
   * 巡回列車運行更新。
   * 駅での進入減速・プラットフォーム停車・発車加速とウェイポイントに沿った周回移動を更新する。
   * マップ上の巡回列車ギミックを毎フレーム進行させるため。
   * @param dt 経過時間（秒）
   */
  updateTrain(dt: number): void {
    const train = this.world.getRailVehicle();
    if (!train?.active || this.world.map.trainLoopWaypoints.length < 2) return;
    const maxSpeed = VEHICLES.train.maxSpeed;
    if (train.speed === 0 && train.stationPhase === 'cruise') {
      train.speed = maxSpeed;
    }

    this.updateTrainStationPhase(train);

    if (train.stationPhase === 'platform') {
      train.stationTimer -= dt;
      train.speed = 0;
      if (train.stationTimer <= 0) {
        train.stationPhase = 'exit';
      }
      return;
    }

    train.speed =
      train.stationPhase === 'entry' ? Math.max(4, train.speed - 14 * dt) : Math.min(maxSpeed, train.speed + 12 * dt);

    const wp = this.world.map.trainLoopWaypoints[train.waypointIndex];
    const dx = wp.x - train.x;
    const dy = wp.y - train.y;
    const dist = Math.hypot(dx, dy);
    const speed = train.speed;
    if (dist < speed * dt) {
      this.advanceTrainWaypoint(train, wp);
    } else {
      train.angle = Math.atan2(dy, dx);
      train.x += (dx / dist) * speed * dt;
      train.y += (dy / dist) * speed * dt;
    }
  }

  /**
   * 列車のウェイポイント到達時の遷移（進入禁止エリア内での再スポーンを含む）
   * @param train 列車エンティティ
   * @param wp 到達したウェイポイント
   * @param wp.x ウェイポイント X 座標
   * @param wp.y ウェイポイント Y 座標
   */
  private advanceTrainWaypoint(train: RailVehicle, wp: { x: number; y: number }): void {
    const wps = this.world.map.trainLoopWaypoints;
    if (this.isOutsidePlayableBounds(wp.x, wp.y)) {
      const nextWpIdx = this.findNextBorderSpawnIndex(train.waypointIndex);
      if (nextWpIdx !== null) {
        train.x = wps[nextWpIdx].x;
        train.y = wps[nextWpIdx].y;
        train.waypointIndex = (nextWpIdx + 1) % wps.length;
        return;
      }
    }
    train.x = wp.x;
    train.y = wp.y;
    train.waypointIndex = (train.waypointIndex + 1) % wps.length;
  }

  /**
   * 座標が進入禁止エリア（プレイ可能境界外）にあるか判定する
   * @param x X 座標
   * @param y Y 座標
   * @returns 進入禁止エリア内なら true
   */
  private isOutsidePlayableBounds(x: number, y: number): boolean {
    const pb = this.world.map.playableBounds;
    if (!pb?.hasBorder) return false;
    return x < pb.minX || x > pb.maxX || y < pb.minY || y > pb.maxY;
  }

  /**
   * 進入禁止エリア内の次のスポーン起点ウェイポイントを探す
   * @param currentIdx 現在のウェイポイントインデックス
   * @returns 見つかったインデックス（無ければ null）
   */
  private findNextBorderSpawnIndex(currentIdx: number): number | null {
    const wps = this.world.map.trainLoopWaypoints;
    for (let offset = 1; offset < wps.length; offset++) {
      const idx = (currentIdx + offset) % wps.length;
      if (this.isOutsidePlayableBounds(wps[idx].x, wps[idx].y)) return idx;
    }
    return null;
  }
}
