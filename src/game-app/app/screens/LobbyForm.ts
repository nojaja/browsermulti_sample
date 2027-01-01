import { normalizeStartTime, type StartTimeSetting } from '../../../domain/vfx/dayCycle';
import { MAPS } from '../../../map/MapData';
import { type MapId } from '../../game/constants';
import type { GameMode } from '../../game/rules/GameRules';
import type { HostLobbySettings } from '../StorageService';
import { buildMaxGuestOptionsHtml, buildStartTimeOptionsHtml, selectedAttr } from './SettingsAndResultScreens';
/** ホストロビーの「記録」（隠しモードのみ・ホストだけが持ちゲストへ送らない。replay_and_free_camera_spec §2.1） */
const RECORD_FIELD_HTML = `
       <div class="field">
         <label>記録</label>
         <select id="sel-record">
           <option value="0" selected>OFF</option>
           <option value="1">ON（リザルトでリプレイを保存）</option>
         </select>
       </div>`;

/**
 * ロビー画面HTMLの構築
 * ソロ／ホストロビー設定画面のマークアップ文字列を生成する。
 * @param isMultiplayerHost マルチプレイホストかどうか
 * @param initial 初期設定値（保存済みまたはデフォルト）
 * @param hostName ホストのプレイヤー名
 * @param keyControlsHelpHtml 操作説明HTML
 * @param hiddenMode 隠しモードか（ホストロビーの「記録」・マッチ設定の「リプレイ再生」を表示する）
 * @returns ロビー画面のHTML文字列
 */
export function buildLobbyOverlayHtml(
  isMultiplayerHost: boolean,
  initial: HostLobbySettings,
  hostName: string,
  keyControlsHelpHtml: string,
  hiddenMode = false,
): string {
  const mapOptions = MAPS.map(
    (m) => `<option value="${m.id}" ${selectedAttr(m.id === initial.mapId)}>${m.name}</option>`,
  ).join('');
  const title = isMultiplayerHost ? '📡 ホストロビー設定' : '🚗 マッチ設定（1人 / Bot戦）';
  const hostNameField = isMultiplayerHost
    ? `<div class="field" style="margin-bottom:10px">
         <label>自分のプレイヤー名（フォーカスアウトで反映）</label>
         <input id="inp-host-name" type="text" maxlength="16" value="${hostName}" style="width:100%" />
       </div>`
    : '';
  const recordField = hiddenMode ? RECORD_FIELD_HTML : '';
  const hostFields = isMultiplayerHost
    ? `<div class="field">
         <label>最大ゲスト数</label>
         <select id="sel-max-guests">${buildMaxGuestOptionsHtml(initial.maxGuests)}</select>
       </div>
       <div class="field">
         <label>ホスト参加形態</label>
         <select id="sel-host-mode">
           <option value="0" ${selectedAttr(!initial.hostSpectator)}>プレイヤーとして参加</option>
           <option value="1" ${selectedAttr(Boolean(initial.hostSpectator))}>参照モード（観戦のみ）</option>
         </select>
       </div>
       <div class="field">
         <label>途中参加</label>
         <select id="sel-mid-join">
           <option value="0" ${selectedAttr(!initial.allowMidGameJoin)}>OFF（開始後は参照モード）</option>
           <option value="1" ${selectedAttr(Boolean(initial.allowMidGameJoin))}>ON（途中から即時参加）</option>
         </select>
       </div>${recordField}`
    : '';
  // 隠しモードのマッチ設定（1人 / Bot戦）だけにリプレイ再生を置く（replay_and_free_camera_spec §3.1）
  const replayButton =
    hiddenMode && !isMultiplayerHost ? '<button id="btn-replay-play" class="btn">🎞 リプレイ再生</button>' : '';
  const inviteSection = isMultiplayerHost
    ? `<div id="host-connection-panel"></div>
       <div id="host-lobby-panel"></div>
       <div id="invite-area" style="margin-bottom:12px">
         <div id="invite-output"></div>
       </div>`
    : '';

  return `
    <h2 style="margin-bottom:12px">${title}</h2>
    ${hostNameField}
    <div class="form-grid">
      <div class="field">
        <label>マップ</label>
        <select id="sel-map">${mapOptions}</select>
      </div>
      <div class="field">
        <label>ゲームモード</label>
        <select id="sel-mode">
          <option value="points" ${selectedAttr(initial.mode === 'points')}>Points（スコア戦）</option>
          <option value="frag" ${selectedAttr(initial.mode === 'frag')}>Frag（キル数戦）</option>
          <option value="tag" ${selectedAttr(initial.mode === 'tag')}>Tag（鬼ごっこ）</option>
        </select>
      </div>
      <div class="field">
        <label>AI Bot 数</label>
        <select id="sel-bots">
          <option value="0" ${selectedAttr(initial.botCount === 0)}>0体（完全ソロ）</option>
          <option value="2" ${selectedAttr(initial.botCount === 2)}>2体</option>
          <option value="3" ${selectedAttr(initial.botCount === 3)}>3体</option>
          <option value="5" ${selectedAttr(initial.botCount === 5)}>5体（フル6人）</option>
        </select>
      </div>
      <div class="field">
        <label>制限時間</label>
        <select id="sel-time">
          <option value="180" ${selectedAttr(initial.timeLimitSec === 180)}>3分</option>
          <option value="300" ${selectedAttr(initial.timeLimitSec === 300)}>5分</option>
          <option value="600" ${selectedAttr(initial.timeLimitSec === 600)}>10分</option>
          <option value="0" ${selectedAttr(initial.timeLimitSec === 0)}>無制限</option>
        </select>
      </div>
      <div class="field">
        <label>警察（手配度）</label>
        <select id="sel-cops">
          <option value="1" ${selectedAttr(initial.copsEnabled)}>ON</option>
          <option value="0" ${selectedAttr(!initial.copsEnabled)}>OFF</option>
        </select>
      </div>
      <div class="field">
        <label>開始時間</label>
        <select id="sel-start-time">${buildStartTimeOptionsHtml(normalizeStartTime(initial.startTime))}</select>
      </div>
      <div class="field">
        <label>勝利規定値</label>
        <input id="inp-target" type="number" value="${initial.targetValue}" min="0" step="1000" />
      </div>
      ${hostFields}
    </div>
    ${inviteSection}
    ${keyControlsHelpHtml}
    <div class="btn-stack">
      <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
      ${replayButton}
      <button id="btn-back" class="btn">${isMultiplayerHost ? '🚪 ルームを解散' : '← 戻る'}</button>
    </div>
  `;
}

/**
 * 基本ロビー設定の読み取り
 * オーバーレイ内の共通セレクト・入力要素からマッチ基本設定を取得する。
 * @param ov ロビーオーバーレイ要素
 * @returns マップ・モード・Bot数・制限時間・警察有無・目標値・開始時間
 */
export function readBaseSetupValues(ov: HTMLDivElement): {
  mapId: MapId;
  mode: GameMode;
  botCount: number;
  timeLimitSec: number;
  copsEnabled: boolean;
  targetValue: number;
  startTime: StartTimeSetting;
} {
  const mapId = (ov.querySelector('#sel-map') as HTMLSelectElement).value as MapId;
  const mode = (ov.querySelector('#sel-mode') as HTMLSelectElement).value as GameMode;
  const botCount = Number((ov.querySelector('#sel-bots') as HTMLSelectElement).value);
  const timeLimitSec = Number((ov.querySelector('#sel-time') as HTMLSelectElement).value);
  const copsEnabled = (ov.querySelector('#sel-cops') as HTMLSelectElement).value === '1';
  const targetValue = Number((ov.querySelector('#inp-target') as HTMLInputElement).value);
  const startTime = normalizeStartTime((ov.querySelector('#sel-start-time') as HTMLSelectElement | null)?.value);
  return { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime };
}
