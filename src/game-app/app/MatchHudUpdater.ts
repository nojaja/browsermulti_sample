import * as THREE from 'three';
import type { AudioEngine } from '../engine/audio/AudioEngine';
import { isVehicleRadioAllowed } from '../engine/audio/VehicleMusic';
import { DESTINATION_MARKER_COLORS } from '../engine/vfx/DestinationMarkerVfx';
import { PLAYER_CONFIG, VEHICLES } from '../game/constants';
import { type MissionMarkerView, missionArrowTargetOf } from '../game/systems/mission/MissionMarkerFrame';
import type { VehicleMissionState } from '../game/systems/mission/MissionTypes';
import type { VehicleActor } from '../game/VehicleActor';
import type { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import type { TouchControlMode } from '../input/TouchOverlay';
import type { VpadRect } from '../input/vpadLayout';
import { applyVpadRect, clearVpadRect, VPAD_UNIT_VAR } from '../input/vpadPlacement';
import { formatSpectateBannerText } from '../net/LobbyState';
import { getPlayerColorHex } from '../net/PeerSync';
import type { MatchTimerHud } from '../ui/MatchTimerHud';
import { type NotificationStack, WASTED_OVERLAY_TEXT } from '../ui/NotificationStack';
import type { computeNameTags, OrbitArrowPosition, RadarIndicator } from '../ui/RadarIndicator';
import {
  computeHeartCount,
  resolveActiveBuffsHud,
  resolveHotbarHud,
  resolveHudRankList,
  resolveVehicleHealthHud,
  type ScoreHudManager,
} from '../ui/ScoreHudController';
import {
  computeScreenPointer,
  type PlayerPointerOverlay,
  type ScreenPointer,
  unprojectToHeight,
} from '../ui/ScreenPointer';
import { ORBIT_ARROW_HEIGHT } from '../ui/WorldHudRenderer';

const HUD_HOTBAR_SELECTOR = '#hud-hotbar';
/** 画面上の矢印で指す他プレイヤーの頭の高さ（足元から）[m] */
const PLAYER_POINTER_HEAD_HEIGHT = 2.2;

/**
 * バフアイコンHTML生成
 * 1つのアクティブバフ項目をHTML要素へ整形する。
 * updateHud内のネストしたテンプレートリテラルを解消するために実装。
 * @param b バフ表示項目
 * @param b.color 表示色
 * @param b.label ツールチップラベル
 * @param b.symbol 絵文字シンボル
 * @param b.valueText 残り時間等の値テキスト
 * @returns バフ項目のHTML文字列
 */
function formatBuffItemHtml(b: { color: string; label: string; symbol: string; valueText?: string }): string {
  const valSpan = b.valueText ? `<span style="font-size:0.7rem">${b.valueText}</span>` : '';
  return `<div class="hud-buff-item" style="color:${b.color}" title="${b.label}"><span>${b.symbol}</span>${valSpan}</div>`;
}

/**
 * 試合中 HUD（ランキング・タイマー・通知・チャット・ホットバー・自機ステータス）とプレイヤーポインター矢印の更新を担当する。
 */
export class MatchHudUpdater {
  private lastHotbarSignature: string | undefined;
  private lastTimerHtml: string | undefined;
  private lastRanksHtml: string | undefined;
  private lastCenterHtml: string | undefined;
  private lastWastedHtml: string | undefined;
  private lastChatHtml: string | undefined;
  private lastSelfHtml: string | undefined;
  readonly radarPlayersBuf: PlayerEntity[] = [];
  readonly nameTagInputsBuf: Parameters<typeof computeNameTags>[1] = [];
  private readonly nameTagPool: Parameters<typeof computeNameTags>[1] = [];
  private readonly pointerProjectTmp = new THREE.Vector3();
  private readonly pointerTmp: ScreenPointer = { mode: 'far', x: 0, y: 0, angleRad: 0, blend: 0 };
  private readonly pointerEdgeTmp = new THREE.Vector3();
  private readonly orbitIndicatorsBuf: RadarIndicator[] = [];

  /**
   * ホットバー署名キャッシュをクリアして次回更新で再描画させる。
   */
  resetHotbarSignature(): void {
    this.lastHotbarSignature = undefined;
  }

  /**
   * 全 HUD の描画キャッシュを無効化し、次回更新では空の表示も DOM に反映する。
   */
  resetAllSignatures(): void {
    this.resetHotbarSignature();
    this.lastTimerHtml = undefined;
    this.lastRanksHtml = undefined;
    this.lastCenterHtml = undefined;
    this.lastWastedHtml = undefined;
    this.lastChatHtml = undefined;
    this.lastSelfHtml = undefined;
  }

  /**
   * 試合中 HUD 全体を更新し、描画済みの内容と一致する DOM 領域は書き換えない。
   * @param hudLayer HUD ルート DOM 要素
   * @param world ワールド状態
   * @param focusPlayer フォーカス対象プレイヤー
   * @param isSpectator 観戦モードフラグ
   * @param touchControlMode スマホ操作方式
   * @param scoreHud スコア HUD マネージャ
   * @param timerHud タイマー HUD
   * @param noticeStack 通知スタック
   * @param audio オーディオエンジン
   */
  updateHud(
    hudLayer: HTMLDivElement,
    world: WorldState,
    focusPlayer: PlayerEntity | undefined,
    isSpectator: boolean,
    touchControlMode: TouchControlMode,
    scoreHud: ScoreHudManager,
    timerHud: MatchTimerHud,
    noticeStack: NotificationStack,
    audio: AudioEngine,
  ): void {
    const ranksEl = hudLayer.querySelector('#hud-ranks') as HTMLDivElement;
    const timerEl = hudLayer.querySelector('#hud-timer') as HTMLDivElement | null;
    const centerEl = hudLayer.querySelector('#hud-center') as HTMLDivElement;
    const wastedEl = hudLayer.querySelector('#hud-wasted') as HTMLDivElement | null;
    const chatEl = hudLayer.querySelector('#hud-chat') as HTMLDivElement | null;
    const selfEl = hudLayer.querySelector('#hud-self') as HTMLDivElement;

    this.updateHudRanks(ranksEl, world, scoreHud);
    if (timerEl) {
      const rem = world.rules.getRemainingSec();
      const nextTimerHtml = timerHud.isVisible() ? `<div class="hud-lcd-timer">${timerHud.formatTime(rem)}</div>` : '';
      if (nextTimerHtml !== this.lastTimerHtml) {
        this.lastTimerHtml = nextTimerHtml;
        timerEl.innerHTML = nextTimerHtml;
      }
    }

    this.updateHudCenter(centerEl, wastedEl, chatEl, world, focusPlayer, isSpectator, noticeStack);
    const hotbarEl = hudLayer.querySelector(HUD_HOTBAR_SELECTOR) as HTMLDivElement | null;
    if (focusPlayer) {
      this.updateHudSelf(selfEl, world, focusPlayer, scoreHud, audio);
      if (hotbarEl) {
        this.updateHudHotbar(hotbarEl, world, focusPlayer, touchControlMode);
      }
    } else if (hotbarEl) {
      hotbarEl.innerHTML = '';
      this.resetHotbarSignature();
    }
  }

  /**
   * ランキングHUDの更新
   * 上位プレイヤーのスコア・キル数・タッグ王冠アイコンをDOMへ反映する。
   * updateHudの認知的複雑度を10以下に抑えるために実装。
   * @param ranksEl ランキング表示要素
   * @param world ワールド状態
   * @param scoreHud スコア HUD マネージャ
   */
  private updateHudRanks(ranksEl: HTMLDivElement, world: WorldState, scoreHud: ScoreHudManager): void {
    const ranked = resolveHudRankList(world.rules.getRankedCombatants());
    const nextRanksHtml = ranked
      .map((c, idx) => {
        const col = getPlayerColorHex(world, c.id, idx);
        const dispScore = scoreHud.getDisplayScore(c.id);
        return `<div class="hud-rank-item" style="border-left-color:${col};color:${col}">
          ${c.isTagTarget ? '👑 ' : ''}${c.name}: $${dispScore.toLocaleString()} (${c.kills}K)
        </div>`;
      })
      .join('');
    if (nextRanksHtml !== this.lastRanksHtml) {
      this.lastRanksHtml = nextRanksHtml;
      ranksEl.innerHTML = nextRanksHtml;
    }
  }

  /**
   * 中央通知・WASTED・チャットHUDの更新
   * 観戦バナー・手配度アイコン・車両/中央通知・WASTED表示・チャット行を更新する。
   * updateHudの認知的複雑度とネストした条件式を解消するために実装。
   * @param centerEl 中央通知コンテナ要素
   * @param wastedEl WASTEDオーバーレイ要素
   * @param chatEl チャット表示要素
   * @param world ワールド状態
   * @param lp フォーカス対象プレイヤー
   * @param isSpectator 観戦モードフラグ
   * @param noticeStack 通知スタック
   */
  private updateHudCenter(
    centerEl: HTMLDivElement,
    wastedEl: HTMLDivElement | null,
    chatEl: HTMLDivElement | null,
    world: WorldState,
    lp: PlayerEntity | undefined,
    isSpectator: boolean,
    noticeStack: NotificationStack,
  ): void {
    const stars = lp && lp.wantedLevel > 0 ? '👮'.repeat(lp.wantedLevel) : '';
    const isSpotting = lp ? (world.npcManager.policeSpottingPlayer.get(lp.id) ?? false) : false;
    const layout = noticeStack.getLayoutState();
    const spectateBanner =
      isSpectator && lp
        ? `<div class="hud-vehicle-banner hud-spectate-banner">${formatSpectateBannerText(lp.name)}</div>`
        : '';
    const spottingCls = isSpotting ? ' hud-wanted-spotting' : '';
    const wantedHtml = stars
      ? `<div class="hud-wanted-icons${spottingCls}" style="font-size:1.1rem;text-shadow:0 1px 3px #000">${stars}</div>`
      : '';
    const bannerHtml = layout.vehicleBanner ? `<div class="hud-vehicle-banner">${layout.vehicleBanner.text}</div>` : '';
    const noticesHtml = layout.centerNotices.map((n) => `<div class="hud-center-notice">${n.text}</div>`).join('');
    const nextCenterHtml = `${spectateBanner}${wantedHtml}${bannerHtml}${noticesHtml}`;
    if (nextCenterHtml !== this.lastCenterHtml) {
      this.lastCenterHtml = nextCenterHtml;
      centerEl.innerHTML = nextCenterHtml;
    }
    this.updateHudWastedAndChat(wastedEl, chatEl, layout);
  }

  /**
   * WASTED表示およびチャット欄HUD更新
   * WASTEDオーバーレイの表示切り替えとチャットログ行のDOM描画を行う。
   * updateHudCenterの認知的複雑度を10以下に抑えるために実装。
   * @param wastedEl WASTEDオーバーレイ要素
   * @param chatEl チャット表示要素
   * @param layout 通知スタックの現在レイアウト状態
   */
  private updateHudWastedAndChat(
    wastedEl: HTMLDivElement | null,
    chatEl: HTMLDivElement | null,
    layout: ReturnType<NotificationStack['getLayoutState']>,
  ): void {
    if (wastedEl) {
      const nextWastedHtml = layout.wastedVisible ? `<div class="hud-wasted-overlay">${WASTED_OVERLAY_TEXT}</div>` : '';
      if (nextWastedHtml !== this.lastWastedHtml) {
        this.lastWastedHtml = nextWastedHtml;
        wastedEl.innerHTML = nextWastedHtml;
      }
    }
    if (chatEl) {
      const nextChatHtml = layout.chatMessages
        .map((m) => `<div class="hud-chat-line" style="color:${m.colorHex}">${m.senderName}: ${m.text}</div>`)
        .join('');
      if (nextChatHtml !== this.lastChatHtml) {
        this.lastChatHtml = nextChatHtml;
        chatEl.innerHTML = nextChatHtml;
      }
    }
  }

  /**
   * 他プレイヤーを指す画面上の矢印を出す（同じ画面なら頭上の下向き矢印、画面に入る手前なら画面の端の矢印）。
   * その手前（transition）は、自機の周りの矢印を画面の端の位置（矢印を描く高さの水平面）へ距離に合わせて動かす
   * @param world ワールド状態
   * @param indicators 他プレイヤーの方向
   * @param overlay プレイヤーポインターオーバーレイ
   * @param camera アクティブカメラ
   * @param w コンテナ幅 [px]
   * @param h コンテナ高さ [px]
   * @returns 画面の矢印で指さなかったプレイヤーの方向（自機の周りの矢印で指す。使い回しの配列）
   */
  updatePlayerPointers(
    world: WorldState,
    indicators: RadarIndicator[],
    overlay: PlayerPointerOverlay | null,
    camera: THREE.Camera | undefined,
    w: number,
    h: number,
  ): RadarIndicator[] {
    if (!overlay || !camera) return indicators;
    const far = this.orbitIndicatorsBuf;
    far.length = 0;
    overlay.begin();
    for (const ind of indicators) {
      const pl = world.players.get(ind.id);
      if (!pl) continue;
      const v = this.pointerProjectTmp.set(pl.x, pl.z + PLAYER_POINTER_HEAD_HEIGHT, pl.y).project(camera);
      const p = computeScreenPointer(v.x, v.y, v.z > 1, w, h, this.pointerTmp);
      if (p.mode === 'transition') this.setOrbitEdgeTarget(ind, p, w, h, camera);
      if (p.mode === 'far' || p.mode === 'transition') far.push(ind);
      else overlay.push(ind.colorHex, p);
    }
    return far;
  }

  /**
   * 目的地を指す画面上の縁のみ矢印を更新し、遠方時は公転矢印情報を返す。
   * @param local 自機プレイヤー
   * @param mission アクティブなミッション（無ければ null）
   * @param overlay プレイヤーポインターオーバーレイ
   * @param camera アクティブカメラ
   * @param w コンテナ幅 [px]
   * @param h コンテナ高さ [px]
   * @param tutorialMarker チュートリアルの目標マーカー（無ければ null）
   * @returns 画面外（公転矢印で描画すべき場合）の矢印情報、不要なら null
   */
  updateDestinationPointer(
    local: PlayerEntity,
    mission: VehicleMissionState | null,
    overlay: PlayerPointerOverlay | null,
    camera: THREE.Camera | undefined,
    w: number,
    h: number,
    tutorialMarker: MissionMarkerView | null = null,
  ): OrbitArrowPosition | null {
    const target =
      (mission && missionArrowTargetOf(mission)) ||
      (tutorialMarker
        ? {
            x: tutorialMarker.frame.x,
            y: tutorialMarker.frame.y,
            z: tutorialMarker.z,
            kind: tutorialMarker.kind,
          }
        : null);
    if (!target) {
      overlay?.end();
      return null;
    }
    const dx = target.x - local.x;
    const dy = target.y - local.y;
    const angleRad = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);
    const colorHex = DESTINATION_MARKER_COLORS[target.kind].primary;
    const ind: RadarIndicator = {
      id: mission?.id ?? tutorialMarker?.key ?? 'destination',
      angleRad,
      distanceMeters: dist,
      colorHex,
      isTagTarget: false,
    };

    if (overlay && camera) {
      const v = this.pointerProjectTmp.set(target.x, target.z + 3.2, target.y).project(camera);
      const p = computeScreenPointer(v.x, v.y, v.z > 1, w, h, this.pointerTmp);
      if (p.mode === 'onscreen' || p.mode === 'edge') {
        overlay.pushOutline(colorHex, p);
        overlay.end();
        return null;
      }
      if (p.mode === 'transition') {
        this.setOrbitEdgeTarget(ind, p, w, h, camera);
      }
      overlay.end();
    }

    const ringMeters = (local.vehicleId ? 1.1 : 0.7) * PLAYER_CONFIG.tileSizeMeters;
    const baseX = local.x + ringMeters * Math.cos(angleRad);
    const baseY = local.y + ringMeters * Math.sin(angleRad);
    const t = ind.edgeBlend ?? 0;
    return {
      ...ind,
      worldX: baseX + ((ind.edgeWorldX ?? baseX) - baseX) * t,
      worldY: baseY + ((ind.edgeWorldY ?? baseY) - baseY) * t,
      alpha: 1.0,
      scale: 1.0,
    };
  }

  /**
   * 自機の周りの矢印の移動先（画面の端の位置を、矢印を描く高さの水平面へ戻した点）を方向に書く
   * @param ind 他プレイヤーの方向
   * @param p 画面の端の位置と進み具合
   * @param w 画面の幅 [px]
   * @param h 画面の高さ [px]
   * @param camera カメラ
   */
  private setOrbitEdgeTarget(ind: RadarIndicator, p: ScreenPointer, w: number, h: number, camera: THREE.Camera): void {
    const out = this.pointerEdgeTmp;
    if (!unprojectToHeight(camera, (p.x / w) * 2 - 1, 1 - (p.y / h) * 2, ORBIT_ARROW_HEIGHT, out)) return;
    ind.edgeWorldX = out.x;
    ind.edgeWorldY = out.z;
    ind.edgeBlend = p.blend;
  }

  /**
   * ワールドHUD描画用のプレイヤー配列・ネームタグ入力バッファを毎フレーム再利用更新する。
   * @param world ワールド状態
   */
  fillHudPlayerBuffers(world: WorldState): void {
    this.radarPlayersBuf.length = 0;
    this.nameTagInputsBuf.length = 0;
    let idx = 0;
    for (const pl of world.players.values()) {
      if (pl.loading) continue;
      this.radarPlayersBuf.push(pl);
      let entry = this.nameTagPool[idx];
      if (!entry) {
        entry = {
          id: pl.id,
          name: pl.name,
          x: pl.x,
          y: pl.y,
          z: pl.z,
          alive: pl.alive,
          invisTimer: pl.invisTimer,
          colorIndex: pl.colorIndex,
          inVehicle: Boolean(pl.vehicleId),
        };
        this.nameTagPool.push(entry);
      } else {
        entry.id = pl.id;
        entry.name = pl.name;
        entry.x = pl.x;
        entry.y = pl.y;
        entry.z = pl.z;
        entry.alive = pl.alive;
        entry.invisTimer = pl.invisTimer;
        entry.colorIndex = pl.colorIndex;
        entry.inVehicle = Boolean(pl.vehicleId);
      }
      idx++;
      this.nameTagInputsBuf.push(entry);
    }
  }

  /**
   * 選択中のスマホ操作方式に応じてホットバー要素へ is-plan-a / is-plan-e / is-plan-f クラスを付与・解除する。
   * @param hudLayer HUD ルート DOM 要素
   * @param mode スマホ操作方式
   * @param lp ローカルプレイヤー
   */
  syncHotbarModeClass(hudLayer: HTMLDivElement | null, mode: TouchControlMode, lp: PlayerEntity | undefined): void {
    const hotbarEl = hudLayer?.querySelector(HUD_HOTBAR_SELECTOR);
    hotbarEl?.classList.toggle('is-plan-a', mode === 'plan_a');
    hotbarEl?.classList.toggle('is-plan-e', mode === 'plan_e');
    hotbarEl?.classList.toggle('is-plan-f', mode === 'plan_f');
    hotbarEl?.classList.toggle('is-in-vehicle', Boolean(lp?.vehicleId));
  }

  /**
   * 案F のインベントリ配置（設計書のアンカー起点で解決済みの矩形）をホットバーへ適用する。
   * 解決結果がない（案F 以外・タッチオーバーレイ非表示）場合はインライン配置を解除してスタイルシートの配置へ戻す。
   * @param hudLayer HUD ルート DOM 要素
   * @param placement 解決済みのインベントリ矩形と論理 1px の実寸（px）
   */
  applyHotbarPlacement(hudLayer: HTMLDivElement | null, placement: (VpadRect & { scale: number }) | null): void {
    const hotbarEl = hudLayer?.querySelector<HTMLDivElement>(HUD_HOTBAR_SELECTOR);
    if (!hotbarEl) return;
    if (!placement) {
      clearVpadRect(hotbarEl);
      hotbarEl.style.removeProperty(VPAD_UNIT_VAR);
      return;
    }
    applyVpadRect(hotbarEl, placement);
    // ホットバーはタッチオーバーレイと同じ画面全体基準（fixed）で配置する
    hotbarEl.style.position = 'fixed';
    hotbarEl.style.setProperty(VPAD_UNIT_VAR, `${placement.scale}px`);
  }

  /**
   * 画面中央下インベントリ（ホットバー）HUDの更新
   * 所有武器アイコン・残弾・選択中ハイライトを状態変化時のみDOMへ反映する。
   * @param hotbarEl ホットバー要素
   * @param world ワールド状態
   * @param lp フォーカス対象プレイヤー
   * @param mode スマホ操作方式
   */
  private updateHudHotbar(hotbarEl: HTMLDivElement, world: WorldState, lp: PlayerEntity, mode: TouchControlMode): void {
    const veh = lp.vehicleId ? (world.vehicles.get(lp.vehicleId) ?? null) : null;
    hotbarEl.classList.toggle('is-in-vehicle', Boolean(veh));
    const vehicleOnly = mode === 'plan_e';
    const items = resolveHotbarHud(lp.weapons, lp.activeWeaponIndex, veh, vehicleOnly);
    const itemSig = items.map((it) => `${it.weaponKey}:${it.ammoText}:${it.selected ? 1 : 0}`).join('|');
    const modePrefix = vehicleOnly ? 'E' : 'N';
    const sig = `${modePrefix}:${itemSig}`;
    if (sig === this.lastHotbarSignature) return;
    this.lastHotbarSignature = sig;
    hotbarEl.innerHTML = items
      .map(
        (
          it,
        ) => `<button type="button" class="hud-hotbar-slot${it.selected ? ' is-selected' : ''}${it.isVehicleWeapon ? ' is-vehicle' : ''}" data-slot-index="${it.slotIndex}" title="${it.label}">
          <span class="hud-hotbar-icon">${it.icon}</span>
          <span class="hud-hotbar-ammo">${it.ammoText}</span>
        </button>`,
      )
      .join('');
  }

  /**
   * 自機ステータスHUDの更新
   * キル数・所持金・体力ハート・車両HPバー・アクティブバフ・ラジオ局を描画する。
   * updateHudの認知的複雑度とネストしたテンプレートリテラルを解消するために実装。
   * @param selfEl 自機ステータス表示要素
   * @param world ワールド状態
   * @param lp フォーカス対象プレイヤー
   * @param scoreHud スコア HUD マネージャ
   * @param audio オーディオエンジン
   */
  private updateHudSelf(
    selfEl: HTMLDivElement,
    world: WorldState,
    lp: PlayerEntity,
    scoreHud: ScoreHudManager,
    audio: AudioEngine,
  ): void {
    const lpCol = getPlayerColorHex(world, lp.id, 0);
    const heartCount = computeHeartCount(lp.hp, 100);
    const hearts = heartCount > 0 ? '❤️'.repeat(heartCount) : '💀';
    const veh = lp.vehicleId ? (world.vehicles.get(lp.vehicleId) ?? null) : null;
    const buffsHtml = this.buildSelfBuffsHtml(world, lp);
    const radioHtml =
      veh && isVehicleRadioAllowed(VEHICLES[veh.category])
        ? `<div style="font-size:0.72rem;color:#38bdf8">📻 ${audio.getCurrentStation().name}</div>`
        : '';
    const vehicleHpHtml = this.buildVehicleHpHtml(veh);
    const selfDisplayScore = scoreHud.getDisplayScore(lp.id);

    const nextSelfHtml = `
      <div style="color:${lpCol};font-weight:900">${lp.kills}K | $${selfDisplayScore.toLocaleString()}</div>
      <div style="text-align:left;min-width:110px">${hearts}</div>
      ${vehicleHpHtml}
      ${buffsHtml}
      ${radioHtml}
    `;
    if (nextSelfHtml !== this.lastSelfHtml) {
      this.lastSelfHtml = nextSelfHtml;
      selfEl.innerHTML = nextSelfHtml;
    }
  }

  /**
   * 自機アクティブバフHTML生成
   * プレイヤーに付与されているアーマーや各種パワーアップのアイコン行を生成する。
   * updateHudSelfの認知的複雑度を10以下に抑えるために実装。
   * @param world ワールド状態
   * @param lp フォーカス対象プレイヤー
   * @returns バフ行のHTML文字列
   */
  private buildSelfBuffsHtml(world: WorldState, lp: PlayerEntity): string {
    const guardCount = world.guards.filter((g) => g.ownerId === lp.id).length;
    const buffs = resolveActiveBuffsHud({
      alive: lp.alive,
      armor: lp.armor,
      doubleDamageTimer: lp.doubleDamageTimer,
      fastReloadTimer: lp.fastReloadTimer,
      electroTimer: lp.electroTimer,
      invulnTimer: lp.invulnTimer,
      invisTimer: lp.invisTimer,
      guardCount,
    });
    return buffs.length ? `<div class="hud-buffs-row">${buffs.map(formatBuffItemHtml).join('')}</div>` : '';
  }

  /**
   * 車両HPゲージHTML生成
   * 乗車中の車両の残り耐久度バーHTMLを生成する。
   * updateHudSelfの認知的複雑度を10以下に抑えるために実装。
   * @param veh 乗車中の車両（徒歩時は null）
   * @returns 車両HPバーHTML文字列
   */
  private buildVehicleHpHtml(veh: VehicleActor | null): string {
    const vehicleHpHud = resolveVehicleHealthHud(veh);
    if (!vehicleHpHud) return '';
    return `<div class="hud-vehicle-hp" title="Vehicle HP: ${Math.ceil(vehicleHpHud.hp)}/${vehicleHpHud.maxHp}">
      <span class="hud-vehicle-hp-icon">🚗</span>
      <div class="hud-vehicle-hp-bar">
        <div class="hud-vehicle-hp-fill" style="width:${vehicleHpHud.percent.toFixed(1)}%;background:${vehicleHpHud.color}"></div>
      </div>
    </div>`;
  }
}
