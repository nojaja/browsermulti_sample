import { gzipSync, strToU8 } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameRandom } from '../src/game-app/game/GameRandom';
import {
  type ControlPreset,
  DIRECT_WEAPON_SLOTS,
  InputAction,
  InputManager,
  isTextInputElement,
  normalizeControlPreset,
} from '../src/game-app/input/InputManager';
import { LagCompensationBuffer } from '../src/game-app/net/LagCompensation';
import {
  applyGuestProfileUpdate,
  canAcceptGuestJoin,
  formatLobbySettingsRows,
  type LobbyMatchSettings,
  nextSpectateTargetId,
  START_TIME_LABELS,
} from '../src/game-app/net/LobbyState';
import { decodeReplayFile, encodeReplayFile, ReplayFileError } from '../src/game-app/net/ReplayFile';
import {
  DEFAULT_REPLAY_MAX_STATE_BYTES,
  REPLAY_FORMAT,
  REPLAY_VERSION,
  ReplayRecorder,
} from '../src/game-app/net/ReplayRecorder';

const NOT_REPLAY = 'リプレイファイルではありません';
const BAD_FRAME = 'フレームの形が不正です';

/**
 * JSON を gzip したファイル
 * @param json 中身
 * @returns ファイル
 */
function fileOf(json: unknown): Uint8Array {
  return gzipSync(strToU8(JSON.stringify(json)));
}

describe('リプレイファイル', () => {
  const HEAD = { format: 'tct-replay', version: REPLAY_VERSION, frames: [] };

  it('形式名と 256MiB の上限は決まった値', () => {
    expect(REPLAY_FORMAT).toBe('tct-replay');
    expect(DEFAULT_REPLAY_MAX_STATE_BYTES).toBe(268435456);
  });

  it.each([
    ['null', null, NOT_REPLAY],
    ['数', 5, NOT_REPLAY],
    ['別の形式', { ...HEAD, format: 'x' }, NOT_REPLAY],
    ['別の版', { ...HEAD, version: 99 }, '対応していない版のリプレイです'],
    ['フレームが無い', { ...HEAD, frames: 'x' }, 'フレームがありません'],
    ['フレームが配列でない', { ...HEAD, frames: [{ length: 3 }] }, BAD_FRAME],
    ['フレームの要素が足りない', { ...HEAD, frames: [[1, 'e']] }, BAD_FRAME],
    ['フレームの要素が多い', { ...HEAD, frames: [[1, 'e', '', 1]] }, BAD_FRAME],
    ['時刻が文字', { ...HEAD, frames: [['1', 'e', '']] }, BAD_FRAME],
    ['中身が数', { ...HEAD, frames: [[1, 'e', 1]] }, BAD_FRAME],
    ['種別が未知', { ...HEAD, frames: [[1, 'x', '']] }, 'フレームの種別が不正です'],
  ])('%s のファイルは理由を付けて断る', (_name, json, message) => {
    expect(() => decodeReplayFile(fileOf(json))).toThrow(new ReplayFileError(message));
    expect(new ReplayFileError(message).name).toBe('ReplayFileError');
  });

  it('gzip でないファイルも断り、省いた項目は空として読む', () => {
    expect(() => decodeReplayFile(new Uint8Array([1, 2, 3]))).toThrow(NOT_REPLAY);
    expect(decodeReplayFile(fileOf(HEAD))).toEqual({
      ...HEAD,
      recordedAt: '',
      mapId: '',
      durationMs: 0,
      truncated: false,
    });
  });

  it('大きな状態パケットも、全バイトの値を保って往復する', () => {
    const bytes = Uint8Array.from({ length: 0x8000 * 2 + 7 }, (_, i) => (i * 7) % 256);
    const recorder = new ReplayRecorder('shibuya');
    recorder.recordState(bytes.buffer);
    const [frame] = decodeReplayFile(encodeReplayFile(recorder.finish())).frames;
    expect(frame.kind).toBe('s');
    expect(new Uint8Array(frame.data as ArrayBuffer)).toEqual(bytes);
  });

  it('状態は上限ちょうどまで記録し、超えたら状態もイベントも記録しない。まとめた後の記録は混ざらない', () => {
    const recorder = new ReplayRecorder('shibuya', 10);
    recorder.recordState(new ArrayBuffer(6));
    recorder.recordState(new ArrayBuffer(4));
    const data = recorder.finish();
    expect([data.frames.length, data.truncated]).toEqual([2, false]);
    recorder.recordEvent('{}');
    expect(data.frames).toHaveLength(2);
    recorder.recordState(new ArrayBuffer(1));
    recorder.recordState(new ArrayBuffer(0));
    recorder.recordEvent('{}');
    const after = recorder.finish();
    expect([after.frames.length, after.truncated]).toEqual([3, true]);
  });
});

describe('ロビー', () => {
  it('名前は前後の空白を除いて 16 文字まで。空なら今の名前、それも無ければ ID から作る', () => {
    const current = { peerId: 'p1', announcedJoin: true };
    expect(applyGuestProfileUpdate(current, { name: `  ${'あ'.repeat(20)} ` }).guestName).toBe('あ'.repeat(16));
    expect(applyGuestProfileUpdate({ ...current, guestName: 'A' }, { name: '   ' }).guestName).toBe('A');
    expect(applyGuestProfileUpdate(current, { name: 5 as never })).toEqual({
      guestName: 'Guest-p1',
      announcedJoin: true,
      systemMessage: null,
    });
  });

  it('参加と改名は 1 回だけ知らせ、名前が同じなら知らせない', () => {
    expect(applyGuestProfileUpdate({ peerId: 'p', guestName: 'A', announcedJoin: false }, { name: 'B' })).toEqual({
      guestName: 'B',
      announcedJoin: true,
      systemMessage: 'B がルームに参加しました。',
    });
    const joined = { peerId: 'p', guestName: 'A', announcedJoin: true };
    expect(applyGuestProfileUpdate(joined, { name: 'B' })).toEqual({
      guestName: 'B',
      announcedJoin: true,
      systemMessage: 'A が名前を B に変更しました。',
    });
    expect(applyGuestProfileUpdate(joined, { name: 'A' }).systemMessage).toBeNull();
  });

  it.each([
    // 人数, 上限, 試合中, 途中参加 → 参加可, 観戦
    [4, 5, false, false, true, false],
    [5, 5, false, true, false, false],
    [4, 5, true, true, true, false],
    [5, 5, true, true, true, true],
    [0, 5, true, undefined, true, true],
  ])('%s/%s 人・試合中 %s・途中参加 %s なら参加 %s・観戦 %s', (n, max, playing, midGame, allowed, asSpectator) => {
    const check = canAcceptGuestJoin(n, max, playing, midGame);
    expect(check).toMatchObject({ allowed, asSpectator });
    expect(check.reason).toBe(allowed ? undefined : 'ルームが満員です（最大ゲスト数: 5名）');
  });

  it('設定の一覧を決まった文言で出す', () => {
    const settings: LobbyMatchSettings = {
      mapId: 'shibuya',
      mapName: '渋谷',
      mode: 'points',
      botCount: 3,
      timeLimitSec: 90,
      copsEnabled: true,
      targetValue: 500,
      maxGuests: 4,
      allowMidGameJoin: true,
      hostSpectator: true,
      startTime: 'noon',
    };
    /**
     * 値だけの一覧
     * @param patch 上書き
     * @returns 値
     */
    const values = (patch: Partial<LobbyMatchSettings> = {}) =>
      formatLobbySettingsRows({ ...settings, ...patch }).map((r) => r.value);
    expect(formatLobbySettingsRows(settings).map((r) => r.label)).toEqual([
      'マップ',
      'ゲームモード',
      'AI Bot 数',
      '制限時間',
      '警察（手配度）',
      '開始時間',
      '勝利規定値',
      '最大ゲスト数',
      '途中参加',
      'ホスト参加',
    ]);
    expect(values()).toEqual([
      '渋谷',
      'Points（スコア戦）',
      '3体',
      '2分',
      'ON',
      '昼（12:00）',
      '500',
      '4名',
      'ON',
      '参照モード',
    ]);
    const off = { copsEnabled: false, allowMidGameJoin: false, hostSpectator: false, timeLimitSec: 0 };
    expect(values({ ...off, mode: 'frag', startTime: undefined })).toEqual([
      '渋谷',
      'Frag（キル数戦）',
      '3体',
      '無制限',
      'OFF',
      'なし（昼固定）',
      '500',
      '4名',
      'OFF',
      'プレイヤー',
    ]);
    expect(values({ mode: 'tag' })[1]).toBe('Tag（鬼ごっこ）');
    expect(values({ mode: 'new' as never, startTime: 'dawn' as never }).slice(1, 6)).toEqual([
      'new',
      '3体',
      '2分',
      'ON',
      START_TIME_LABELS.none,
    ]);
    expect(START_TIME_LABELS).toEqual({
      none: 'なし（昼固定）',
      morning: '朝（6:30）',
      noon: '昼（12:00）',
      night: '夜（21:00）',
    });
  });

  it('観戦の対象は前後に循環し、対象がいなければ先頭にする', () => {
    const ids = ['a', 'b', 'c'];
    expect(nextSpectateTargetId(ids, 'c', 1)).toBe('a');
    expect(nextSpectateTargetId(ids, 'a', -1)).toBe('c');
    expect(nextSpectateTargetId(ids, 'b', 1)).toBe('c');
    for (const current of [null, 'x']) {
      expect(nextSpectateTargetId(ids, current, 1)).toBe('a');
      expect(nextSpectateTargetId(ids, current, -1)).toBe('a');
    }
    expect(nextSpectateTargetId([], 'a', 1)).toBeNull();
  });
});

describe('ラグ補償の位置履歴', () => {
  it('どの時刻でも、前後の記録を直線で結んだ位置を返す', () => {
    const rng = new GameRandom(7);
    const buffer = new LagCompensationBuffer(100);
    const frames: Array<{ t: number; x: number; y: number }> = [];
    let t = 0;
    for (let i = 0; i < 20; i++) {
      t += 0.01 + rng.next();
      const f = { t, x: rng.next() * 100, y: rng.next() * 100 };
      frames.push(f);
      buffer.recordFrame(t, [{ id: 'a', x: f.x, y: f.y }]);
    }
    for (let i = 0; i < 19; i++) {
      for (const k of [0, 0.3, 1]) {
        const [a, b] = [frames[i], frames[i + 1]];
        const p = buffer.getPositionAt('a', a.t + (b.t - a.t) * k);
        expect(p?.x).toBeCloseTo(a.x + (b.x - a.x) * k, 8);
        expect(p?.y).toBeCloseTo(a.y + (b.y - a.y) * k, 8);
      }
    }
  });

  it('端の記録の時刻ちょうどでは端の記録だけを使い、途中で現れた・消えた対象は残っている側の位置にする', () => {
    const buffer = new LagCompensationBuffer(10);
    expect(buffer.getPositionAt('a', 0)).toBeNull();
    buffer.recordFrame(1, [{ id: 'new', x: 0, y: 0 }]);
    buffer.recordFrame(2, [{ id: 'a', x: 5, y: 6 }]);
    buffer.recordFrame(3, []);
    buffer.recordFrame(4, [{ id: 'b', x: 7, y: 8 }]);
    expect(buffer.getPositionAt('a', 1)).toBeNull();
    expect(buffer.getPositionAt('a', 1.5)).toEqual({ x: 5, y: 6 });
    expect(buffer.getPositionAt('a', 3)).toEqual({ x: 5, y: 6 });
    expect(buffer.getPositionAt('a', 3.5)).toBeNull();
    expect(buffer.getPositionAt('a', 4)).toBeNull();
    expect(buffer.getPositionAt('b', 4)).toEqual({ x: 7, y: 8 });
  });

  it('保持時間ちょうどの記録は残し、それより古い記録は捨てる', () => {
    const buffer = new LagCompensationBuffer(1);
    for (const t of [0, 1, 2]) buffer.recordFrame(t, [{ id: 'a', x: t, y: 0 }]);
    expect(buffer.getPositionAt('a', 0)?.x).toBe(1);
    buffer.recordFrame(3.5, [{ id: 'a', x: 9, y: 0 }]);
    expect(buffer.getPositionAt('a', 0)?.x).toBe(9);
  });
});

describe('入力', () => {
  afterEach(() => vi.unstubAllGlobals());

  /**
   * プリセットを選んだ入力
   * @param preset プリセット
   * @returns 入力
   */
  function inputOf(preset: ControlPreset): InputManager {
    const input = new InputManager();
    input.setPreset(preset);
    return input;
  }

  /**
   * キーを 1 つ押したときの状態
   * @param preset プリセット
   * @param codes キー
   * @returns 入力の状態
   */
  function press(preset: ControlPreset, ...codes: string[]) {
    const input = inputOf(preset);
    for (const c of codes) input.handleKeyDown(c);
    return input.sampleState();
  }

  it('保存値の正規化: 不明ならタッチ端末は casual、PC は type1', () => {
    expect(normalizeControlPreset(undefined)).toBe('type1');
    expect(normalizeControlPreset('x', true)).toBe('casual');
    expect(normalizeControlPreset('type1', true)).toBe('type1');
    expect(normalizeControlPreset('casual')).toBe('casual');
    expect(normalizeControlPreset('type2', true)).toBe('type1');
    expect(normalizeControlPreset('wasd_direct')).toBe('casual');
    expect(normalizeControlPreset(5)).toBe('type1');
  });

  it('文字の入力欄は、大文字小文字を問わず判定する', () => {
    for (const tagName of ['input', 'TEXTAREA', 'Select']) {
      expect(isTextInputElement({ tagName } as never)).toBe(true);
    }
    expect(isTextInputElement({ tagName: 'DIV', isContentEditable: true } as never)).toBe(true);
    for (const target of [null, {}, { tagName: 5 }, { tagName: 'DIV', isContentEditable: 'x' }]) {
      expect(isTextInputElement(target as never)).toBe(false);
    }
  });

  const BASE = {
    type1: InputAction.SPRINT | InputAction.TANK_MODE,
    casual: InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER,
  };

  it.each([
    ['ArrowUp', 0, -1, 0],
    ['KeyW', 0, -1, 0],
    ['ArrowDown', 0, 1, 0],
    ['KeyS', 0, 1, 0],
    ['ArrowLeft', -1, 0, 0],
    ['KeyA', -1, 0, 0],
    ['ArrowRight', 1, 0, 0],
    ['KeyD', 1, 0, 0],
    ['ControlLeft', 0, 0, InputAction.FIRE],
    ['ControlRight', 0, 0, InputAction.FIRE],
    ['KeyJ', 0, 0, InputAction.FIRE],
    ['Enter', 0, 0, InputAction.ENTER_EXIT],
    ['KeyF', 0, 0, InputAction.ENTER_EXIT],
    ['Space', 0, 0, InputAction.JUMP_HANDBRAKE],
    ['KeyZ', 0, 0, InputAction.PREV_WEAPON | InputAction.TURRET_LEFT],
    ['KeyX', 0, 0, InputAction.NEXT_WEAPON | InputAction.TURRET_RIGHT],
    ['Tab', 0, 0, InputAction.SPECIAL],
    ['KeyE', 0, 0, InputAction.SPECIAL],
    ['AltLeft', 0, 0, InputAction.CAMERA_PAN],
    ['AltRight', 0, 0, InputAction.CAMERA_PAN],
    ['KeyR', 0, 0, InputAction.RADIO],
    ['', 0, 0, 0],
    ['Stryker was here!', 0, 0, 0],
  ])('type1 の %s', (code, moveX, moveY, actions) => {
    expect(press('type1', code)).toEqual({
      seq: 1,
      moveX,
      moveY,
      aimAngle: 0,
      actions: BASE.type1 | actions,
      weaponSlot: 0,
    });
  });

  it.each([
    ['KeyW', 0, -1, 0],
    ['KeyS', 0, 1, 0],
    ['KeyA', -1, 0, 0],
    ['KeyD', 1, 0, 0],
    ['Enter', 0, 0, InputAction.ENTER_EXIT],
    ['KeyF', 0, 0, InputAction.ENTER_EXIT],
    ['Space', 0, 0, InputAction.JUMP_HANDBRAKE],
    ['KeyR', 0, 0, InputAction.RADIO],
    ['KeyZ', 0, 0, InputAction.TURRET_LEFT],
    ['KeyX', 0, 0, InputAction.TURRET_RIGHT],
    ['KeyJ', 0, 0, 0],
    ['Tab', 0, 0, 0],
    ['AltLeft', 0, 0, 0],
    ['ArrowUp', 0, 0, 0],
    ['Stryker was here!', 0, 0, 0],
  ])('casual の %s', (code, moveX, moveY, actions) => {
    expect(press('casual', code)).toMatchObject({ moveX, moveY, actions: BASE.casual | actions });
  });

  it.each(['ShiftLeft', 'ShiftRight'])('%s でダッシュをやめ、casual の車は後退する', (code) => {
    expect(press('type1', code).actions).toBe(InputAction.TANK_MODE);
    expect(press('casual', code).actions).toBe(InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE);
  });

  it('斜めは casual だけ長さを 1 に揃え、反対のキーは打ち消す', () => {
    const slant = press('casual', 'KeyD', 'KeyW');
    expect(slant.moveX).toBeCloseTo(Math.SQRT1_2, 12);
    expect(slant.moveY).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(slant.aimAngle).toBeCloseTo(-Math.PI / 4, 12);
    expect(press('type1', 'KeyD', 'KeyS')).toMatchObject({ moveX: 1, moveY: 1, aimAngle: 0 });
    expect(press('casual', 'KeyD', 'KeyA', 'KeyS')).toMatchObject({ moveX: 0, moveY: 1 });
  });

  it('数字キーは 1〜9 と 0 で武器 1〜10 を選ぶ', () => {
    expect(DIRECT_WEAPON_SLOTS).toBe(10);
    for (let slot = 1; slot <= 10; slot++) expect(press('type1', `Digit${slot % 10}`).weaponSlot).toBe(slot);
  });

  it('マウス照準は casual で攻撃か特殊を押している間だけ使い、不正な角度は無視する', () => {
    const input = inputOf('casual');
    input.setMouseAim(Number.NaN);
    input.handleMouseButton(0, true);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.casual | InputAction.FIRE });
    input.setMouseAim(1.2);
    expect(input.sampleState()).toMatchObject({
      aimAngle: 1.2,
      actions: BASE.casual | InputAction.FIRE | InputAction.MOUSE_AIM,
    });
    input.handleMouseButton(0, false);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.casual });
    input.handleMouseButton(2, true);
    input.handleMouseButton(1, true);
    expect(input.sampleState().actions).toBe(BASE.casual | InputAction.SPECIAL | InputAction.MOUSE_AIM);
    // プリセットを選び直すと、押したボタンと照準を忘れる
    input.setPreset('casual');
    expect(input.sampleState().actions).toBe(BASE.casual);
    input.handleMouseButton(0, true);
    expect(input.sampleState().actions).toBe(BASE.casual | InputAction.FIRE);
    // type1 で動かしたマウスの照準は、casual にしても残らない
    const tank = inputOf('type1');
    tank.setMouseAim(1.2);
    tank.handleMouseButton(0, true);
    tank.handleWheel(1);
    expect(tank.sampleState().actions).toBe(BASE.type1);
  });

  it('ホイールは下で次・上で前の武器を 1 回だけ選び、0 では何もしない', () => {
    const input = inputOf('casual');
    for (const [delta, action] of [
      [1, InputAction.NEXT_WEAPON],
      [-1, InputAction.PREV_WEAPON],
      [0, 0],
    ]) {
      input.handleWheel(delta);
      expect(input.sampleState().actions).toBe(BASE.casual | action);
      expect(input.sampleState().actions).toBe(BASE.casual);
    }
  });

  it('タッチの照準は離すまで続き、離し撃ちは 1 回だけその角度で撃つ。不正な角度は無視する', () => {
    const input = inputOf('type1');
    input.setTouchAim(Number.POSITIVE_INFINITY);
    input.triggerOneShotAimFire(Number.NaN);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.type1 });
    input.setTouchAim(0.5);
    const aimed = { aimAngle: 0.5, actions: BASE.type1 | InputAction.MOUSE_AIM };
    expect(input.sampleState()).toMatchObject(aimed);
    input.triggerOneShotAction(InputAction.RADIO);
    input.triggerOneShotAimFire(2);
    expect(input.sampleState()).toMatchObject({
      aimAngle: 2,
      actions: BASE.type1 | InputAction.MOUSE_AIM | InputAction.FIRE | InputAction.RADIO,
    });
    expect(input.sampleState()).toMatchObject(aimed);
    input.clearTouchAim();
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.type1 });
  });

  it('照準の下見は、表示中で有効な角度のときだけ角度を持つ', () => {
    const input = inputOf('type1');
    expect(input.getTouchAimPreview()).toEqual({ active: false, angleRad: null });
    for (const [active, angle, expected] of [
      [true, 1, 1],
      [true, Number.NaN, null],
      [true, null, null],
      [true, undefined, null],
      [false, 1, null],
    ] as const) {
      input.setTouchAimPreview(active, angle);
      expect(input.getTouchAimPreview()).toEqual({ active, angleRad: expected });
    }
  });

  it('仮想スティックは 15% の遊びを除いて 0〜1 へ引き伸ばし、向きは保つ', () => {
    const input = inputOf('type1');
    input.setTouchStick(0.3, -0.4);
    const k = (0.5 - 0.15) / 0.85;
    const s = input.sampleState();
    expect(s.moveX).toBeCloseTo(0.6 * k, 12);
    expect(s.moveY).toBeCloseTo(-0.8 * k, 12);
    expect(s.aimAngle).toBeCloseTo(Math.atan2(-0.8, 0.6), 12);
    expect(s.actions).toBe(InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER);
    input.setTouchStick(3, 4);
    expect(input.sampleState().moveX).toBeCloseTo(0.6, 12);
    input.setTouchStick(0, 0.1);
    expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0, actions: BASE.type1 });
    // 縦だけ・横だけでもタッチ操作として扱う
    for (const [x, y] of [
      [0, 1],
      [1, 0],
    ]) {
      input.setTouchStick(x, y);
      expect(input.sampleState().actions).toBe(InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER);
    }
  });

  it('向きは 0.05 を超える移動で変え、それ以下では前の向きを保つ', () => {
    vi.stubGlobal('navigator', { getGamepads: vi.fn().mockReturnValue([]) });
    const input = inputOf('casual');
    input.setTouchStick(0, 0.15 + 0.85 * 0.04);
    expect(input.sampleState().aimAngle).toBe(0);
    input.setTouchStick(0, 0.15 + 0.85 * 0.06);
    expect(input.sampleState().aimAngle).toBeCloseTo(Math.PI / 2, 12);
    input.setTouchStick(-(0.15 + 0.85 * 0.06), 0);
    expect(Math.abs(input.sampleState().aimAngle)).toBeCloseTo(Math.PI, 12);
  });

  it('後進へ切り替えた瞬間に半回転し、同じ指定を繰り返しても回らない。移動中は進む方向の逆を向く', () => {
    const input = inputOf('casual');
    input.setTouchStick(0.6, 0.8);
    const forward = input.sampleState().aimAngle;
    input.setTouchStick(0, 0);
    input.setTouchReverse(true);
    input.setTouchReverse(true);
    const back = input.sampleState();
    expect(Math.cos(back.aimAngle - forward)).toBeCloseTo(-1, 12);
    expect(back.actions).toBe(BASE.casual);
    input.setTouchStick(0.6, 0.8);
    const moving = input.sampleState();
    expect(moving.aimAngle).toBeCloseTo(Math.atan2(-0.8, -0.6), 12);
    expect(moving.actions).toBe(BASE.casual | InputAction.TOUCH_REVERSE);
  });

  it('武器の番号: 10 番までは直接選び、それより後ろは近い回り方で 1 つずつ送る', () => {
    const input = inputOf('type1');
    for (const [target, total] of [
      [0, 1],
      [-1, 5],
      [5, 5],
      [0, 0],
    ]) {
      input.requestWeaponSlot(target, 0, total);
      expect(input.sampleState()).toMatchObject({ weaponSlot: 0, actions: BASE.type1 });
    }
    for (const target of [0, 9]) {
      input.requestWeaponSlot(target, 3, 12);
      expect(input.sampleState().weaponSlot).toBe(target + 1);
      expect(input.sampleState().weaponSlot).toBe(0);
    }
    /**
     * 送られる切替の並び
     * @param current 今の番号
     * @param target 選ぶ番号
     * @param total 総数
     * @returns 切替（次 = 1、前 = -1）の並び
     */
    const steps = (current: number, target: number, total: number) => {
      input.requestWeaponSlot(target, current, total);
      return Array.from({ length: 9 }, () => {
        const { actions } = input.sampleState();
        return Number((actions & InputAction.NEXT_WEAPON) !== 0) - Number((actions & InputAction.PREV_WEAPON) !== 0);
      }).filter((v) => v !== 0);
    };
    expect(steps(9, 11, 14)).toEqual([1, 1]);
    expect(steps(13, 11, 14)).toEqual([-1, -1]);
    expect(steps(1, 12, 14)).toEqual([-1, -1, -1]);
    // 同じ距離なら次へ送る
    expect(steps(3, 10, 14)).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it('ゲームパッドは遊びを除いたスティックとボタンを読み、切断や非対応では何もしない', () => {
    const buttons = Array.from({ length: 8 }, () => ({ pressed: false }));
    const pad = { axes: [0, 0], buttons };
    const getGamepads = vi.fn().mockReturnValue([pad]);
    vi.stubGlobal('navigator', { getGamepads });
    const input = inputOf('type1');
    for (const [axes, x, y] of [
      [[0.15, 0], 0, 0],
      [[0.12, 0.1], 0.12, 0.1],
      [[0, -0.5], 0, -0.5],
      [[0.5], 0.5, 0],
      [[], 0, 0],
    ] as const) {
      pad.axes = [...axes];
      expect(input.sampleState()).toMatchObject({ moveX: x, moveY: y });
    }
    for (const [i, action] of [
      InputAction.JUMP_HANDBRAKE,
      InputAction.BACK_PEDAL | InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE,
      0,
      InputAction.ENTER_EXIT,
      InputAction.PREV_WEAPON,
      InputAction.NEXT_WEAPON,
      InputAction.SPECIAL,
      InputAction.FIRE,
    ].entries()) {
      buttons[i].pressed = true;
      expect(input.sampleState().actions).toBe(BASE.type1 | action);
      buttons[i].pressed = false;
    }
    pad.buttons = [];
    expect(input.sampleState().actions).toBe(BASE.type1);
    // キーとスティックの合計は 1 を超えない
    pad.axes = [0.9, -0.9];
    input.handleKeyDown('KeyD');
    input.handleKeyDown('KeyW');
    expect(input.sampleState()).toMatchObject({ moveX: 1, moveY: -1 });
    input.clearAll();
    getGamepads.mockReturnValue([null]);
    expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0 });
    for (const nav of [undefined, {}]) {
      vi.stubGlobal('navigator', nav);
      expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0 });
    }
  });

  it('全消去で、押していたもの・予約したもの・後進をすべて捨てる', () => {
    const input = inputOf('casual');
    input.handleKeyDown('KeyR');
    input.setTouchStick(1, 0);
    input.setTouchReverse(true);
    input.setTouchAction(InputAction.JUMP_HANDBRAKE, true);
    input.triggerOneShotAction(InputAction.SPECIAL);
    input.requestWeaponSlot(11, 9, 14);
    input.requestWeaponSlot(1, 9, 14);
    input.handleMouseButton(0, true);
    input.setTouchAim(1);
    input.setTouchAimPreview(true, 1);
    input.triggerOneShotAimFire(2);
    input.clearAll();
    for (let i = 0; i < 2; i++) {
      expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0, actions: BASE.casual, weaponSlot: 0 });
    }
    expect(input.getTouchAimPreview()).toEqual({ active: false, angleRad: null });
    input.setTouchStick(1, 0);
    expect(input.sampleState().actions).toBe(BASE.casual);
  });

  it('押し続ける操作は、離した操作だけをやめる', () => {
    const input = inputOf('type1');
    input.setTouchAction(InputAction.FIRE, true);
    input.setTouchAction(InputAction.RADIO, true);
    input.setTouchAction(InputAction.FIRE, false);
    input.setTouchAction(InputAction.SPECIAL, false);
    expect(input.sampleState().actions).toBe(BASE.type1 | InputAction.RADIO);
    input.handleKeyDown('KeyJ');
    input.handleKeyUp('KeyJ');
    expect(input.sampleState()).toMatchObject({ seq: 2, actions: BASE.type1 | InputAction.RADIO });
  });
});
