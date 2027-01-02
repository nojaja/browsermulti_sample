import { DEFAULT_START_TIME } from '../../../domain/vfx/dayCycle';
import { loadMapCatalog } from '../../../map/MapData';
import { listOpfsMaps } from '../../../map/storage/opfsMapStorage';
import type { HostLobbySettings } from '../StorageService';
import { type LobbyScreenContext, leaveLobbyToTitle } from './LobbyContext';
import { buildLobbyOverlayHtml, readBaseSetupValues } from './LobbyForm';
import { selectedAttr } from './SettingsAndResultScreens';
export { buildLobbyOverlayHtml, readBaseSetupValues } from './LobbyForm';

export type { HostSessionEntry, LobbyScreenContext } from './LobbyContext';
export { readHostLobbySettings, renderLobbyInviteCard, setupHostLobbyControls } from './HostLobby';
export { renderGuestJoinScreen, handleGuestHostDisconnected } from './GuestLobby';
import { setupHostLobbyControls, isSelectOn, SEL_HOST_MODE, SEL_MAX_GUESTS, SEL_MID_JOIN } from './HostLobby';
const SEL_RECORD = '#sel-record';
/**
 * 処理名: ロビー画面表示
 * 処理概要: ソロ対戦またはマルチホスト用のルール設定・招待・参加者管理画面を描画する。
 * @param ctx ロビー画面コンテキスト
 * @param isMultiplayerHost マルチプレイホストモードか否か
 */
export function renderLobbyScreen(ctx: LobbyScreenContext, isMultiplayerHost: boolean): void {
  ctx.setState({ isMultiplayerHost });
  const profile = ctx.storage.loadProfile();
  const hostSaved = isMultiplayerHost ? ctx.storage.loadHostLobbySettings() : null;
  const initial: HostLobbySettings = hostSaved ?? {
    mapId: profile.lastMapId,
    mode: 'points',
    botCount: 2,
    timeLimitSec: 300,
    copsEnabled: true,
    targetValue: 50000,
    maxGuests: 5,
    hostSpectator: false,
    allowMidGameJoin: false,
    startTime: DEFAULT_START_TIME,
  };

  const ov = ctx.createOverlay(
    buildLobbyOverlayHtml(
      isMultiplayerHost,
      initial,
      profile.name,
      ctx.buildKeyControlsHelpHtml(),
      Boolean(ctx.hiddenMode),
    ),
  );
  bindReplayPlayButton(ctx, ov);
  void Promise.all([
    loadMapCatalog(),
    isMultiplayerHost ? listOpfsMaps('custom').catch(() => []) : Promise.resolve([]),
  ]).then(([catalog, opfsMaps]) => {
    const sel = ov.querySelector('#sel-map') as HTMLSelectElement | null;
    if (!sel) return;
    const prev = sel.value || initial.mapId;
    const stdOptions = catalog
      .map((m) => `<option value="${m.id}" ${selectedAttr(m.id === prev)}>${m.name}</option>`)
      .join('');
    if (opfsMaps.length === 0) {
      sel.innerHTML = stdOptions;
      return;
    }
    const opfsOptions = opfsMaps
      .map((m) => `<option value="${m.id}" ${selectedAttr(m.id === prev)}>[OPFS] ${m.name} (${m.id})</option>`)
      .join('');
    sel.innerHTML = `<optgroup label="標準マップ">${stdOptions}</optgroup><optgroup label="OPFS保存マップ">${opfsOptions}</optgroup>`;
  });

  if (isMultiplayerHost) {
    setupHostLobbyControls(ctx, ov, profile.name, profile.colorIndex);
  }

  ov.querySelector('#btn-start-match')?.addEventListener('click', () => {
    const { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime } = readBaseSetupValues(ov);
    // ホスト専用項目はソロ設定画面に描画されないため、要素が無ければ OFF 扱いになる
    const hostSpectator = isSelectOn(ov, SEL_HOST_MODE);
    const allowMidGameJoin = isSelectOn(ov, SEL_MID_JOIN);
    ctx.setState({ allowMidGameJoin });

    const activeGuestsCount = ctx.getState().hostSessions.filter((hs) => !hs.isSpectator).length;
    if (hostSpectator && botCount === 0 && activeGuestsCount === 0) {
      alert('参照モードでは、ゲスト1名以上または AI Bot 1体以上が必要です。');
      return;
    }
    if (mode === 'tag' && botCount + activeGuestsCount + (hostSpectator ? 0 : 1) < 2) {
      alert('Tagモードは最低2名のプレイヤーが必要です。');
      return;
    }

    ctx.storage.saveProfile({ ...profile, lastMapId: mapId });
    if (isMultiplayerHost) {
      const maxGuests = Number((ov.querySelector(SEL_MAX_GUESTS) as HTMLSelectElement).value);
      ctx.storage.saveHostLobbySettings({
        mapId,
        mode,
        botCount,
        timeLimitSec,
        copsEnabled,
        targetValue,
        maxGuests,
        hostSpectator,
        allowMidGameJoin,
        startTime,
      });
    }
    const recordReplay = isSelectOn(ov, SEL_RECORD);
    ctx.startMatchAsHost(
      { mode, mapId, targetValue, timeLimitSec, copsEnabled, maxWantedLevel: 4, startTime },
      botCount,
      hostSpectator,
      recordReplay,
    );
  });

  ov.querySelector('#btn-back')?.addEventListener('click', () => {
    leaveLobbyToTitle(ctx, true);
  });
}

/**
 * 「リプレイ再生」ボタンの紐付け（押すとファイル選択を開き、選んだファイルの再生を始める。§3.1）
 * @param ctx ロビー画面コンテキスト
 * @param ov ロビーオーバーレイ要素
 */
function bindReplayPlayButton(ctx: LobbyScreenContext, ov: HTMLDivElement): void {
  ov.querySelector('#btn-replay-play')?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.tctreplay';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) ctx.startReplayFromFile?.(file);
    });
    input.click();
  });
}
