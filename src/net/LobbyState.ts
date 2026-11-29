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
}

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

export function applyGuestProfileUpdate(
  current: GuestProfileState,
  incoming: { name?: string; colorIndex?: number }
): GuestProfileUpdateResult {
  const nextName =
    typeof incoming.name === 'string' && incoming.name.trim()
      ? incoming.name.trim().slice(0, 16)
      : current.guestName ?? `Guest-${current.peerId}`;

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

export function canAcceptGuestJoin(
  activePlayerGuestCount: number,
  maxGuests: number,
  matchInProgress: boolean,
  allowMidGameJoin = false
): { allowed: boolean; asSpectator: boolean; reason?: string } {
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

export function formatLobbySettingsRows(
  settings: LobbyMatchSettings
): Array<{ label: string; value: string }> {
  const timeLabel = settings.timeLimitSec === 0 ? '無制限' : `${Math.round(settings.timeLimitSec / 60)}分`;
  return [
    { label: 'マップ', value: settings.mapName },
    { label: 'ゲームモード', value: MODE_LABELS[settings.mode] ?? settings.mode },
    { label: 'AI Bot 数', value: `${settings.botCount}体` },
    { label: '制限時間', value: timeLabel },
    { label: '警察（手配度）', value: settings.copsEnabled ? 'ON' : 'OFF' },
    { label: '勝利規定値', value: settings.targetValue.toLocaleString() },
    { label: '最大ゲスト数', value: `${settings.maxGuests}名` },
    { label: '途中参加', value: settings.allowMidGameJoin ? 'ON' : 'OFF' },
    { label: 'ホスト参加', value: settings.hostSpectator ? '参照モード' : 'プレイヤー' },
  ];
}

export function formatSpectateBannerText(playerName: string): string {
  return `👁️ 参照モード | 表示中: ${playerName} (十字キーで切替)`;
}

export function nextSpectateTargetId(
  playerIds: string[],
  currentTargetId: string | null,
  direction: 1 | -1
): string | null {
  if (playerIds.length === 0) return null;
  const idx = currentTargetId ? playerIds.indexOf(currentTargetId) : -1;
  if (idx < 0) return playerIds[0];
  const nextIdx = (idx + direction + playerIds.length) % playerIds.length;
  return playerIds[nextIdx];
}
