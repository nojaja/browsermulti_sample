import type { WorldState } from '../game/WorldState';
import { buildSeedReproUrl } from './DebugSeed';

/** コンソール呼び出し時点での自機と描画状態。 */
interface DebugState {
  world: WorldState | null;
  localPlayerId: string;
  isGuest: boolean;
  occluded: boolean;
  seeThroughFactor: number;
}

/**
 * シードの再現と自機の確認用に window.gameDebug を公開する。
 * @param getSeed 最新の試合シードを読む関数
 * @param getState 最新の自機状態を読む関数
 */
export function exposeDebugConsoleApi(getSeed: () => number | null, getState: () => DebugState): void {
  Object.defineProperty(window, 'gameDebug', {
    configurable: true,
    value: Object.freeze({
      /**
       * 現在の試合シード
       * @returns シード（試合外は null）
       */
      seed: getSeed,
      /**
       * 再現用 URL
       * @returns ?seed= を付けた現在の URL（試合外は null）
       */
      reproUrl: () => {
        const seed = getSeed();
        return seed === null ? null : buildSeedReproUrl(window.location.href, seed);
      },
      /**
       * 自機状態のスナップショット
       * @returns 座標・接地高さ・状態（試合外は null）
       */
      localPlayer: () => describeLocalPlayerForDebug(getState()),
      /**
       * 自機の瞬間移動（場所に依存する表示不具合の再現用。ソロ・ホストのみ）
       * @param x - ワールド X [m]
       * @param y - ワールド Y [m]
       * @returns 移動後の自機状態（ゲスト・試合外は null）
       */
      teleport: (x: number, y: number) => teleportLocalPlayerForDebug(getState(), x, y),
    }),
  });
}

/**
 * 処理名: 自機の瞬間移動（デバッグ）
 * 処理概要: 自機（乗車中は降車させて）を指定座標の接地面へ移動する。ワールドを持つソロ・ホストだけで有効。
 * 実装理由: 坂道・高台など特定の場所でだけ起きる表示不具合を、その場所へ直接移動して再現・確認するため。
 * @param state 現在の試合状態
 * @param x ワールド X [m]
 * @param y ワールド Y [m]
 * @returns 移動後の自機状態（ゲスト・試合外は null）
 */
export function teleportLocalPlayerForDebug(state: DebugState, x: number, y: number): Record<string, unknown> | null {
  const p = state.world?.players.get(state.localPlayerId);
  if (state.isGuest || !state.world || !p || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (p.vehicleId) state.world.forceExitVehicle(p.id, 0);
  p.boarding = null;
  p.x = x;
  p.y = y;
  p.z = state.world.getGroundElevationAt(x, y);
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  return describeLocalPlayerForDebug(state);
}

/**
 * 処理名: 自機状態のデバッグ取得
 * 処理概要: 自機の座標・高さ・接地高さ・生存/乗車/ダウン状態・See-Through の遮蔽判定のコピーを返す（ゲーム状態は変更しない）。
 * 実装理由: 表示不具合の発生時に、自機が地面に対してどこにいるかをデバッグコンソールから確認するため。
 * @param state 現在の試合状態
 * @returns 自機状態のスナップショット（試合外・観戦時は null）
 */
function describeLocalPlayerForDebug(state: DebugState): Record<string, unknown> | null {
  const p = state.world?.players.get(state.localPlayerId);
  if (!state.world || !p) return null;
  return {
    id: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    groundZ: state.world.getGroundElevationAt(p.x, p.y),
    alive: p.alive,
    downed: p.downed,
    vehicleId: p.vehicleId,
    hp: p.hp,
    // See-Through の遮蔽判定（v3 マップ: カメラ→自機のレイキャスト結果）と透かしの強さ
    occluded: state.occluded,
    seeThroughFactor: state.seeThroughFactor,
  };
}
