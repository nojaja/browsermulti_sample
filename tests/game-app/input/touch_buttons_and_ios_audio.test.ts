// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import { InputAction, InputManager } from '../../../src/game-app/input/InputManager';
import { TouchOverlay } from '../../../src/game-app/input/TouchOverlay';

// vi.stubGlobal で差し替えたグローバル（fetch / alert 等）を戻し、後続のテスト（別ファイル含む）へ残さない
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('モバイル操作・iPhone音声の不具合修正 (TDD)', () => {
  describe('1. モバイルモード「乗車」ボタン', () => {
    it('setInVehicle を毎フレーム同じ値で呼んでも enterBtn の DOM ノードを再生成せず、タップで ENTER_EXIT が発火する', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      document.body.appendChild(overlay.root);

      const enterBtn = overlay.root.querySelector('.touch-btn-enter') as HTMLButtonElement;
      expect(enterBtn).not.toBeNull();

      overlay.setInVehicle(false);
      const firstChildBefore = enterBtn.firstChild;

      // 毎フレーム呼ばれる想定で同じ値 (false) を再呼び出し
      overlay.setInVehicle(false);
      expect(enterBtn.firstChild).toBe(firstChildBefore);

      // 乗車ボタン押下で ENTER_EXIT が 1回発火する
      enterBtn.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
      const state = input.sampleState();
      expect(state.actions & InputAction.ENTER_EXIT).toBeTruthy();

      overlay.root.remove();
    });
  });

  describe('2. モバイルモード「武器」ボタン連打での画面拡大防止', () => {
    it('CSS の .touch-overlay と .touch-btn に touch-action: none が設定されている', () => {
      const css = fs.readFileSync(path.join(process.cwd(), 'src/game-app/ui/styles.css'), 'utf-8');
      expect(css).toMatch(/\.touch-overlay\s*\{[^}]*touch-action:\s*none/);
      expect(css).toMatch(/\.touch-btn\s*\{[^}]*touch-action:\s*none/);
    });

    it('後進トグルボタンの touchend / dblclick イベントでデフォルト動作（拡大）が抑止される', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      const reverseBtn = Array.from(overlay.root.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('後進'),
      );
      expect(reverseBtn).toBeDefined();

      const touchendEv = new Event('touchend', { bubbles: true, cancelable: true });
      reverseBtn!.dispatchEvent(touchendEv);
      expect(touchendEv.defaultPrevented).toBe(true);

      const dblclickEv = new Event('dblclick', { bubbles: true, cancelable: true });
      reverseBtn!.dispatchEvent(dblclickEv);
      expect(dblclickEv.defaultPrevented).toBe(true);
    });

    it('右側ボタンの下段は徒歩時に「攻撃」「跳躍」、乗車時に「特殊/撃」「ブレーキ」の順（入れ替え済み）で配置される', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_a');
      const rightZone = overlay.root.querySelector('.touch-right-zone') as HTMLElement;
      const buttons = Array.from(rightZone.querySelectorAll('button'));
      // 案F 用のクラクション・ハンドブレーキボタン（末尾・案F 乗車時のみ表示）を含めて 6 個
      expect(buttons).toHaveLength(6);
      expect(buttons[4].dataset.action).toBe('horn');
      expect(buttons[4].hidden).toBe(true);
      expect(buttons[5].dataset.action).toBe('handbrake');
      expect(buttons[5].hidden).toBe(true);
      // 下段左 (index 2) が攻撃/特殊、下段右 (index 3) が跳躍/ブレーキ
      overlay.setInVehicle(false);
      expect(buttons[2].dataset.action).toBe('fire');
      expect(buttons[2].textContent).toContain('攻撃');
      expect(buttons[3].dataset.action).toBe('jump');
      expect(buttons[3].textContent).toContain('跳躍');

      overlay.setInVehicle(true);
      expect(buttons[2].textContent).toContain('特殊/撃');
      expect(buttons[3].textContent).toContain('ブレーキ');
    });
  });

  describe('3. モバイルモードではタップ（スティック操作）した方向を向く', () => {
    it('デフォルトの type1 (タンク) プリセットでも、タッチスティック操作時は移動方向を向く', () => {
      const input = new InputManager();
      expect(input.getPreset()).toBe('type1');

      // 下方向 (0, 1) へスティック操作 -> aimAngle は +PI/2 (約 1.5708)
      input.setTouchStick(0, 1);
      const s1 = input.sampleState();
      expect(s1.actions & InputAction.TANK_MODE).toBe(0);
      expect(s1.aimAngle).toBeCloseTo(Math.PI / 2, 2);

      // 左上 (-1, -1) へスティック操作 -> aimAngle は -3*PI/4
      input.setTouchStick(-1, -1);
      const s2 = input.sampleState();
      expect(s2.aimAngle).toBeCloseTo((-3 * Math.PI) / 4, 2);
    });
  });

  describe('4. ゲーム終了後の再開時に方向ボタン（スティック）が固定されず再度使える', () => {
    it('スティック操作中に reset() すると入力がクリアされ、再開後に新しいタッチを受け付ける', () => {
      const input = new InputManager();
      const overlay = new TouchOverlay(input);
      overlay.setControlMode('plan_a');
      document.body.appendChild(overlay.root);

      const leftZone = overlay.root.querySelector('.touch-left-zone') as HTMLDivElement;
      const stickBase = overlay.root.querySelector('.touch-stick-base') as HTMLDivElement;
      vi.spyOn(stickBase, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        width: 100,
        height: 100,
        right: 100,
        bottom: 100,
        x: 0,
        y: 0,
        /**
         * DOMRect の JSON シリアライズモック
         *
         * テスト用のダミー DOMRect を JSON 変換する際に空オブジェクトを返す。
         * DOMRect 型互換性を満たすために定義。
         * @returns 空のオブジェクト
         */
        toJSON: () => ({}),
      });
      leftZone.setPointerCapture = vi.fn();

      // スティックを右 (90, 50) に倒したままゲーム終了
      const pd1 = new Event('pointerdown', { bubbles: true, cancelable: true }) as PointerEvent;
      Object.defineProperties(pd1, {
        pointerId: { value: 1 },
        clientX: { value: 90 },
        clientY: { value: 50 },
      });
      leftZone.dispatchEvent(pd1);
      expect(input.sampleState().moveX).toBeGreaterThan(0.5);

      // 後進モードも有効化した状態にする
      input.setTouchReverse(true);

      // ゲーム終了時のリセット & DOM 切り離し
      overlay.reset();
      overlay.root.remove();

      // 移動・後進がすべてリセットされていること (TANK_MODE / デフォルトSPRINT 以外のアクションがない)
      const afterReset = input.sampleState();
      expect(afterReset.moveX).toBe(0);
      expect(afterReset.moveY).toBe(0);
      expect(afterReset.actions & ~(InputAction.TANK_MODE | InputAction.SPRINT)).toBe(0);

      // 再開後: 新しい pointerId でスティックを左 (10, 50) に倒せること
      document.body.appendChild(overlay.root);
      const pd2 = new Event('pointerdown', { bubbles: true, cancelable: true }) as PointerEvent;
      Object.defineProperties(pd2, {
        pointerId: { value: 2 },
        clientX: { value: 10 },
        clientY: { value: 50 },
      });
      leftZone.dispatchEvent(pd2);
      expect(input.sampleState().moveX).toBeLessThan(-0.5);

      overlay.root.remove();
    });
  });

  describe('5. iPhone (iOS Safari) での BGM・効果音再生対応', () => {
    let origAudioContext: unknown;
    let origWebkitAudioContext: unknown;

    beforeEach(() => {
      origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
      origWebkitAudioContext = (globalThis as Record<string, unknown>).webkitAudioContext;
    });

    afterEach(() => {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
      (globalThis as Record<string, unknown>).webkitAudioContext = origWebkitAudioContext;
      vi.restoreAllMocks();
    });

    it('webkitAudioContext フォールバックと interrupted 状態からの resume、無音バッファによるアンロックを行う', () => {
      const resumeSpy = vi.fn().mockResolvedValue(undefined);
      const startSpy = vi.fn();
      const connectSpy = vi.fn().mockReturnThis();
      const mockCtx = {
        state: 'interrupted',
        sampleRate: 44100,
        currentTime: 0,
        destination: {},
        resume: resumeSpy,
        /**
         * ゲインノード生成モック
         *
         * テスト用のダミー GainNode オブジェクトを生成して返す。
         * Web Audio API の AudioContext モックとして定義。
         * @returns ダミーの GainNode オブジェクト
         */
        createGain: () => ({ gain: { value: 1 }, connect: connectSpy }),
        /**
         * オーディオバッファ生成モック
         *
         * チャンネルデータ取得関数を持つダミー AudioBuffer を返す。
         * iOS Safari 無音アンロック処理のテスト用に定義。
         * @returns ダミーの AudioBuffer オブジェクト
         */
        createBuffer: () => ({
          /**
           * チャンネル波形配列取得モック
           *
           * 44100 サンプル分の空 Float32Array を返す。
           * AudioBuffer.getChannelData 互換のために定義。
           * @returns 空の Float32Array
           */
          getChannelData: () => new Float32Array(44100),
        }),
        /**
         * バッファソースノード生成モック
         *
         * connect/start スパイを備えたダミー AudioBufferSourceNode を返す。
         * 無音バッファ再生の呼び出し検証のために定義。
         * @returns ダミーの AudioBufferSourceNode オブジェクト
         */
        createBufferSource: () => ({ buffer: null, connect: connectSpy, start: startSpy }),
      };

      (globalThis as Record<string, unknown>).AudioContext = undefined;
      // new で呼ばれるのでアロー関数にしない
      (globalThis as Record<string, unknown>).webkitAudioContext = vi.fn(
        class {
          /**
           * モック AudioContext インスタンスを返す
           * @returns モックオブジェクト
           */
          constructor() {
            return mockCtx as never;
          }
        },
      );

      const audio = new AudioEngine();
      audio.unlock();

      expect(resumeSpy).toHaveBeenCalled();
      // 無音バッファ（アンロック用）が start() されていること
      expect(startSpy).toHaveBeenCalled();
    });

    it('AudioEngine のアセットプリロード完了後に、待機中のメニュー BGM が自動再生される', async () => {
      const startSpy = vi.fn();
      const connectSpy = vi.fn().mockReturnThis();
      const fakeDecodedBuffer = { duration: 1 };
      const mockCtx = {
        state: 'running',
        sampleRate: 44100,
        currentTime: 0,
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
        decodeAudioData: vi.fn().mockResolvedValue(fakeDecodedBuffer),
        /**
         * ゲインノード生成モック
         *
         * テスト用のダミー GainNode オブジェクトを生成して返す。
         * Web Audio API の AudioContext モックとして定義。
         * @returns ダミーの GainNode オブジェクト
         */
        createGain: () => ({ gain: { value: 1 }, connect: connectSpy }),
        /**
         * オーディオバッファ生成モック
         *
         * チャンネルデータ取得関数を持つダミー AudioBuffer を返す。
         * BGM 自動再生テストのモック環境用に定義。
         * @returns ダミーの AudioBuffer オブジェクト
         */
        createBuffer: () => ({
          /**
           * チャンネル波形配列取得モック
           *
           * 44100 サンプル分の空 Float32Array を返す。
           * AudioBuffer.getChannelData 互換のために定義。
           * @returns 空の Float32Array
           */
          getChannelData: () => new Float32Array(44100),
        }),
        /**
         * バッファソースノード生成モック
         *
         * ループ・接続・開始スパイを備えたダミー AudioBufferSourceNode を返す。
         * BGM の自動再生開始をテストで検証するために定義。
         * @returns ダミーの AudioBufferSourceNode オブジェクト
         */
        createBufferSource: () => ({ buffer: null, loop: false, connect: connectSpy, start: startSpy }),
      };

      // new で呼ばれるのでアロー関数にしない
      (globalThis as Record<string, unknown>).AudioContext = vi.fn(
        class {
          /**
           * モック AudioContext インスタンスを返す
           * @returns モックオブジェクト
           */
          constructor() {
            return mockCtx as never;
          }
        },
      );
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          /**
           * レスポンス ArrayBuffer 取得モック
           *
           * テスト用のダミー音声バイナリとして 8 バイトの ArrayBuffer を返す。
           * プリロード時の fetch レスポンスを模擬するために定義。
           * @returns 8 バイトの空 ArrayBuffer
           */
          arrayBuffer: async () => new ArrayBuffer(8),
        }),
      );

      const audio = new AudioEngine();
      // タイトル画面表示直後（まだ unlock 前）に呼ばれるケース
      audio.startMenuBgm();
      // ユーザー操作で unlock -> preloadAssets が走る
      audio.unlock();

      // 非同期プリロードの完了を待つ
      await new Promise((r) => setTimeout(r, 20));
      // タイトルテーマのループ再生が開始されていること（無音アンロック1回 + BGM1回 = 2回以上）
      expect(startSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    it('マナーモード時にマスターボリュームに関係なく音を鳴らさないよう navigator.audioSession.type を ambient に設定する', () => {
      const origDescriptor = Object.getOwnPropertyDescriptor(navigator, 'audioSession');
      const mockAudioSession = { type: 'playback' };
      Object.defineProperty(navigator, 'audioSession', {
        configurable: true,
        value: mockAudioSession,
      });

      const mockCtx = {
        state: 'running',
        sampleRate: 44100,
        currentTime: 0,
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
        /**
         * ゲインノード生成モック
         * @returns ダミーの GainNode
         */
        createGain: () => ({ gain: { value: 1 }, connect: vi.fn().mockReturnThis() }),
        /**
         * オーディオバッファ生成モック
         * @returns ダミーの AudioBuffer
         */
        createBuffer: () => ({
          /**
           * チャンネルデータ取得モック
           * @returns 空の波形配列
           */
          getChannelData: () => new Float32Array(1),
        }),
        /**
         * バッファソースノード生成モック
         * @returns ダミーの AudioBufferSourceNode
         */
        createBufferSource: () => ({ buffer: null, connect: vi.fn().mockReturnThis(), start: vi.fn() }),
      };
      // new で呼ばれるのでアロー関数にしない
      (globalThis as Record<string, unknown>).AudioContext = vi.fn(
        class {
          /**
           * モック AudioContext インスタンスを返す
           * @returns モックオブジェクト
           */
          constructor() {
            return mockCtx as never;
          }
        },
      );

      try {
        const audio = new AudioEngine();
        audio.setVolume(1.0);
        audio.unlock();
        expect(mockAudioSession.type).toBe('ambient');
      } finally {
        if (origDescriptor) {
          Object.defineProperty(navigator, 'audioSession', origDescriptor);
        } else {
          delete (navigator as unknown as Record<string, unknown>).audioSession;
        }
      }
    });
  });
});
