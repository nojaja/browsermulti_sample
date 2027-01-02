import * as THREE from 'three';
import { DestinationMarkerVfx } from '../engine/vfx/DestinationMarkerVfx';
import { type MissionMarkerView, missionMarkersOf } from '../game/systems/mission/MissionMarkerFrame';
import type { VehicleMissionState } from '../game/systems/mission/MissionTypes';
import { WorldState } from '../game/WorldState';
import type { GameSession } from './GameSession';
/** 売却・降車と乗車の各マーカーを生成し、完了時の消去演出を選ぶ。 */
export class GameDestinationMarkers {
  /** @param session ミッションの完了イベントを取得する試合状態 */
  constructor(private readonly session: Pick<GameSession, 'world'>) {}
  /** 目的地マーカー（main = 売却・降車、pickup = 乗車。バスは両方を同時に出す） */
  private destinationMarkers: Record<'main' | 'pickup', DestinationMarkerVfx> | null = null;

  /** 表示中の目的地マーカーのキー */
  private readonly shownMarkerKeys: Record<'main' | 'pickup', string | null> = { main: null, pickup: null };

  /**
   * 目的地マーカーを作り直す
   * @param world ワールド状態
   * @returns シーンへ追加するグループ
   */
  rebuildDestinationMarkers(world: WorldState): THREE.Group[] {
    this.destinationMarkers?.main.dispose();
    this.destinationMarkers?.pickup.dispose();
    /**
     * 接地面の高さを返す
     * @param x ワールド X
     * @param y ワールド Y
     * @param refZ 基準の高さ
     * @returns 高さ [m]
     */
    const groundAt = (x: number, y: number, refZ?: number) => world.getGroundElevationAt(x, y, refZ);
    const main = new DestinationMarkerVfx(groundAt);
    const pickup = new DestinationMarkerVfx(groundAt);
    this.destinationMarkers = { main, pickup };
    this.shownMarkerKeys.main = null;
    this.shownMarkerKeys.pickup = null;
    return [main.group, pickup.group];
  }

  /**
   * フォーカス対象プレイヤーの目的地マーカーVFXを同期・更新する。
   * 通常時はローカルプレイヤー、参照モード時は表示中プレイヤーのミッションを表示する。
   * 乗客のいるバスは降車マーカーと乗車マーカーを同時に出す（game_rules_and_master_data §4.7）。
   * @param mission 表示対象のアクティブなミッション（無ければ null）
   * @param ownerId ミッション表示対象プレイヤーID
   * @param rawDt フレーム経過時間（秒）
   * @param tutorialMarker チュートリアルの目標マーカー（無ければ null）
   */
  syncDestinationMarkerVfx(
    mission: VehicleMissionState | null,
    ownerId: string,
    rawDt: number,
    tutorialMarker: MissionMarkerView | null = null,
  ): void {
    const views = mission ? missionMarkersOf(mission) : tutorialMarker ? [tutorialMarker] : [];
    const pickup = views.find((v) => v.kind === 'pickup');
    const main = views.find((v) => v.kind !== 'pickup');
    this.syncDestinationMarkerSlot('main', main, ownerId, rawDt);
    this.syncDestinationMarkerSlot('pickup', pickup, ownerId, rawDt);
  }

  /**
   * 目的地マーカー 1 つを同期・更新する
   * @param slot マーカーの枠（main = 売却・降車、pickup = 乗車）
   * @param view 表示する内容（出さないなら undefined）
   * @param ownerId ミッション表示対象プレイヤーID
   * @param rawDt フレーム経過時間（秒）
   */
  private syncDestinationMarkerSlot(
    slot: 'main' | 'pickup',
    view: MissionMarkerView | undefined,
    ownerId: string,
    rawDt: number,
  ): void {
    const marker = this.destinationMarkers?.[slot];
    if (!marker) return;
    const shownKey = this.shownMarkerKeys[slot];
    this.shownMarkerKeys[slot] = view?.key ?? null;

    if (view) {
      const { x, y, yaw, size } = view.frame;
      marker.setKind(view.kind);
      marker.setLabel(view.label);
      if (shownKey === view.key) marker.setTransform(x, y, view.z, yaw);
      else marker.show(x, y, view.z, yaw, size);
    } else if (shownKey !== null) {
      const completed = this.session.world?.vehicleMissions.recentEvents.some(
        (ev) => ev.ownerId === ownerId && ev.type === 'completed' && shownKey.startsWith(`${ev.missionId}:`),
      );
      marker.hide(completed ? 'reached' : 'cancelled');
    }

    marker.update(rawDt);
  }
}
