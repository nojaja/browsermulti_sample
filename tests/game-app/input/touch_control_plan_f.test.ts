// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { MatchHudUpdater } from '../../../src/game-app/app/MatchHudUpdater';
import { StorageService } from '../../../src/game-app/app/StorageService';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { getControlHelpRows } from '../../../src/game-app/input/controlHelp';
import { InputAction, InputManager } from '../../../src/game-app/input/InputManager';
import {
  normalizeTouchControlMode,
  resolveEffectiveControlPreset,
  type TouchControlMode,
} from '../../../src/game-app/input/TouchControlMode';
import { TouchOverlay } from '../../../src/game-app/input/TouchOverlay';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { disposeTrackedGameApps, trackGameApp } from '../../helpers/app/gameAppTracker';
import { createRect, dispatchPointer, parseTranslate } from '../../helpers/app/touchPointerFixture';
import { createDriveFixture, makeDrivePlayer, makeDriveVehicle } from '../../helpers/game/vehicleDriveFixture';

const FIRE_BTN_SELECTOR = '.touch-btn-fire';
const JUMP_BTN_SELECTOR = '.touch-btn-jump';
const HORN_BTN_SELECTOR = '.touch-btn-horn';
const HANDBRAKE_BTN_SELECTOR = '.touch-btn-handbrake';
const REVERSE_BTN_SELECTOR = '.touch-btn-reverse';
const ENTER_BTN_SELECTOR = '.touch-btn-enter:not(.touch-btn-enter-sub)';
const ENTER_SUB_SELECTOR = '.touch-btn-enter-sub';
const SUB_JUMP_SELECTOR = '.touch-btn-jump-sub';
const CONTEXT_CLASS = 'is-context';
const SEL_TOUCH = '#sel-touch';
const SEL_CTRL = '#sel-ctrl';

/** 設定画面・起動処理の検証に使う GameApp の内部アクセス */
interface GameAppPresetTestAccess {
  input: InputManager;
  storage: StorageService;
  start(): void;
  showSettingsScreen(onBack?: () => void): void;
}

/**
 * タッチ端末（maxTouchPoints > 0）かどうかを切り替えて GameApp を生成する。
 * @param touch タッチ端末として振る舞わせるなら true
 * @returns テスト用アクセスを持つ GameApp
 */
function createAppAs(touch: boolean): GameAppPresetTestAccess {
  vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touch ? 5 : 0 });
  document.body.innerHTML = '<div id="app"></div>';
  const container = document.getElementById('app') as HTMLDivElement;
  return gameAppParts<GameAppPresetTestAccess>(trackGameApp(new GameApp(container)));
}

/**
 * 設定画面のセレクトを変更して change を発火する。
 * @param id セレクトの要素 ID
 * @param value 選択する値
 */
function changeSelect(id: string, value: string): void {
  const sel = document.querySelector(id) as HTMLSelectElement;
  sel.value = value;
  sel.dispatchEvent(new Event('change'));
}
const REVERSING_CLASS = 'is-reversing';

/** 照準射撃スティックの外周半径（px、モック矩形 112px の半分） */
const AIM_RADIUS = 56;
/** 照準射撃スティックの中心座標 */
const AIM_CX = 656;
const AIM_CY = 336;

/**
 * 案F を適用した TouchOverlay を DOM へ取り付けて返す。
 * @param inVehicle 乗車状態で始めるなら true
 * @returns 入力・オーバーレイ・主要要素
 */
function setupPlanF(inVehicle = false) {
  const input = new InputManager();
  const overlay = new TouchOverlay(input);
  overlay.setControlMode('plan_f');
  overlay.setInVehicle(inVehicle);
  document.body.appendChild(overlay.root);
  /**
   * オーバーレイ内の要素を取得する。
   * @param sel CSS セレクタ
   * @returns 該当要素
   */
  const q = <T extends HTMLElement>(sel: string) => overlay.root.querySelector(sel) as T;
  return {
    input,
    overlay,
    fireBtn: q<HTMLButtonElement>(FIRE_BTN_SELECTOR),
    jumpBtn: q<HTMLButtonElement>(JUMP_BTN_SELECTOR),
    hornBtn: q<HTMLButtonElement>(HORN_BTN_SELECTOR),
    handbrakeBtn: q<HTMLButtonElement>(HANDBRAKE_BTN_SELECTOR),
    reverseBtn: q<HTMLButtonElement>(REVERSE_BTN_SELECTOR),
    enterBtn: q<HTMLButtonElement>(ENTER_BTN_SELECTOR),
    enterSubBtn: q<HTMLButtonElement>(ENTER_SUB_SELECTOR),
    subJumpBtn: q<HTMLButtonElement>(SUB_JUMP_SELECTOR),
    leftZone: q<HTMLDivElement>('.touch-left-zone'),
    stickBase: q<HTMLDivElement>('.touch-stick-base'),
  };
}

/**
 * 照準射撃スティックの矩形とポインタキャプチャをモックする。
 * @param fireBtn 攻撃ボタン要素
 */
function mockAimStick(fireBtn: HTMLButtonElement): void {
  vi.spyOn(fireBtn, 'getBoundingClientRect').mockReturnValue(
    createRect(AIM_CX - AIM_RADIUS, AIM_CY - AIM_RADIUS, AIM_RADIUS * 2, AIM_RADIUS * 2),
  );
  fireBtn.setPointerCapture = vi.fn();
}

/**
 * 左スティックの外周矩形（初期中心 (114, 356)、直径 112px）とゾーンのポインタキャプチャをモックする。
 * @param leftZone 左ゾーン要素
 * @param stickBase スティック外周要素
 */
function mockLeftStick(leftZone: HTMLDivElement, stickBase: HTMLDivElement): void {
  vi.spyOn(stickBase, 'getBoundingClientRect').mockReturnValue(createRect(58, 300, 112, 112));
  leftZone.setPointerCapture = vi.fn();
}

/**
 * スタイルシートから指定セレクタの宣言ブロック本文を取り出す（最初に一致したもの）。
 * @param css スタイルシート全文
 * @param selector セレクタ文字列（完全一致）
 * @returns 空白・改行を 1 つの空白へ正規化した宣言ブロックの本文（見つからない場合は null）
 */
function ruleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const m = css.match(new RegExp(`(?:^|[}\\n])\\s*${escaped}\\s*\\{([^}]*)\\}`));
  return m ? m[1].replace(/\s+/g, ' ') : null;
}

/**
 * オーバーレイのルート実寸（clientWidth / clientHeight）を設定する。
 * @param root オーバーレイのルート要素
 * @param width 幅（px）
 * @param height 高さ（px）
 */
function setRootSize(root: HTMLElement, width: number, height: number): void {
  Object.defineProperty(root, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(root, 'clientHeight', { configurable: true, value: height });
}

/**
 * 要素へ適用されたインライン配置を [left, top, width, height]（px 数値）で返す。
 * @param el 対象要素
 * @returns 配置矩形
 */
function styleRect(el: HTMLElement): number[] {
  return [el.style.left, el.style.top, el.style.width, el.style.height].map((v) => Number.parseFloat(v));
}

// 生成した GameApp を破棄し、window へ登録したリスナーを後続のテスト（別ファイル含む）へ残さない
afterEach(() => disposeTrackedGameApps());

describe('スマホ操作方式 案F (plan_f): ゲームパッド配色＋アナログスロットル型 (TDD)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    localStorage.clear();
  });

  describe('1. 操作方式 ID・保存・操作ガイド', () => {
    it('plan_f を正規化・保存・読込でき、操作ガイドは照準スティック外側連射の説明を返す', () => {
      expect(normalizeTouchControlMode('plan_f')).toBe('plan_f');

      const storage = new StorageService();
      storage.saveSettings({ ...storage.loadSettings(), touchControlMode: 'plan_f' });
      expect(storage.loadSettings().touchControlMode).toBe('plan_f');

      const rows = getControlHelpRows('casual', true, 'plan_f');
      expect(rows.some(([, desc]) => desc.includes('外側') && desc.includes('連射'))).toBe(true);
      expect(
        rows.some(([, desc]) => desc.includes('後進') && desc.includes('ブレーキ') && desc.includes('ホーン')),
      ).toBe(true);
      expect(rows[0][0]).toBe('移動 / 運転');
    });
  });

  describe('2. 徒歩時のレイアウト', () => {
    it('is-plan-f が付き、後進・サブ跳躍・クラクション・ハンドブレーキは非表示、乗降2箇所・照準スティック・跳躍が表示される', () => {
      const ui = setupPlanF();
      expect(ui.overlay.root.classList.contains('is-plan-f')).toBe(true);
      expect(ui.overlay.allowsCanvasDirectAim()).toBe(false);
      expect(ui.reverseBtn.hidden).toBe(true);
      expect(ui.subJumpBtn.hidden).toBe(true);
      expect(ui.hornBtn.hidden).toBe(true);
      expect(ui.handbrakeBtn.hidden).toBe(true);
      expect(ui.enterBtn.hidden).toBe(false);
      expect(ui.enterSubBtn.hidden).toBe(false);
      expect(ui.enterSubBtn.textContent).toContain('乗車');
      expect(ui.fireBtn.hidden).toBe(false);
      expect(ui.fireBtn.classList.contains('is-aim-stick')).toBe(true);
      expect(ui.fireBtn.textContent).toContain('攻撃');
      expect(ui.jumpBtn.textContent).toContain('跳躍');

      // 跳躍は押下中のみ JUMP_HANDBRAKE
      dispatchPointer(ui.jumpBtn, 'pointerdown', 5, 0, 0);
      expect(ui.input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      dispatchPointer(ui.jumpBtn, 'pointerup', 5, 0, 0);
      expect(ui.input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    });

    it('他方式へ切り替えると is-plan-f とクラクション・ハンドブレーキボタンが外れる', () => {
      const ui = setupPlanF(true);
      expect(ui.hornBtn.hidden).toBe(false);
      expect(ui.handbrakeBtn.hidden).toBe(false);
      ui.overlay.setControlMode('plan_b');
      expect(ui.overlay.root.classList.contains('is-plan-f')).toBe(false);
      expect(ui.hornBtn.hidden).toBe(true);
      expect(ui.handbrakeBtn.hidden).toBe(true);
    });
  });

  describe('3. 左スティック（浮遊原点）', () => {
    it('タッチ開始位置へ外周が移動してそこを原点とし、離上でニュートラル・初期位置へ戻る', () => {
      const ui = setupPlanF();
      mockLeftStick(ui.leftZone, ui.stickBase);

      // 初期中心 (114, 356) から離れた (250, 250) でタッチ開始 → 外周がタッチ位置へ移動、入力はニュートラル
      dispatchPointer(ui.leftZone, 'pointerdown', 10, 250, 250);
      expect(parseTranslate(ui.stickBase.style.transform)).toEqual([136, -106]);
      expect(ui.input.sampleState().moveX).toBe(0);

      // 原点から右へ外周半径 (56px) ドラッグ → 右へ全開入力
      dispatchPointer(ui.leftZone, 'pointermove', 10, 306, 250);
      const moving = ui.input.sampleState();
      expect(moving.moveX).toBeGreaterThan(0.95);
      expect(Math.abs(moving.moveY)).toBeLessThan(0.01);

      // 半径の倍ドラッグしても入力は 1 にクランプ、原点は移動しない
      dispatchPointer(ui.leftZone, 'pointermove', 10, 362, 250);
      expect(ui.input.sampleState().moveX).toBeLessThanOrEqual(1);
      expect(parseTranslate(ui.stickBase.style.transform)).toEqual([136, -106]);

      dispatchPointer(ui.leftZone, 'pointerup', 10, 362, 250);
      expect(ui.input.sampleState().moveX).toBe(0);
      expect(parseTranslate(ui.stickBase.style.transform)).toEqual([0, 0]);
    });

    it('案F 以外では外周は移動しない（従来の固定原点）', () => {
      const ui = setupPlanF();
      ui.overlay.setControlMode('plan_b');
      mockLeftStick(ui.leftZone, ui.stickBase);
      dispatchPointer(ui.leftZone, 'pointerdown', 11, 250, 250);
      expect(ui.stickBase.style.transform).toBe('');
      dispatchPointer(ui.leftZone, 'pointerup', 11, 250, 250);
    });
  });

  describe('4. 照準射撃スティック（徒歩）', () => {
    it('デッドゾーン(0.14)未満は射撃せず、0.62未満は照準のみ、0.62以上で連射し、デッドゾーンへ戻すと照準角を保持する', () => {
      const ui = setupPlanF();
      mockAimStick(ui.fireBtn);
      // 左へ移動しながら操作（移動方向で照準が上書きされないことを確認する）
      ui.input.setTouchStick(-1, 0);

      // タッチのみ: 射撃なし・照準なし・エイム十字は表示
      dispatchPointer(ui.fireBtn, 'pointerdown', 20, AIM_CX, AIM_CY);
      const touched = ui.input.sampleState();
      expect(touched.actions & InputAction.FIRE).toBe(0);
      expect(touched.actions & InputAction.MOUSE_AIM).toBe(0);
      expect(ui.input.getTouchAimPreview().active).toBe(true);

      // mag ≒ 0.09（デッドゾーン内）: まだ照準しない
      dispatchPointer(ui.fireBtn, 'pointermove', 20, AIM_CX, AIM_CY + 5);
      expect(ui.input.sampleState().actions & InputAction.MOUSE_AIM).toBe(0);

      // mag ≒ 0.36: 右 (0 rad) へ照準のみ
      dispatchPointer(ui.fireBtn, 'pointermove', 20, AIM_CX + 20, AIM_CY);
      const aiming = ui.input.sampleState();
      expect(aiming.actions & InputAction.FIRE).toBe(0);
      expect(aiming.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(aiming.aimAngle).toBeCloseTo(0, 2);
      expect(ui.input.getTouchAimPreview().angleRad).toBeCloseTo(0, 2);

      // mag = 0.625（閾値 0.62 以上）: 連射
      dispatchPointer(ui.fireBtn, 'pointermove', 20, AIM_CX + 35, AIM_CY);
      expect(ui.input.sampleState().actions & InputAction.FIRE).toBeTruthy();
      expect(ui.input.sampleState().actions & InputAction.FIRE).toBeTruthy();

      // mag ≒ 0.61（閾値未満）: 射撃停止、照準は継続
      dispatchPointer(ui.fireBtn, 'pointermove', 20, AIM_CX + 34, AIM_CY);
      expect(ui.input.sampleState().actions & InputAction.FIRE).toBe(0);

      // デッドゾーンへ戻す: 射撃停止・直前の照準角 (0 rad) を保持
      dispatchPointer(ui.fireBtn, 'pointermove', 20, AIM_CX + 3, AIM_CY);
      const held = ui.input.sampleState();
      expect(held.actions & InputAction.FIRE).toBe(0);
      expect(held.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(held.aimAngle).toBeCloseTo(0, 2);
      expect(ui.input.getTouchAimPreview().angleRad).toBeCloseTo(0, 2);

      // 離上: 全解除
      dispatchPointer(ui.fireBtn, 'pointerup', 20, AIM_CX + 3, AIM_CY);
      const released = ui.input.sampleState();
      expect(released.actions & InputAction.FIRE).toBe(0);
      expect(released.actions & InputAction.MOUSE_AIM).toBe(0);
      expect(ui.input.getTouchAimPreview().active).toBe(false);
    });

    it('ノブ表示は外周半径でクランプされる', () => {
      const ui = setupPlanF();
      mockAimStick(ui.fireBtn);
      const knob = ui.fireBtn.querySelector('.touch-fire-knob') as HTMLDivElement;
      dispatchPointer(ui.fireBtn, 'pointerdown', 21, AIM_CX, AIM_CY);
      dispatchPointer(ui.fireBtn, 'pointermove', 21, AIM_CX + 200, AIM_CY);
      const t = parseTranslate(knob.style.transform);
      expect(t?.[0]).toBeCloseTo(AIM_RADIUS, 5);
      dispatchPointer(ui.fireBtn, 'pointerup', 21, AIM_CX + 200, AIM_CY);
    });
  });

  describe('5. 乗車時', () => {
    it('クラクション(SPECIAL)・攻撃(FIRE)・ハンドブレーキ(JUMP_HANDBRAKE)が押下中のみ有効で、独立した後進トグルボタンは非表示', () => {
      const ui = setupPlanF(true);
      expect(ui.overlay.root.classList.contains('is-in-vehicle')).toBe(true);
      expect(ui.reverseBtn.hidden).toBe(true);
      expect(ui.subJumpBtn.hidden).toBe(true);
      expect(ui.hornBtn.hidden).toBe(false);
      expect(ui.hornBtn.textContent).toContain('ホーン');
      expect(ui.handbrakeBtn.hidden).toBe(false);
      expect(ui.handbrakeBtn.textContent).toBe('🛑 ブレーキ');
      expect(ui.handbrakeBtn.dataset.action).toBe('handbrake');
      expect(ui.jumpBtn.querySelector('.touch-btn-label')?.textContent).toBe('↩️ 後進');
      expect(ui.enterBtn.textContent).toContain('降車');
      expect(ui.enterSubBtn.textContent).toContain('降車');
      expect(ui.fireBtn.classList.contains('is-aim-stick')).toBe(false);

      const cases: [HTMLButtonElement, InputAction][] = [
        [ui.hornBtn, InputAction.SPECIAL],
        [ui.fireBtn, InputAction.FIRE],
        [ui.handbrakeBtn, InputAction.JUMP_HANDBRAKE],
      ];
      for (const [btn, action] of cases) {
        dispatchPointer(btn, 'pointerdown', 30, 0, 0);
        expect(ui.input.sampleState().actions & action).toBeTruthy();
        // ハンドブレーキ等は後進ビットを付与しない
        expect(ui.input.sampleState().actions & InputAction.TOUCH_REVERSE).toBe(0);
        dispatchPointer(btn, 'pointerup', 30, 0, 0);
        expect(ui.input.sampleState().actions & action).toBe(0);
      }
    });

    it('後進ボタン（設計書の REV）は押下中のみ後進 (TOUCH_REVERSE) となり、ハンドブレーキは付与しない', () => {
      const ui = setupPlanF(true);
      ui.jumpBtn.setPointerCapture = vi.fn();
      ui.input.setTouchStick(1, 0);
      expect(ui.input.sampleState().actions & InputAction.TOUCH_REVERSE).toBe(0);

      dispatchPointer(ui.jumpBtn, 'pointerdown', 32, 0, 0);
      const reversing = ui.input.sampleState();
      expect(reversing.actions & InputAction.TOUCH_REVERSE).toBeTruthy();
      expect(reversing.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
      expect(ui.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(true);
      // 押下中は離上までポインタをキャプチャする（領域外へスライドしても後進を継続）
      expect(ui.jumpBtn.setPointerCapture).toHaveBeenCalledWith(32);

      dispatchPointer(ui.jumpBtn, 'pointerup', 32, 0, 0);
      const released = ui.input.sampleState();
      expect(released.actions & InputAction.TOUCH_REVERSE).toBe(0);
      expect(released.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
      expect(ui.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
    });

    it('徒歩時の跳躍ボタンは従来どおり JUMP_HANDBRAKE で後進にはならない', () => {
      const ui = setupPlanF(false);
      ui.input.setTouchStick(1, 0);
      dispatchPointer(ui.jumpBtn, 'pointerdown', 33, 0, 0);
      const s = ui.input.sampleState();
      expect(s.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      expect(s.actions & InputAction.TOUCH_REVERSE).toBe(0);
      dispatchPointer(ui.jumpBtn, 'pointerup', 33, 0, 0);
    });

    it('左スティックは直接操舵 (TOUCH_DIRECT_STEER) で、紫ボタン非押下時は後進ビットを付与しない', () => {
      const ui = setupPlanF(true);
      mockLeftStick(ui.leftZone, ui.stickBase);
      dispatchPointer(ui.leftZone, 'pointerdown', 31, 200, 300);
      dispatchPointer(ui.leftZone, 'pointermove', 31, 200, 356);
      const state = ui.input.sampleState();
      expect(state.moveY).toBeGreaterThan(0.95);
      expect(state.actions & InputAction.TOUCH_DIRECT_STEER).toBeTruthy();
      expect(state.actions & InputAction.TOUCH_REVERSE).toBe(0);
    });
  });

  describe('6. 徒歩⇔乗車の切替時の入力キャンセル', () => {
    it('左移動/操舵スティックは徒歩⇔乗車で同一部品のため操作を継続し、押下中ボタンは即時解除される', () => {
      const ui = setupPlanF();
      mockLeftStick(ui.leftZone, ui.stickBase);
      dispatchPointer(ui.leftZone, 'pointerdown', 40, 250, 250);
      dispatchPointer(ui.leftZone, 'pointermove', 40, 306, 250);
      dispatchPointer(ui.jumpBtn, 'pointerdown', 41, 0, 0);
      expect(ui.input.sampleState().moveX).toBeGreaterThan(0.9);
      expect(ui.input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      const floatedOrigin = ui.stickBase.style.transform;

      // 乗車: 跳躍（徒歩専用部品）は解除されるが、左スティックは入力・浮遊原点とも維持される
      ui.overlay.setInVehicle(true);
      const afterEnter = ui.input.sampleState();
      expect(afterEnter.moveX).toBeGreaterThan(0.9);
      expect(afterEnter.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
      expect(ui.stickBase.style.transform).toBe(floatedOrigin);

      // 同じ指のまま操舵（同じ原点からの入力として継続）
      dispatchPointer(ui.leftZone, 'pointermove', 40, 250, 306);
      const steering = ui.input.sampleState();
      expect(steering.moveY).toBeGreaterThan(0.9);
      expect(Math.abs(steering.moveX)).toBeLessThan(0.05);

      // 降車しても継続し、離上でニュートラル
      ui.overlay.setInVehicle(false);
      expect(ui.input.sampleState().moveY).toBeGreaterThan(0.9);
      dispatchPointer(ui.leftZone, 'pointerup', 40, 250, 306);
      expect(ui.input.sampleState().moveY).toBe(0);

      // 乗車中のクラクション押下も降車時に解除される
      ui.overlay.setInVehicle(true);
      dispatchPointer(ui.hornBtn, 'pointerdown', 42, 0, 0);
      expect(ui.input.sampleState().actions & InputAction.SPECIAL).toBeTruthy();
      ui.overlay.setInVehicle(false);
      expect(ui.input.sampleState().actions & InputAction.SPECIAL).toBe(0);

      // 乗車中のハンドブレーキ押下も降車時に解除される
      ui.overlay.setInVehicle(true);
      dispatchPointer(ui.handbrakeBtn, 'pointerdown', 44, 0, 0);
      expect(ui.input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      ui.overlay.setInVehicle(false);
      expect(ui.input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    });

    it('後進ボタンで後進中に降車すると後進が解除される', () => {
      const ui = setupPlanF(true);
      ui.jumpBtn.setPointerCapture = vi.fn();
      dispatchPointer(ui.jumpBtn, 'pointerdown', 43, 0, 0);
      ui.overlay.setInVehicle(false);
      ui.input.setTouchStick(1, 0);
      expect(ui.input.sampleState().actions & InputAction.TOUCH_REVERSE).toBe(0);
      expect(ui.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
      // 旧ポインタの離上は無害
      dispatchPointer(ui.jumpBtn, 'pointerup', 43, 0, 0);
      expect(ui.input.sampleState().actions & InputAction.TOUCH_REVERSE).toBe(0);
    });
  });

  describe('7. 乗車可能車両への接近強調 (contextMode)', () => {
    it('徒歩かつ接近中のみ左右の乗降ボタンに is-context が付く', () => {
      const ui = setupPlanF();
      expect(ui.enterBtn.classList.contains(CONTEXT_CLASS)).toBe(false);
      ui.overlay.setNearEnterableVehicle(true);
      expect(ui.enterBtn.classList.contains(CONTEXT_CLASS)).toBe(true);
      expect(ui.enterSubBtn.classList.contains(CONTEXT_CLASS)).toBe(true);

      ui.overlay.setInVehicle(true);
      expect(ui.enterBtn.classList.contains(CONTEXT_CLASS)).toBe(false);
      expect(ui.enterSubBtn.classList.contains(CONTEXT_CLASS)).toBe(false);

      ui.overlay.setInVehicle(false);
      ui.overlay.setNearEnterableVehicle(false);
      expect(ui.enterBtn.classList.contains(CONTEXT_CLASS)).toBe(false);
    });

    it('VehicleDriveController.hasEnterableVehicleNear は乗車判定と同じ範囲（車体外周 2.2m 未満・非爆発・非列車）で真になる', () => {
      const f = createDriveFixture();
      const car = makeDriveVehicle({ id: 'car', category: 'taxi', x: 0, y: 0, angle: 0 });
      f.world.vehicles.set(car.id, car);
      const halfLen = VEHICLES.taxi.lengthMeters / 2;
      const nearP = makeDrivePlayer({ x: halfLen + 2.0, y: 0 });
      const farP = makeDrivePlayer({ x: halfLen + 2.3, y: 0 });

      expect(f.ctrl.hasEnterableVehicleNear(nearP)).toBe(true);
      expect(f.ctrl.hasEnterableVehicleNear(farP)).toBe(false);

      car.exploded = true;
      expect(f.ctrl.hasEnterableVehicleNear(nearP)).toBe(false);
    });
  });

  describe('8. 配置（設計書のアンカー起点解決を実行時に適用）', () => {
    it('ルート実寸から設計書の手順で解決した位置を各部品へ適用し、論理 1px を --vpad-u として渡す', () => {
      const ui = setupPlanF(true);
      setRootSize(ui.overlay.root, 760, 440);
      ui.overlay.relayout();
      expect(ui.overlay.root.style.getPropertyValue('--vpad-u')).toBe('1px');

      // 設計書 §3 の絶対座標（中心）から外接矩形 [left, top, width, height] へ
      const expected: [HTMLElement, number[]][] = [
        [ui.leftZone, [0, 60, 334, 380]],
        [ui.enterSubBtn, [14, 189, 80, 30]],
        [ui.enterBtn, [656, 189, 80, 30]],
        [ui.fireBtn, [604, 244, 112, 112]],
        [ui.jumpBtn, [676, 352, 64, 64]],
        [ui.handbrakeBtn, [592, 352, 64, 64]],
        [ui.hornBtn, [592, 172, 64, 64]],
        // スティック外周は左ゾーン内の相対位置（中心 (78, 300) - ゾーン左上 (0, 60)）
        [ui.stickBase, [22, 184, 112, 112]],
      ];
      for (const [el, rect] of expected) {
        expect(styleRect(el), el.className).toEqual(rect);
        expect(el.style.position, el.className).toBe('absolute');
      }
      expect(ui.overlay.getInventoryPlacement()).toEqual({ left: 586, top: 118, width: 148, height: 52, scale: 1 });
    });

    it('画面サイズに応じて短辺基準で拡大し、右下アンカーは画面右下端を起点とする', () => {
      const ui = setupPlanF(false);
      setRootSize(ui.overlay.root, 1520, 880);
      ui.overlay.relayout();
      expect(ui.overlay.root.style.getPropertyValue('--vpad-u')).toBe('2px');
      // 跳躍: 中心 (1520 - 52*2, 880 - 56*2) = (1416, 768)、直径 128
      expect(styleRect(ui.jumpBtn)).toEqual([1352, 704, 128, 128]);
      expect(styleRect(ui.leftZone)).toEqual([0, 120, 668, 760]);
    });

    it('他方式へ切り替える・オーバーレイが非表示（実寸 0）のときは配置を解除する', () => {
      const ui = setupPlanF(false);
      setRootSize(ui.overlay.root, 760, 440);
      ui.overlay.relayout();
      ui.overlay.setControlMode('plan_b');
      for (const el of [ui.leftZone, ui.jumpBtn, ui.enterSubBtn, ui.stickBase]) {
        expect(el.style.left, el.className).toBe('');
        expect(el.style.position, el.className).toBe('');
      }
      expect(ui.overlay.root.style.getPropertyValue('--vpad-u')).toBe('');
      expect(ui.overlay.getInventoryPlacement()).toBeNull();

      ui.overlay.setControlMode('plan_f');
      setRootSize(ui.overlay.root, 0, 0);
      ui.overlay.relayout();
      expect(ui.jumpBtn.style.left).toBe('');
      expect(ui.overlay.getInventoryPlacement()).toBeNull();
    });

    it('ホットバーは解決済みのインベントリ矩形へ置き、スロット寸法は --vpad-u で設計書（バー 148x52・スロット 44・余白 4）に合わせる', () => {
      document.body.innerHTML = '<div id="hud"><div id="hud-hotbar"></div></div>';
      const hud = document.getElementById('hud') as HTMLDivElement;
      const hotbar = document.getElementById('hud-hotbar') as HTMLDivElement;
      const updater = new MatchHudUpdater();
      updater.applyHotbarPlacement(hud, { left: 586, top: 118, width: 148, height: 52, scale: 1 });
      expect([hotbar.style.left, hotbar.style.top, hotbar.style.width, hotbar.style.height]).toEqual([
        '586px',
        '118px',
        '148px',
        '52px',
      ]);
      expect(hotbar.style.getPropertyValue('--vpad-u')).toBe('1px');
      expect(hotbar.style.position).toBe('fixed');
      updater.applyHotbarPlacement(hud, null);
      expect(hotbar.style.left).toBe('');
      expect(hotbar.style.getPropertyValue('--vpad-u')).toBe('');

      const css = fs.readFileSync(path.join(process.cwd(), 'src/game-app/ui/styles.css'), 'utf-8');
      const mediaIdx = css.lastIndexOf('@media (pointer: coarse), (max-width: 900px)');
      expect(css.indexOf('.hud-hotbar.is-plan-f')).toBeGreaterThan(mediaIdx);
      const bar = ruleBody(css, '.hud-hotbar.is-plan-f');
      expect(bar).toContain('padding: calc(4 * var(--vpad-u, 1px))');
      expect(bar).toContain('gap: calc(4 * var(--vpad-u, 1px))');
      const slot = ruleBody(css, '.hud-hotbar.is-plan-f .hud-hotbar-slot');
      expect(slot).toContain('width: calc(44 * var(--vpad-u, 1px))');
      expect(slot).toContain('height: calc(44 * var(--vpad-u, 1px))');
      expect(css).toMatch(/\.touch-btn-enter\.is-context\s*\{/);
    });
  });

  describe('9. 案E・案F の基礎動作は操作方式(PC)のカジュアルと同じ', () => {
    it.each<[TouchControlMode, boolean, 'type1' | 'casual']>([
      ['plan_e', true, 'casual'],
      ['plan_f', true, 'casual'],
      ['plan_a', true, 'type1'],
      ['plan_b', true, 'type1'],
      ['plan_d', true, 'type1'],
      ['plan_f', false, 'type1'],
    ])('保存プリセット type1・方式 %s・タッチ端末 %s のとき実効プリセットは %s', (mode, touch, expected) => {
      expect(resolveEffectiveControlPreset('type1', mode, touch)).toBe(expected);
      expect(resolveEffectiveControlPreset('casual', mode, touch)).toBe('casual');
    });

    it('タッチ端末で保存済みが type1・案F なら起動時の入力プリセットはカジュアルになり、保存値は書き換えない', () => {
      const storage = new StorageService();
      storage.saveSettings({ ...storage.loadSettings(), controlPreset: 'type1', touchControlMode: 'plan_f' });
      const app = createAppAs(true);
      app.start();
      expect(app.input.getPreset()).toBe('casual');
      expect(app.storage.loadSettings().controlPreset).toBe('type1');
    });

    it('設定画面で案E/案F を選ぶとカジュアル、他方式へ戻すと選択中の PC 操作方式 (type1) へ戻る', () => {
      const app = createAppAs(true);
      app.showSettingsScreen();
      changeSelect(SEL_CTRL, 'type1');
      changeSelect(SEL_TOUCH, 'plan_b');
      expect(app.input.getPreset()).toBe('type1');

      changeSelect(SEL_TOUCH, 'plan_e');
      expect(app.input.getPreset()).toBe('casual');
      changeSelect(SEL_TOUCH, 'plan_f');
      expect(app.input.getPreset()).toBe('casual');
      expect(app.storage.loadSettings().controlPreset).toBe('type1');

      changeSelect(SEL_TOUCH, 'plan_a');
      expect(app.input.getPreset()).toBe('type1');
    });

    it('タッチ端末でない PC では案F を選んでも PC 操作方式 (type1) のまま', () => {
      const app = createAppAs(false);
      app.showSettingsScreen();
      changeSelect(SEL_CTRL, 'type1');
      changeSelect(SEL_TOUCH, 'plan_f');
      expect(app.input.getPreset()).toBe('type1');
    });
  });
});
