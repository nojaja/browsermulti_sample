/** 隠しモードを有効にする URL クエリ名（?hidden=1。replay_and_free_camera_spec §1） */
export const HIDDEN_MODE_PARAM = 'hidden';

/** 隠しモードを有効とみなす値（大文字小文字を区別しない） */
const ENABLED_VALUES = new Set(['1', 'true', 'on']);

/**
 * 隠しモードの判定
 * 起動 URL に ?hidden=1 がある端末だけでリプレイ・フリーカメラを使えるようにし、通常のプレイヤーには表示しないため。
 * @param search location.search 相当の文字列
 * @returns 隠しモードなら true
 */
export function isHiddenModeEnabled(search: string): boolean {
  const value = new URLSearchParams(search).get(HIDDEN_MODE_PARAM);
  return value !== null && ENABLED_VALUES.has(value.trim().toLowerCase());
}

/** フリーカメラ利用可否の判定に使う状態 */
export interface FreeCameraEligibility {
  /** 隠しモードか */
  hiddenMode: boolean;
  /** 参照モード（観戦）で試合に入っているか */
  isSpectator: boolean;
  /** リプレイ再生中か */
  isReplay: boolean;
}

/**
 * フリーカメラ（P キー）を使えるかの判定（replay_and_free_camera_spec §4.1）
 * @param state 隠しモード・参照モード・リプレイ再生の状態
 * @returns 使えるなら true
 */
export function canUseFreeCamera(state: FreeCameraEligibility): boolean {
  return state.hiddenMode && (state.isSpectator || state.isReplay);
}

/**
 * 参照モードの Bot 目標表示（F4 キー）を使えるかの判定（replay_and_free_camera_spec §5.1）
 * リプレイ再生も参照モードとして入るため、隠しモードかつ参照モードなら使える。
 * @param state 隠しモード・参照モードの状態
 * @param state.hiddenMode 隠しモードか
 * @param state.isSpectator 参照モード（観戦・リプレイ再生）か
 * @returns 使えるなら true
 */
export function canShowBotGoalDebug(state: { hiddenMode: boolean; isSpectator: boolean }): boolean {
  return state.hiddenMode && state.isSpectator;
}
