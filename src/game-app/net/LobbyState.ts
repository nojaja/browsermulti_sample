import type { StartTimeSetting } from '../../domain/vfx/dayCycle';
import type { MapId } from '../game/constants';
import type { GameMode } from '../game/rules/GameRules';

export interface LobbyMatchSettings {
  mapId: MapId;
  mapName: string;
  mode: GameMode;
  botCount: number;
  timeLimitSec: number;
  copsEnabled: boolean;
  targetValue: number;
  maxGuests: number;
  allowMidGameJoin?: boolean;
  hostSpectator?: boolean;
  /** 開始時間（省略時はなし = 昼固定） */
  startTime?: StartTimeSetting;
}

/** 開始時間の選択肢の並び（visual_update_daytime_tokyo_spec §10.1） */
export const START_TIME_OPTIONS: readonly StartTimeSetting[] = ['none', 'morning', 'noon', 'night'];

/** 開始時間の表示名 */
export const START_TIME_LABELS: Readonly<Record<StartTimeSetting, string>> = {
  none: 'なし（昼固定）',
  morning: '朝（6:30）',
  noon: '昼（12:00）',
  night: '夜（21:00）',
};

export interface GuestProfileState {
  peerId: string;
  guestName?: string;
  announcedJoin: boolean;
}

export interface GuestProfileUpdateResult {
  guestName: string;
  announcedJoin: boolean;
  systemMessage: string | null;
}

/**
 * 処理名: ゲストプロフィール更新適用
 * 処理概要: 受信したゲストの名前変更や初回参加を判定し、更新後状態とシステム通知メッセージを生成する。
 * 実装理由: 初回参加通知と改名通知を重複なく一貫したルールで生成するため。
 * @param current 現在のゲストプロフィール状態
 * @param incoming 受信したプロフィール更新内容
 * @param incoming.name 更新後のプレイヤー名
 * @param incoming.colorIndex 更新後のカラーインデックス
 * @returns 更新後のゲスト状態と通知メッセージ
 */
export function applyGuestProfileUpdate(
  current: GuestProfileState,
  incoming: { name?: string; colorIndex?: number },
): GuestProfileUpdateResult {
  const nextName =
    typeof incoming.name === 'string' && incoming.name.trim()
      ? incoming.name.trim().slice(0, 16)
      : (current.guestName ?? `Guest-${current.peerId}`);

  if (!current.announcedJoin) {
    return {
      guestName: nextName,
      announcedJoin: true,
      systemMessage: `${nextName} がルームに参加しました。`,
    };
  }

  if (current.guestName && current.guestName !== nextName) {
    return {
      guestName: nextName,
      announcedJoin: true,
      systemMessage: `${current.guestName} が名前を ${nextName} に変更しました。`,
    };
  }

  return {
    guestName: nextName,
    announcedJoin: true,
    systemMessage: null,
  };
}

/**
 * ゲスト参加可否の判定結果。拒否時は必ず理由（reason）を持つ。
 */
export type GuestJoinCheck =
  | { allowed: true; asSpectator: boolean; reason?: undefined }
  | { allowed: false; asSpectator: false; reason: string };

/**
 * 処理名: ゲスト参加可否判定
 * 処理概要: 試合進行中フラグ・途中参加許可・現在人数と最大ゲスト数から参加可否と観戦扱いを判定する。
 * 実装理由: 定員超過や途中参加設定に応じた入室ルールを純粋関数として明確化するため。
 * @param activePlayerGuestCount 現在のアクティブプレイヤーゲスト数
 * @param maxGuests 許可される最大ゲスト数
 * @param matchInProgress 試合進行中か否か
 * @param allowMidGameJoin 途中参加を許可するか否か
 * @returns 参加可否・観戦参加フラグ・拒否理由
 */
export function canAcceptGuestJoin(
  activePlayerGuestCount: number,
  maxGuests: number,
  matchInProgress: boolean,
  allowMidGameJoin = false,
): GuestJoinCheck {
  if (matchInProgress) {
    if (allowMidGameJoin && activePlayerGuestCount < maxGuests) {
      return { allowed: true, asSpectator: false };
    }
    return { allowed: true, asSpectator: true };
  }
  if (activePlayerGuestCount >= maxGuests) {
    return {
      allowed: false,
      asSpectator: false,
      reason: `ルームが満員です（最大ゲスト数: ${maxGuests}名）`,
    };
  }
  return { allowed: true, asSpectator: false };
}

const MODE_LABELS: Record<GameMode, string> = {
  points: 'Points（スコア戦）',
  frag: 'Frag（キル数戦）',
  tag: 'Tag（鬼ごっこ）',
};

/**
 * 処理名: ロビー設定表示行整形
 * 処理概要: ロビーマッチ設定をラベルと表示文字列のペア配列へ変換する。
 * 実装理由: ゲスト側ロビー画面にホストの現在設定を一覧表示するため。
 * @param settings ロビーマッチ設定オブジェクト
 * @returns ラベルと値の表示用オブジェクト配列
 */
export function formatLobbySettingsRows(settings: LobbyMatchSettings): Array<{ label: string; value: string }> {
  const timeLabel = settings.timeLimitSec === 0 ? '無制限' : `${Math.round(settings.timeLimitSec / 60)}分`;
  return [
    { label: 'マップ', value: settings.mapName },
    { label: 'ゲームモード', value: MODE_LABELS[settings.mode] ?? settings.mode },
    { label: 'AI Bot 数', value: `${settings.botCount}体` },
    { label: '制限時間', value: timeLabel },
    { label: '警察（手配度）', value: settings.copsEnabled ? 'ON' : 'OFF' },
    { label: '開始時間', value: START_TIME_LABELS[settings.startTime ?? 'none'] ?? START_TIME_LABELS.none },
    { label: '勝利規定値', value: settings.targetValue.toLocaleString() },
    { label: '最大ゲスト数', value: `${settings.maxGuests}名` },
    { label: '途中参加', value: settings.allowMidGameJoin ? 'ON' : 'OFF' },
    { label: 'ホスト参加', value: settings.hostSpectator ? '参照モード' : 'プレイヤー' },
  ];
}

/**
 * 処理名: 観戦バナー文字列生成
 * 処理概要: 観戦モード中に画面上部へ表示する対象プレイヤー案内テキストを生成する。
 * 実装理由: 観戦者が現在誰の視点を見ているかと切替操作を明示するため。
 * @param playerName 観戦対象プレイヤー名
 * @returns フォーマットされたバナー文字列
 */
export function formatSpectateBannerText(playerName: string): string {
  return `👁️ 参照モード | 表示中: ${playerName} (十字キーで切替)`;
}

/**
 * 処理名: 次観戦ターゲットID取得
 * 処理概要: プレイヤーID一覧から現在ターゲットの前後（+1/-1）のプレイヤーIDを循環取得する。
 * 実装理由: 観戦モード中の視点切替を配列境界でループさせるため。
 * @param playerIds 参加プレイヤーID配列
 * @param currentTargetId 現在の観戦ターゲットID
 * @param direction 移動方向（1=次、-1=前）
 * @returns 次の観戦ターゲットID、または対象不在時は null
 */
export function nextSpectateTargetId(
  playerIds: string[],
  currentTargetId: string | null,
  direction: 1 | -1,
): string | null {
  if (playerIds.length === 0) return null;
  const idx = currentTargetId ? playerIds.indexOf(currentTargetId) : -1;
  if (idx < 0) return playerIds[0];
  const nextIdx = (idx + direction + playerIds.length) % playerIds.length;
  return playerIds[nextIdx];
}
