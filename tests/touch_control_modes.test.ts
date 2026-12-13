// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../src/game-app/app/GameApp';
import { StorageService } from '../src/game-app/app/StorageService';
import { CombatSystem } from '../src/game-app/game/systems/CombatSystem';
import { WorldState } from '../src/game-app/game/WorldState';
import { getControlHelpRows } from '../src/game-app/input/controlHelp';
import { InputAction, InputManager, normalizeControlPreset } from '../src/game-app/input/InputManager';
import { normalizeTouchControlMode, type TouchControlMode, TouchOverlay } from '../src/game-app/input/TouchOverlay';
import { FloatingScorePool } from '../src/game-app/ui/FloatingScorePool';
import { resolveHotbarHud } from '../src/game-app/ui/ScoreHudController';
import { WorldHudRenderer } from '../src/game-app/ui/WorldHudRenderer';

const SUB_JUMP_SELECTOR = '.touch-btn-jump-sub';
const FIRE_BTN_SELECTOR = '.touch-btn-fire';
const REVERSE_BTN_SELECTOR = '.touch-btn-reverse';
const ENTER_SUB_SELECTOR = '.touch-btn-enter-sub';
const JUMP_BTN_SELECTOR = '.touch-btn-jump';

interface GameAppSettingsTestAccess {
  input: InputManager;
  touchOverlay: TouchOverlay;
  storage: StorageService;
  showSettingsScreen(onBack?: () => void): void;
  bindMouseInput(canvas: HTMLCanvasElement): void;
}

/**
 * テスト用のモック DOMRect を生成する。
 * @param left 左端 X
 * @param top 上端 Y
 * @param width 幅
 * @param height 高さ
 * @returns モック DOMRect
 */
function createRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    /**
     * DOMRect の JSON シリアライズモック。
     * @returns 空オブジェクト
     */
    toJSON: () => ({}),
  } as DOMRect;
}

/**
 * ポインタイベントを生成して対象要素へディスパッチする。
 * @param el 対象要素
 * @param type イベント種別
 * @param pointerId ポインタ ID
 * @param clientX X座標
 * @param clientY Y座標
 * @param pointerType ポインタ種別（touch / mouse）
 * @returns ディスパッチされたイベント
 */
function dispatchPointer(
  el: EventTarget,
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = 'touch',
): PointerEvent {
  const ev = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(ev, {
    pointerId: { value: pointerId },
    clientX: { value: clientX },
    clientY: { value: clientY },
    pointerType: { value: pointerType },
    button: { value: 0 },
  });
  el.dispatchEvent(ev);
  return ev;
}

describe('スマホ仮想コントローラ操作方式（案A / 案B / 案D）の選択と動作 (TDD)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    localStorage.clear();
  });

  describe('1. 共通: 左スティック判定領域の適正化・スマホ中央下ステータス', () => {
    it('styles.css の .touch-left-zone は % ではなく固定サイズ (160px × 160px) で定義され、スマホ時 #hud-self は1.5倍 (scale(0.75)) かつ文字優先拡大される', () => {
      const css = fs.readFileSync(path.join(process.cwd(), 'src/game-app/ui/styles.css'), 'utf-8');
      const match = css.match(/\.touch-left-zone\s*\{([^}]*)\}/);
      expect(match).not.toBeNull();
      const block = match![1];
      expect(block).not.toMatch(/width:\s*45%/);
      expect(block).not.toMatch(/height:\s*55%/);
      expect(block).toMatch(/width:\s*160px/);
      expect(block).toMatch(/height:\s*160px/);

      const hudSelfBlock = css.match(/#hud-self\s*\{([^}]*)\}/);
      expect(hudSelfBlock).not.toBeNull();
      expect(hudSelfBlock![1]).toMatch(/scale\(0\.75\)/);
      expect(hudSelfBlock![1]).toMatch(/font-size:\s*1\.05rem/);

      // .touch-btn { display: flex; } によって [hidden] が上書きされないよう .touch-btn[hidden] { display: none; } があること
      const touchBtnHiddenBlock = css.match(/\.touch-btn\[hidden\]\s*\{([^}]*)\}/);
      expect(touchBtnHiddenBlock).not.toBeNull();
      expect(touchBtnHiddenBlock![1]).toMatch(/display:\s*none/);
    });

    it('スマホ（タッチデバイス）では未設定時の操作プリセットが casual ベースになる', () => {
      expect(normalizeControlPreset(undefined, false)).toBe('type1');
      expect(normalizeControlPreset(undefined, true)).toBe('casual');

      vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: 5 });
      const container = document.getElementById('app')!;
      const app = new GameApp(container) as unknown as GameAppSettingsTestAccess;
      app.showSettingsScreen();
      const selCtrl = document.querySelector('#sel-ctrl') as HTMLSelectElement;
      expect(selCtrl).not.toBeNull();
      expect(selCtrl.value).toBe('casual');
      vi.unstubAllGlobals();
    });
  });

  describe('2. StorageService と normalizeTouchControlMode', () => {
    it('未設定・不正値は plan_a に正規化され、plan_a / plan_b / plan_d を保存・読込できる', () => {
      expect(normalizeTouchControlMode(undefined)).toBe('plan_a');
      expect(normalizeTouchControlMode('unknown')).toBe('plan_a');
      expect(normalizeTouchControlMode('plan_b')).toBe('plan_b');
      expect(normalizeTouchControlMode('plan_d')).toBe('plan_d');

      const storage = new StorageService();
      expect(storage.loadSettings().touchControlMode).toBe('plan_a');

      storage.saveSettings({ ...storage.loadSettings(), touchControlMode: 'plan_b' });
      expect(storage.loadSettings().touchControlMode).toBe('plan_b');

      storage.saveSettings({ ...storage.loadSettings(), touchControlMode: 'plan_d' });
      expect(storage.loadSettings().touchControlMode).toBe('plan_d');
    });
  });

  describe('3. InputManager のタッチ独立照準 (setTouchAim / clearTouchAim)', () => {
    it('type1 / casual どちらのプリセットでも setTouchAim で移動と独立した照準角 (MOUSE_AIM) を送れる', () => {
      const input = new InputManager();
      input.setPreset('type1');

      // 左へ逃げながら (+X 方向の移動入力 -1, 0) 右 (0 rad) へ攻撃
      input.setTouchStick(-1, 0);
      input.setTouchAction(InputAction.FIRE, true);
      input.setTouchAim(0);

      const state = input.sampleState();
      expect(state.moveX).toBeLessThan(-0.9);
      expect(state.actions & InputAction.FIRE).toBeTruthy();
      expect(state.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(state.aimAngle).toBeCloseTo(0, 2);

      // clearTouchAim で通常の移動向き照準 (PI rad) に戻る
      input.clearTouchAim();
      const cleared = input.sampleState();
      expect(cleared.actions & InputAction.MOUSE_AIM).toBe(0);
      expect(Math.abs(Math.abs(cleared.aimAngle) - Math.PI)).toBeLessThan(0.01);
    });
  });

  describe('4. TouchOverlay の案A / 案B / 案D 切り替えと挙動', () => {
    it('案A (plan_a): 歩行時は攻撃・後進ボタン非表示、乗降ボタンが2箇所（跳躍左・左スティック右下）に配置され、乗車時は全ボタン表示', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_a');
      document.body.appendChild(overlay.root);

      const fireBtn = overlay.root.querySelector(FIRE_BTN_SELECTOR) as HTMLButtonElement;
      const reverseBtn = overlay.root.querySelector(REVERSE_BTN_SELECTOR) as HTMLButtonElement;
      const subJump = overlay.root.querySelector(SUB_JUMP_SELECTOR) as HTMLButtonElement;
      const enterSubBtn = overlay.root.querySelector(ENTER_SUB_SELECTOR) as HTMLButtonElement;
      expect(overlay.root.classList.contains('is-plan-a')).toBe(true);
      expect(fireBtn.hidden).toBe(true);
      expect(reverseBtn.hidden).toBe(true);
      expect(subJump.hidden).toBe(true);
      expect(enterSubBtn).not.toBeNull();
      expect(enterSubBtn.hidden).toBe(false);

      // 左スティック右下の乗車ボタン押下で ENTER_EXIT が発火する
      dispatchPointer(enterSubBtn, 'pointerdown', 10, 180, 280);
      expect(input.sampleState().actions & InputAction.ENTER_EXIT).toBeTruthy();

      // 乗車時は攻撃(特殊/撃)・後進も表示され、降車ボタンも2箇所表示される
      overlay.setInVehicle(true);
      expect(fireBtn.hidden).toBe(false);
      expect(reverseBtn.hidden).toBe(false);
      expect(enterSubBtn.hidden).toBe(false);
      expect(enterSubBtn.textContent).toContain('降車');

      overlay.root.remove();
    });

    it('案B (plan_b): 右攻撃ボタンをドラッグした方向へ 360度照準 (MOUSE_AIM) しつつ射撃し、離すと解除される', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_b');
      document.body.appendChild(overlay.root);

      const fireBtn = overlay.root.querySelector(FIRE_BTN_SELECTOR) as HTMLButtonElement;
      const subJump = overlay.root.querySelector(SUB_JUMP_SELECTOR) as HTMLButtonElement;
      expect(subJump.hidden).toBe(true);

      vi.spyOn(fireBtn, 'getBoundingClientRect').mockReturnValue(createRect(300, 200, 76, 76));
      fireBtn.setPointerCapture = vi.fn();

      // 中心 (338, 238) を押して左方向 (300, 238) へドラッグ -> PI rad
      dispatchPointer(fireBtn, 'pointerdown', 11, 338, 238);
      dispatchPointer(fireBtn, 'pointermove', 11, 300, 238);

      const aiming = input.sampleState();
      expect(aiming.actions & InputAction.FIRE).toBeTruthy();
      expect(aiming.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(Math.abs(Math.abs(aiming.aimAngle) - Math.PI)).toBeLessThan(0.05);

      // 90度回転モードでも正しく変換される (rawDx=0, rawDy=38 -> dx=38, dy=0 -> 0 rad)
      overlay.setRotated(true);
      dispatchPointer(fireBtn, 'pointermove', 11, 338, 276);
      const rotatedAim = input.sampleState();
      expect(rotatedAim.aimAngle).toBeCloseTo(0, 2);

      // 解放で FIRE と MOUSE_AIM の両方が解除される
      dispatchPointer(fireBtn, 'pointerup', 11, 338, 276);
      const released = input.sampleState();
      expect(released.actions & InputAction.FIRE).toBe(0);
      expect(released.actions & InputAction.MOUSE_AIM).toBe(0);

      overlay.root.remove();
    });

    it('案D (plan_d): 右攻撃スティックに加え、徒歩時は左サブ跳躍ボタン表示・乗車時は非表示、左ダブルタップでも跳躍する', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_d');
      document.body.appendChild(overlay.root);

      const subJump = overlay.root.querySelector(SUB_JUMP_SELECTOR) as HTMLButtonElement;
      expect(subJump.hidden).toBe(false);

      // サブ跳躍ボタン押下で JUMP_HANDBRAKE が有効、離すと解除
      dispatchPointer(subJump, 'pointerdown', 20, 50, 150);
      expect(input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      dispatchPointer(subJump, 'pointerup', 20, 50, 150);
      expect(input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBe(0);

      // 車両乗車時は非表示になる
      overlay.setInVehicle(true);
      expect(subJump.hidden).toBe(true);
      overlay.setInVehicle(false);
      expect(subJump.hidden).toBe(false);

      // 左ゾーンのダブルタップ（300ms以内）で JUMP_HANDBRAKE ワンショットが発火する
      const leftZone = overlay.root.querySelector('.touch-left-zone') as HTMLDivElement;
      const stickBase = overlay.root.querySelector('.touch-stick-base') as HTMLDivElement;
      vi.spyOn(stickBase, 'getBoundingClientRect').mockReturnValue(createRect(24, 200, 112, 112));
      leftZone.setPointerCapture = vi.fn();

      const nowSpy = vi.spyOn(performance, 'now');
      nowSpy.mockReturnValue(1000);
      dispatchPointer(leftZone, 'pointerdown', 21, 80, 256);
      dispatchPointer(leftZone, 'pointerup', 21, 80, 256);

      nowSpy.mockReturnValue(1150);
      dispatchPointer(leftZone, 'pointerdown', 22, 80, 256);
      expect(input.sampleState().actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      dispatchPointer(leftZone, 'pointerup', 22, 80, 256);

      overlay.root.remove();
    });
  });

  describe('5. GameApp 設定画面 (#sel-touch) とキャンバス直接タッチ制御', () => {
    it('設定画面から案A / 案B / 案D を選択・保存でき、案B/案D 選択時はキャンバス直接タッチ攻撃を無効化する', () => {
      const container = document.getElementById('app')!;
      const app = new GameApp(container) as unknown as GameAppSettingsTestAccess;

      // casual プリセットに設定してキャンバスを用意
      app.input.setPreset('casual');
      const canvas = document.createElement('canvas');
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(createRect(0, 0, 800, 600));
      app.bindMouseInput(canvas);

      // デフォルト (plan_a) ではキャンバスタッチで FIRE が発火する
      dispatchPointer(canvas, 'pointerdown', 30, 500, 300, 'touch');
      expect(app.input.sampleState().actions & InputAction.FIRE).toBeTruthy();
      dispatchPointer(window, 'pointerup', 30, 500, 300, 'touch');
      expect(app.input.sampleState().actions & InputAction.FIRE).toBe(0);

      // 設定画面を開き、#sel-touch を plan_b に変更する
      app.showSettingsScreen();
      const selTouch = document.querySelector('#sel-touch') as HTMLSelectElement;
      expect(selTouch).not.toBeNull();
      expect(Array.from(selTouch.options).map((o) => o.value)).toEqual(['plan_a', 'plan_b', 'plan_d', 'plan_e']);

      selTouch.value = 'plan_b';
      selTouch.dispatchEvent(new Event('change'));
      expect(app.storage.loadSettings().touchControlMode).toBe('plan_b');

      // plan_b ではキャンバスタッチで FIRE が発火しない
      dispatchPointer(canvas, 'pointerdown', 31, 500, 300, 'touch');
      expect(app.input.sampleState().actions & InputAction.FIRE).toBe(0);
    });

    it('操作ガイドが選択中のスマホ操作方式に応じた説明行を返す', () => {
      const rowsA = getControlHelpRows('casual', true, 'plan_a');
      const rowsB = getControlHelpRows('casual', true, 'plan_b');
      const rowsD = getControlHelpRows('casual', true, 'plan_d');

      expect(rowsA.some(([, desc]) => desc.includes('画面をタッチ'))).toBe(true);
      expect(rowsB.some(([, desc]) => desc.includes('ドラッグ'))).toBe(true);
      expect(rowsD.some(([, desc]) => desc.includes('ダブルタップ') || desc.includes('左サブ'))).toBe(true);
      const rowsE = getControlHelpRows('casual', true, 'plan_e' as TouchControlMode);
      expect(rowsE.some(([, desc]) => desc.includes('スワイプ') && desc.includes('連射'))).toBe(true);
    });
  });

  describe('6. 案E (plan_e): スワイプ連射・カプセル型ブレーキ後進・乗降2箇所・右側スライドインベントリ', () => {
    it('歩行時はタッチのみでは発射せず、スワイプで方向指定して離すまで連射し、乗降ボタンが2箇所に配置される', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_e' as TouchControlMode);
      document.body.appendChild(overlay.root);

      expect(overlay.root.classList.contains('is-plan-e')).toBe(true);
      expect(overlay.allowsCanvasDirectAim()).toBe(false);

      // 歩行時は後進ボタンが非表示、乗降ボタンは右側と左スティック右下の2箇所に表示
      const reverseBtn = overlay.root.querySelector(REVERSE_BTN_SELECTOR) as HTMLButtonElement;
      const enterSubBtn = overlay.root.querySelector(ENTER_SUB_SELECTOR) as HTMLButtonElement;
      expect(reverseBtn.hidden).toBe(true);
      expect(enterSubBtn.hidden).toBe(false);

      const fireBtn = overlay.root.querySelector(FIRE_BTN_SELECTOR) as HTMLButtonElement;
      vi.spyOn(fireBtn, 'getBoundingClientRect').mockReturnValue(createRect(300, 200, 76, 76));
      fireBtn.setPointerCapture = vi.fn();

      // タッチのみ（移動なし）では攻撃しないが、エイム用十字プレビューが有効になる
      dispatchPointer(fireBtn, 'pointerdown', 40, 338, 238);
      expect(input.sampleState().actions & InputAction.FIRE).toBe(0);
      expect(input.getTouchAimPreview().active).toBe(true);
      dispatchPointer(fireBtn, 'pointerup', 40, 338, 238);
      expect(input.sampleState().actions & InputAction.FIRE).toBe(0);
      expect(input.getTouchAimPreview().active).toBe(false);

      // 発射閾値内側（16px: 半径38pxの65%≒24.7px以内）のスワイプ中は発射せず、カジュアルのマウス操作同様に即座にエイム向き (MOUSE_AIM) と十字プレビューが更新される
      dispatchPointer(fireBtn, 'pointerdown', 41, 338, 238);
      dispatchPointer(fireBtn, 'pointermove', 41, 322, 238);
      const preFire = input.sampleState();
      expect(preFire.actions & InputAction.FIRE).toBe(0);
      expect(preFire.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(Math.abs(Math.abs(preFire.aimAngle) - Math.PI)).toBeLessThan(0.05);
      expect(input.getTouchAimPreview().active).toBe(true);
      expect(Math.abs(Math.abs(input.getTouchAimPreview().angleRad ?? 0) - Math.PI)).toBeLessThan(0.05);

      // 外側サークルより少し内側（28px: 半径38pxの65%超）をスワイプするとその方向へ照準 (MOUSE_AIM) しつつ離すまで連射 (FIRE 継続) する
      dispatchPointer(fireBtn, 'pointermove', 41, 310, 238);
      const firing1 = input.sampleState();
      expect(firing1.actions & InputAction.FIRE).toBeTruthy();
      expect(firing1.actions & InputAction.MOUSE_AIM).toBeTruthy();
      expect(Math.abs(Math.abs(firing1.aimAngle) - Math.PI)).toBeLessThan(0.05);

      // WorldHudRenderer へエイム十字を渡すとメッシュが表示・配置される
      const hudRenderer = new WorldHudRenderer();
      const pool = new FloatingScorePool();
      hudRenderer.sync(pool, [], [], 1.0, { worldX: 14, worldY: 10, worldZ: 0, angleRad: 0 });
      const crosshairMesh = hudRenderer.group.children.find((c) => c.renderOrder === 27);
      expect(crosshairMesh).toBeDefined();
      expect(crosshairMesh?.visible).toBe(true);
      hudRenderer.sync(pool, [], [], 1.0, null);
      expect(crosshairMesh?.visible).toBe(false);

      // 次ティックも離すまで連射継続
      const firing2 = input.sampleState();
      expect(firing2.actions & InputAction.FIRE).toBeTruthy();

      // 離すと連射と照準とエイム十字が解除される
      dispatchPointer(fireBtn, 'pointerup', 41, 310, 238);
      const released = input.sampleState();
      expect(released.actions & InputAction.FIRE).toBe(0);
      expect(released.actions & InputAction.MOUSE_AIM).toBe(0);
      expect(input.getTouchAimPreview().active).toBe(false);

      overlay.root.remove();
    });

    it('乗車時はブレーキが縦長カプセル型スティック（上部分に「後進」表記）となり、上スワイプで後進・中央でブレーキとなる', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_e' as TouchControlMode);
      overlay.setInVehicle(true);
      document.body.appendChild(overlay.root);

      expect(overlay.root.classList.contains('is-in-vehicle')).toBe(true);
      const fireBtn = overlay.root.querySelector(FIRE_BTN_SELECTOR) as HTMLButtonElement;
      expect(fireBtn.textContent).toContain('特殊');
      expect(fireBtn.textContent).not.toContain('特殊/撃');

      // 乗車時の特殊は押下中に FIRE が有効
      dispatchPointer(fireBtn, 'pointerdown', 42, 338, 238);
      expect(input.sampleState().actions & InputAction.FIRE).toBeTruthy();
      dispatchPointer(fireBtn, 'pointerup', 42, 338, 238);
      expect(input.sampleState().actions & InputAction.FIRE).toBe(0);

      // 案E乗車時は独立後進ボタンは非表示、降車ボタンは2箇所に表示
      const reverseBtn = overlay.root.querySelector(REVERSE_BTN_SELECTOR) as HTMLButtonElement;
      const enterSubBtn = overlay.root.querySelector(ENTER_SUB_SELECTOR) as HTMLButtonElement;
      expect(reverseBtn.hidden).toBe(true);
      expect(enterSubBtn.hidden).toBe(false);

      // 縦長カプセルブレーキの上部分に「後進」ヒントが表示される
      const jumpBtn = overlay.root.querySelector(JUMP_BTN_SELECTOR) as HTMLButtonElement;
      const reverseHint = jumpBtn.querySelector('.touch-jump-reverse-hint') as HTMLSpanElement;
      expect(reverseHint).not.toBeNull();
      expect(reverseHint.hidden).toBe(false);
      expect(reverseHint.textContent).toContain('後進');

      input.setTouchStick(1, 0);
      vi.spyOn(jumpBtn, 'getBoundingClientRect').mockReturnValue(createRect(320, 310, 72, 62));
      jumpBtn.setPointerCapture = vi.fn();

      // タップ（ブレーキ側・下寄り 356, 354） -> ブレーキ有効・後進無効
      dispatchPointer(jumpBtn, 'pointerdown', 43, 356, 354);
      const braking = input.sampleState();
      expect(braking.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      expect(braking.actions & InputAction.TOUCH_REVERSE).toBe(0);

      // 上方向（「後進」表記側 356, 326）へ持ち上げて保持 -> 後進有効・ブレーキ解除
      dispatchPointer(jumpBtn, 'pointermove', 43, 356, 326);
      const reversing = input.sampleState();
      expect(reversing.actions & InputAction.TOUCH_REVERSE).toBeTruthy();
      expect(reversing.actions & InputAction.JUMP_HANDBRAKE).toBe(0);

      // 離すと前進に戻りブレーキも解除
      dispatchPointer(jumpBtn, 'pointerup', 43, 356, 326);
      const released = input.sampleState();
      expect(released.actions & InputAction.TOUCH_REVERSE).toBe(0);
      expect(released.actions & InputAction.JUMP_HANDBRAKE).toBe(0);

      overlay.root.remove();
    });

    it('案E用ホットバーは攻撃ボタンの上へ配置され、移動中（左スティック押下中）でも武器を切り替えられる', () => {
      const weapons = [
        { id: 'fist' as const, ammo: Number.POSITIVE_INFINITY },
        { id: 'pistol' as const, ammo: 12 },
        { id: 'shotgun' as const, ammo: 6 },
      ];
      const vehicleOnlyItems = resolveHotbarHud(
        weapons,
        1,
        { vehicleWeapon: 'machine_gun', vehicleWeaponAmmo: 40 },
        true,
      );
      expect(vehicleOnlyItems).toHaveLength(1);
      expect(vehicleOnlyItems[0].isVehicleWeapon).toBe(true);

      const css = fs.readFileSync(path.join(process.cwd(), 'src/game-app/ui/styles.css'), 'utf-8');
      expect(css).toMatch(/\.hud-hotbar\.is-plan-a/);
      const planEHotbarBlocks = Array.from(css.matchAll(/\.hud-hotbar\.is-plan-e\s*\{([^}]*)\}/g));
      expect(planEHotbarBlocks.some((m) => /bottom:\s*calc\(/.test(m[1]))).toBe(true);
      // PC表示時は画面中央下配置を維持するため、is-plan-a / is-plan-e の配置変更はモバイルメディアクエリ内に限定される
      const mediaIdx = css.lastIndexOf('@media (pointer: coarse), (max-width: 900px)');
      expect(mediaIdx).toBeGreaterThan(-1);
      expect(css.indexOf('.hud-hotbar.is-plan-a')).toBeGreaterThan(mediaIdx);
      expect(css.indexOf('.hud-hotbar.is-plan-e')).toBeGreaterThan(mediaIdx);
      const planEJumpBlock = css.match(/\.touch-overlay\.is-plan-e\.is-in-vehicle\s+\.touch-btn-jump\s*\{([^}]*)\}/);
      expect(planEJumpBlock).not.toBeNull();
      expect(planEJumpBlock![1]).toMatch(/width:\s*72px/);
      expect(planEJumpBlock![1]).toMatch(/height:\s*62px/);
      expect(planEJumpBlock![1]).toMatch(/border-radius:\s*14px/);
      const planEJumpLabelBlock = css.match(
        /\.touch-overlay\.is-plan-e\.is-in-vehicle\s+\.touch-btn-jump\s+\.touch-btn-label\s*\{([^}]*)\}/,
      );
      expect(planEJumpLabelBlock).not.toBeNull();
      expect(planEJumpLabelBlock![1]).toMatch(/font-size:\s*0\.62rem/);
      const planEJumpKnobBlock = css.match(
        /\.touch-overlay\.is-plan-e\.is-in-vehicle\s+\.touch-jump-knob\s*\{([^}]*)\}/,
      );
      expect(planEJumpKnobBlock).not.toBeNull();
      expect(planEJumpKnobBlock![1]).toMatch(/width:\s*44px/);
      expect(planEJumpKnobBlock![1]).toMatch(/height:\s*18px/);
      expect(planEJumpKnobBlock![1]).toMatch(/border-radius:\s*999px/);
      expect(planEJumpKnobBlock![1]).toMatch(/bottom:\s*6px/);
      expect(css).toMatch(/overflow-x:\s*auto/);
      expect(css).toMatch(/max-width:\s*166px/);

      // 移動中（左スティック操作中）でもホットバーのタップ（pointerdown -> pointerup）で武器切替できる
      const input = new InputManager();
      input.setTouchStick(0.8, 0.2);
      input.requestWeaponSlot(2, 0, 3);
      const sampled = input.sampleState();
      expect(sampled.moveX).toBeGreaterThan(0.5);
      expect(sampled.weaponSlot).toBe(3);
    });

    it('PCスマホ共通で同種武器を拾った場合は弾薬を増やし、インベントリ枠数を消費しない', () => {
      const world = new WorldState({
        mapId: 'shibuya',
        mode: 'points',
        timeLimitSec: 180,
        copsEnabled: false,
        maxWantedLevel: 0,
        targetValue: 10000,
      });
      const combat = new CombatSystem(world);
      const p = world.addPlayer('p1', 'Player1', false);
      p.x = 10;
      p.y = 10;
      p.weapons = [
        { id: 'fist', ammo: Number.POSITIVE_INFINITY },
        { id: 'pistol', ammo: 10 },
      ];
      p.activeWeaponIndex = 1;

      world.pickups.splice(0, world.pickups.length, {
        id: 'pk_pistol',
        kind: 'weapon',
        weaponId: 'pistol',
        x: 10,
        y: 10,
        respawnTimer: 0,
      });

      combat.updatePickups(0.016);

      expect(p.weapons).toHaveLength(2);
      expect(p.weapons[1].id).toBe('pistol');
      expect(p.weapons[1].ammo).toBeGreaterThan(10);
      expect(p.activeWeaponIndex).toBe(1);
    });
  });
});
