// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_NIGHT_TUNING, type NightTuning } from '../../../src/domain/vfx/nightTuning';
import {
  buildKeyControlsHelpHtml,
  buildMaxGuestOptionsHtml,
  buildSettingsHtml,
  buildStartTimeOptionsHtml,
  copyWithFeedback,
  type ResultScreenContext,
  renderCreditsScreen,
  renderResultScreen,
  renderSettingsScreen,
  type SettingsScreenContext,
  selectedAttr,
} from '../../../src/game-app/app/screens/SettingsAndResultScreens';
import type { GameSettings } from '../../../src/game-app/app/StorageService';
import { START_TIME_LABELS, START_TIME_OPTIONS } from '../../../src/game-app/net/LobbyState';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * テスト用のユーザー設定を生成する。
 * @param patch 上書き項目
 * @returns UserSettings
 */
function makeUserSettings(patch: Partial<GameSettings> = {}): GameSettings {
  return {
    quality: 'medium',
    masterVolume: 0.8,
    bgmVolume: 0.6,
    seVolume: 0.4,
    joystickSensitivity: 1,
    controlPreset: 'type1',
    touchControlMode: 'plan_a',
    cameraMode: 'classic',
    ...patch,
  };
}

/**
 * テスト用の設定画面コンテキストを生成する。
 * @param settings 初期設定
 * @returns コンテキストとスパイ群
 */
function makeSettingsContext(settings: GameSettings) {
  let saved = { ...settings };
  const saveSettings = vi.fn((next: GameSettings) => {
    saved = next;
  });
  const applyNightTuning = vi.fn();
  const applyRuntimeSettings = vi.fn();
  const onDefaultBack = vi.fn();
  let overlay!: HTMLDivElement;

  const ctx: SettingsScreenContext = {
    storage: {
      loadSettings: vi.fn(() => saved),
      saveSettings,
    } as never,
    createOverlay: vi.fn((html: string) => {
      overlay = document.createElement('div');
      overlay.innerHTML = html;
      document.body.appendChild(overlay);
      return overlay;
    }),
    applyNightTuning,
    applyRuntimeSettings,
    onDefaultBack,
  };

  return {
    ctx,
    /**
     * 作成されたオーバーレイ要素を取得する。
     * @returns オーバーレイ要素
     */
    getOverlay: () => overlay,
    saveSettings,
    applyNightTuning,
    applyRuntimeSettings,
    onDefaultBack,
  };
}

/**
 * テスト用のリザルト画面コンテキストを生成する。
 * @param patch 上書き項目
 * @returns コンテキストとスパイ群
 */
function makeResultContext(patch: Partial<ResultScreenContext> = {}) {
  const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  const p1 = world.addPlayer('p1', 'Host', false);
  p1.score = 1500;
  p1.kills = 3;
  p1.deaths = 1;
  const p2 = world.addPlayer('p2', 'Guest', false);
  p2.score = 500;
  p2.kills = 1;
  p2.deaths = 3;
  world.rules.combatants.splice(
    0,
    world.rules.combatants.length,
    { id: 'p1', name: 'Host', isBot: false, kills: 3, deaths: 1, score: 1500, tagTimeSec: 0, isTagTarget: false },
    { id: 'p2', name: 'Guest', isBot: false, kills: 1, deaths: 3, score: 500, tagTimeSec: 0, isTagTarget: false },
  );
  world.rules.killsMatrix.p1 = { p2: 3 };
  world.rules.killsMatrix.p2 = { p1: 1 };

  let overlay!: HTMLDivElement;
  const recordMatchResult = vi.fn();
  const clearResultAutoTimer = vi.fn();
  const setResultAutoTimerId = vi.fn();
  const returnGuestToLobbyScreen = vi.fn();
  const leaveAndReturnToTitle = vi.fn();
  const showLobbyScreen = vi.fn();
  const startMatchAsHost = vi.fn();
  const showTitleScreen = vi.fn();

  const ctx: ResultScreenContext = {
    world,
    localPlayerId: 'p1',
    storage: { recordMatchResult } as never,
    isGuest: false,
    isMultiplayerHost: false,
    hostSessions: [],
    lastMatchConfig: null,
    activeMatchConfig: null,
    lastBotCount: 2,
    lastHostSpectator: false,
    createOverlay: vi.fn((html: string) => {
      overlay = document.createElement('div');
      overlay.innerHTML = html;
      document.body.appendChild(overlay);
      return overlay;
    }),
    clearResultAutoTimer,
    setResultAutoTimerId,
    returnGuestToLobbyScreen,
    leaveAndReturnToTitle,
    showLobbyScreen,
    startMatchAsHost,
    showTitleScreen,
    ...patch,
  };

  return {
    ctx,
    /**
     * 作成されたオーバーレイ要素を取得する。
     * @returns オーバーレイ要素
     */
    getOverlay: () => overlay,
    recordMatchResult,
    clearResultAutoTimer,
    setResultAutoTimerId,
    returnGuestToLobbyScreen,
    leaveAndReturnToTitle,
    showLobbyScreen,
    startMatchAsHost,
    showTitleScreen,
  };
}

const MUTANT_MARKER = 'Stryker was here!';
const SEL_BTN_LOBBY = '#btn-lobby';
const SEL_BTN_QUIT = '#btn-quit';

describe('SettingsAndResultScreens 単体テスト', () => {
  const originalMaxTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints');

  beforeEach(() => {
    document.body.innerHTML = '';
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
    if (originalMaxTouchPoints) {
      Object.defineProperty(navigator, 'maxTouchPoints', originalMaxTouchPoints);
    }
  });

  describe('HTML ヘルパー関数', () => {
    it('selectedAttr は真のとき selected、偽のとき空文字を返す', () => {
      expect(selectedAttr(true)).toBe('selected');
      expect(selectedAttr(false)).toBe('');
    });

    it('buildMaxGuestOptionsHtml は 1〜7名の option を生成し指定値を選択状態にする', () => {
      const container = document.createElement('select');
      container.innerHTML = buildMaxGuestOptionsHtml(4);
      const options = Array.from(container.querySelectorAll('option'));
      expect(options).toHaveLength(7);
      expect(options.map((o) => o.value)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
      expect(options.map((o) => o.textContent)).toEqual(['1名', '2名', '3名', '4名', '5名', '6名', '7名']);
      expect(options.filter((o) => o.hasAttribute('selected')).map((o) => o.value)).toEqual(['4']);
    });

    it('buildStartTimeOptionsHtml は全開始時間オプションを生成し指定値を選択状態にする', () => {
      const container = document.createElement('select');
      container.innerHTML = buildStartTimeOptionsHtml('morning');
      const options = Array.from(container.querySelectorAll('option'));
      expect(options.map((o) => o.value)).toEqual([...START_TIME_OPTIONS]);
      expect(options.map((o) => o.textContent)).toEqual(START_TIME_OPTIONS.map((v) => START_TIME_LABELS[v]));
      expect(container.value).toBe('morning');
    });

    it('buildKeyControlsHelpHtml は PC / タッチ端末に応じてタイトルと操作・アイテムガイドを生成する', () => {
      const pcHtml = buildKeyControlsHelpHtml('type1', 'plan_a');
      expect(pcHtml).toContain('⌨ キー操作ガイド');
      expect(pcHtml).toContain('🎒 マップ設置アイテム');
      expect(pcHtml).toContain('<img src=');
      // 操作行・アイテム行は区切り文字なしで連結される
      expect(pcHtml).not.toContain(MUTANT_MARKER);
      expect(pcHtml).toContain('</span></div><div class="controls-help-item">');
      expect(pcHtml).toContain('</div></div></div><div class="controls-help-pickup">');

      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 2 });
      const touchHtml = buildKeyControlsHelpHtml('casual', 'plan_b');
      expect(touchHtml).toContain('📱 タッチ操作ガイド');
    });
  });

  describe('copyWithFeedback', () => {
    it('clipboard.writeText 成功時にラベルを更新し、1500ms 後に元のラベル（null時はコピー）へ戻す', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

      const btn = document.createElement('button');
      let currentLabel: string | null = null;
      Object.defineProperty(btn, 'textContent', {
        configurable: true,
        /**
         * ラベル取得モック。
         * @returns 現在のラベル
         */
        get: () => currentLabel,
        /**
         * ラベル設定モック。
         * @param v 新しいラベル
         */
        set: (v: string | null) => {
          currentLabel = v;
        },
      });
      await copyWithFeedback('ROOM99', btn);

      expect(writeText).toHaveBeenCalledWith('ROOM99');
      expect(btn.textContent).toBe('✅ コピー済み');

      vi.advanceTimersByTime(1499);
      expect(btn.textContent).toBe('✅ コピー済み');
      vi.advanceTimersByTime(1);
      expect(btn.textContent).toBe('コピー');
    });

    it('clipboard 未対応時は inputEl を選択して execCommand(copy) にフォールバックする', async () => {
      vi.useFakeTimers();
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      const execSpy = vi.fn().mockReturnValue(true);
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execSpy });

      const btn = document.createElement('button');
      btn.textContent = 'IDコピー';
      const input = document.createElement('input');
      const focusSpy = vi.spyOn(input, 'focus');
      const selectSpy = vi.spyOn(input, 'select');

      await copyWithFeedback('ABC', btn, input);

      expect(focusSpy).toHaveBeenCalled();
      expect(selectSpy).toHaveBeenCalled();
      expect(execSpy).toHaveBeenCalledWith('copy');
      expect(btn.textContent).toBe('✅ コピー済み');
      vi.advanceTimersByTime(1500);
      expect(btn.textContent).toBe('IDコピー');
    });

    it('clipboard.writeText が失敗した場合も catch 経由で inputEl にフォールバックする', async () => {
      vi.useFakeTimers();
      const writeText = vi.fn().mockRejectedValue(new Error('denied'));
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
      const execSpy = vi.fn().mockReturnValue(true);
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execSpy });

      const btn = document.createElement('button');
      btn.textContent = 'コピー';
      const input = document.createElement('textarea');
      const focusSpy = vi.spyOn(input, 'focus');
      const selectSpy = vi.spyOn(input, 'select');

      await copyWithFeedback('XYZ', btn, input);

      expect(focusSpy).toHaveBeenCalled();
      expect(selectSpy).toHaveBeenCalled();
      expect(execSpy).toHaveBeenCalledWith('copy');
      expect(btn.textContent).toBe('✅ コピー済み');
    });

    it('clipboard 未対応かつ inputEl なしの場合はコピーできないためラベルを変更しない', async () => {
      vi.useFakeTimers();
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      const execSpy = vi.fn().mockReturnValue(true);
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execSpy });

      const btn = document.createElement('button');
      btn.textContent = '招待URLコピー';

      await copyWithFeedback('https://example.com/?room=1', btn);

      expect(execSpy).not.toHaveBeenCalled();
      expect(btn.textContent).toBe('招待URLコピー');
      vi.advanceTimersByTime(1500);
      expect(btn.textContent).toBe('招待URLコピー');
    });

    it('execCommand(copy) が false を返した場合はコピー済み表示にしない', async () => {
      vi.useFakeTimers();
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {} });
      const execSpy = vi.fn().mockReturnValue(false);
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execSpy });

      const btn = document.createElement('button');
      btn.textContent = 'コピー';
      const input = document.createElement('input');

      await copyWithFeedback('ABC', btn, input);

      expect(execSpy).toHaveBeenCalledWith('copy');
      expect(btn.textContent).toBe('コピー');
    });
  });

  describe('renderCreditsScreen', () => {
    /**
     * fetch の応答を差し替えてクレジット画面を開く。
     * @param response fetch が返す応答
     * @returns 画面要素と戻るコールバック
     */
    async function openCredits(response: unknown) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
      const overlay = document.createElement('div');
      const onBack = vi.fn();
      await renderCreditsScreen((html) => {
        overlay.innerHTML = html;
        return overlay;
      }, onBack);
      return { overlay, onBack };
    }

    /**
     * クレジット 1 件を作る。
     * @param category 台帳カテゴリ
     * @param sourceName 出典名
     * @param sourceUrl 出典 URL
     * @returns クレジット
     */
    const credit = (category: string, sourceName: string, sourceUrl = '-') => ({
      assetPath: `assets/${sourceName}`,
      category,
      sourceName,
      sourceUrl,
      author: 'Tester',
      licenseType: 'CC0',
      attributionRequired: false,
      notes: `${sourceName} note`,
    });

    it('読み込めないときは理由を画面に表示し、戻るボタンで onBack を呼ぶ', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { overlay, onBack } = await openCredits({ ok: false, status: 404 });
      expect(overlay.querySelector('#credits-list')?.textContent).toContain('HTTP 404');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      (overlay.querySelector('#btn-back') as HTMLButtonElement).click();
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('credits.json を BGM・SE・ライブラリ・その他の順に表示し、同じ出典は 1 件にまとめる', async () => {
      const { overlay, onBack } = await openCredits({
        ok: true,
        json: vi
          .fn()
          .mockResolvedValue([
            credit('vehicle', 'TestCar'),
            credit('library', 'TestLib'),
            credit('se', 'TestSE'),
            credit('se', 'TestSE'),
            credit('bgm', 'Test<BGM>', 'https://example.com/bgm'),
          ]),
      });
      expect(fetch).toHaveBeenCalledWith('./assets/credits.json');
      expect([...overlay.querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
        '🎵 BGM',
        '🔊 効果音（SE）',
        '📦 ライブラリ',
        '🎨 グラフィックほか',
      ]);
      expect([...overlay.querySelectorAll('strong')].map((e) => e.textContent)).toEqual([
        'Test<BGM>',
        'TestSE',
        'TestLib',
        'TestCar',
      ]);
      const text = overlay.textContent ?? '';
      expect(text).toContain('(CC0) — Tester');
      expect(text).toContain('TestSE note ほか1件');
      expect(text).not.toContain('TestLib note ほか');
      expect([...overlay.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
        'https://example.com/bgm',
      ]);
      expect(overlay.innerHTML).not.toContain(MUTANT_MARKER);
      (overlay.querySelector('#btn-back') as HTMLButtonElement).click();
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('マップデータのクレジット', () => {
    it('マップの見出しに出典とダウンロードのリンクを表示し、マップ以外の項目には付けない', async () => {
      const entry = {
        assetPath: 'maps/v4/fixture.tar.gz',
        category: 'map',
        sourceName: 'OpenStreetMap',
        sourceUrl: 'https://www.openstreetmap.org/copyright',
        author: 'OSM contributors',
        licenseType: 'ODbL 1.0',
        attributionRequired: true,
        notes: 'fixture',
      };
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          /**
           * クレジットの一覧を返す
           * @returns 一覧
           */
          json: () =>
            Promise.resolve([entry, { ...entry, category: 'vehicle' }, { ...entry, assetPath: 'javascript:1' }]),
        }),
      );
      const overlay = document.createElement('div');
      await renderCreditsScreen((html) => {
        overlay.innerHTML = html;
        return overlay;
      }, vi.fn());
      expect(overlay.querySelector('h3')?.textContent).toBe('🗺️ マップデータ');
      const links = [...overlay.querySelectorAll('a[download]')];
      expect(links.map((a) => a.getAttribute('href'))).toEqual(['./maps/v4/fixture.tar.gz']);
      expect(links[0].textContent).toContain('ダウンロード');
    });
  });

  describe('buildSettingsHtml / renderSettingsScreen', () => {
    it.each<
      [
        GameSettings['quality'],
        GameSettings['controlPreset'],
        GameSettings['touchControlMode'],
        GameSettings['cameraMode'],
      ]
    >([
      ['low', 'type1', 'plan_a', 'classic'],
      ['medium', 'casual', 'plan_b', 'aerial'],
      ['high', 'type1', 'plan_d', 'classic'],
      ['low', 'casual', 'plan_e', 'aerial'],
    ])(
      'buildSettingsHtml は %s / %s / %s / %s を正しく選択表示する',
      (quality, controlPreset, touchControlMode, cameraMode) => {
        const wrap = document.createElement('div');
        wrap.innerHTML = buildSettingsHtml(
          makeUserSettings({
            quality,
            controlPreset,
            touchControlMode,
            cameraMode,
            masterVolume: 0.75,
            bgmVolume: 0.5,
            seVolume: 0.25,
          }),
        );
        /**
         * 指定セレクト要素の選択済み option value 一覧を返す。
         * @param sel セレクタ
         * @returns value 配列
         */
        const selectedOf = (sel: string) =>
          Array.from(wrap.querySelectorAll(`${sel} option`))
            .filter((o) => o.hasAttribute('selected'))
            .map((o) => (o as HTMLOptionElement).value);
        expect(selectedOf('#sel-qual')).toEqual([quality]);
        expect(selectedOf('#sel-ctrl')).toEqual([controlPreset]);
        expect(selectedOf('#sel-touch')).toEqual([touchControlMode]);
        expect(selectedOf('#sel-cam')).toEqual([cameraMode]);
        expect(wrap.querySelector('#lbl-master-vol')?.textContent).toBe('マスター音量 (75%)');
        expect(wrap.querySelector('#lbl-bgm-vol')?.textContent).toBe('BGM / ラジオ音量 (50%)');
        expect(wrap.querySelector('#lbl-se-vol')?.textContent).toBe('SE（効果音）音量 (25%)');
      },
    );

    it('夜の見え方は既定で表示せず、保存済みの調整値は設定を保存しても維持する', () => {
      const nightTuning: NightTuning = { ...DEFAULT_NIGHT_TUNING, ambient: 1.2 };
      const { ctx, getOverlay, saveSettings } = makeSettingsContext(makeUserSettings({ nightTuning }));
      renderSettingsScreen(ctx);
      expect(getOverlay().querySelector('[id^="inp-night-"]')).toBeNull();
      expect(getOverlay().textContent).not.toContain('夜の見え方');
      (getOverlay().querySelector('#btn-save') as HTMLButtonElement).click();
      expect(saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ nightTuning }));
    });

    it('renderSettingsScreen は音量・夜調整・セレクト変更を即時保存し、保存ボタンで戻る先を呼ぶ', () => {
      const customNight: NightTuning = { ...DEFAULT_NIGHT_TUNING, ambient: 1.2 };
      const { ctx, getOverlay, saveSettings, applyNightTuning, applyRuntimeSettings, onDefaultBack } =
        makeSettingsContext(makeUserSettings({ nightTuning: customNight }));

      renderSettingsScreen({ ...ctx, showNightTuning: true });
      const ov = getOverlay();

      /**
       * レンジ入力の値を変更して input イベントを発火する。
       * @param id 要素セレクタ
       * @param val 設定値
       */
      const setRange = (id: string, val: string) => {
        const el = ov.querySelector(id) as HTMLInputElement;
        el.value = val;
        el.dispatchEvent(new Event('input'));
      };
      setRange('#inp-vol', '0.5');
      expect(ov.querySelector('#lbl-master-vol')?.textContent).toBe('マスター音量 (50%)');
      expect(saveSettings).toHaveBeenCalledTimes(1);
      expect(applyRuntimeSettings).toHaveBeenLastCalledWith(expect.objectContaining({ masterVolume: 0.5 }));
      setRange('#inp-bgm-vol', '0.3');
      expect(ov.querySelector('#lbl-bgm-vol')?.textContent).toBe('BGM / ラジオ音量 (30%)');
      setRange('#inp-se-vol', '0.9');
      expect(ov.querySelector('#lbl-se-vol')?.textContent).toBe('SE（効果音）音量 (90%)');
      setRange('#inp-night-ambient', '1.5');
      expect(applyNightTuning).toHaveBeenCalledWith(expect.objectContaining({ ambient: 1.5 }));
      expect(saveSettings).toHaveBeenCalledTimes(4);
      expect(applyRuntimeSettings).toHaveBeenLastCalledWith(expect.objectContaining({ seVolume: 0.9 }));

      const selQual = ov.querySelector('#sel-qual') as HTMLSelectElement;
      selQual.value = 'high';
      selQual.dispatchEvent(new Event('change'));
      expect(saveSettings).toHaveBeenCalled();
      expect(applyRuntimeSettings).toHaveBeenLastCalledWith(
        expect.objectContaining({ quality: 'high', masterVolume: 0.5, bgmVolume: 0.3, seVolume: 0.9 }),
      );

      (ov.querySelector('#btn-save') as HTMLButtonElement).click();
      expect(onDefaultBack).toHaveBeenCalledTimes(1);

      const onCustomBack = vi.fn();
      renderSettingsScreen(ctx, onCustomBack);
      (getOverlay().querySelector('#btn-save') as HTMLButtonElement).click();
      expect(onCustomBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('renderResultScreen', () => {
    it('ゲスト表示時はロビー戻り・タイトル戻りを接続し、ホストフラグが true でもカウントダウンを出さない', () => {
      const { ctx, getOverlay, returnGuestToLobbyScreen, leaveAndReturnToTitle, setResultAutoTimerId } =
        makeResultContext({ isGuest: true, isMultiplayerHost: true });

      renderResultScreen(ctx);
      const ov = getOverlay();

      expect(setResultAutoTimerId).not.toHaveBeenCalled();
      expect(ov.querySelector('#result-auto-countdown')).toBeNull();
      expect(ov.querySelector('tbody')?.textContent).toContain('$1,500');

      (ov.querySelector(SEL_BTN_LOBBY) as HTMLButtonElement).click();
      expect(returnGuestToLobbyScreen).toHaveBeenCalledTimes(1);

      (ov.querySelector(SEL_BTN_QUIT) as HTMLButtonElement).click();
      expect(leaveAndReturnToTitle).toHaveBeenCalledTimes(1);
    });

    it('マルチプレイホスト時は 60 秒カウントダウン後に再戦し、ロビー/終了ボタンで open セッションのみへ通知する', () => {
      vi.useFakeTimers();
      const openSend = vi.fn();
      const closedSend = vi.fn();
      const matchCfg = {
        mapId: 'shibuya',
        mode: 'points',
        timeLimitSec: 180,
        copsEnabled: true,
        maxWantedLevel: 3,
        targetValue: 10000,
      } as const;
      const {
        ctx,
        getOverlay,
        clearResultAutoTimer,
        setResultAutoTimerId,
        showLobbyScreen,
        startMatchAsHost,
        showTitleScreen,
      } = makeResultContext({
        isGuest: false,
        isMultiplayerHost: true,
        activeMatchConfig: matchCfg,
        lastBotCount: 3,
        lastHostSpectator: true,
        hostSessions: [
          { session: { eventChannel: { readyState: 'open', send: openSend } } as never },
          { session: { eventChannel: { readyState: 'closed', send: closedSend } } as never },
        ],
      });

      renderResultScreen(ctx);
      const ov = getOverlay();

      expect(setResultAutoTimerId).toHaveBeenCalledTimes(1);
      const countdown = ov.querySelector('#result-auto-countdown') as HTMLDivElement;
      expect(countdown.textContent).toBe('60秒後に自動的に「もう一度遊ぶ」を開始します');
      expect(ov.innerHTML).not.toContain(MUTANT_MARKER);
      const tables = ov.querySelectorAll('table.result-table');
      const killsRows = Array.from(tables[1].querySelectorAll('tbody tr'));
      expect(killsRows).toHaveLength(2);
      expect(Array.from(killsRows[0].querySelectorAll('td')).map((td) => td.textContent)).toEqual(['Host', '0', '3']);
      expect(Array.from(killsRows[1].querySelectorAll('td')).map((td) => td.textContent)).toEqual(['Guest', '1', '0']);

      vi.advanceTimersByTime(1000);
      expect(countdown.textContent).toBe('59秒後に自動的に「もう一度遊ぶ」を開始します');

      vi.advanceTimersByTime(59_000);
      expect(clearResultAutoTimer).toHaveBeenCalled();
      expect(startMatchAsHost).toHaveBeenCalledWith(matchCfg, 3, true);

      clearResultAutoTimer.mockClear();
      (ov.querySelector(SEL_BTN_LOBBY) as HTMLButtonElement).click();
      expect(clearResultAutoTimer).toHaveBeenCalledTimes(1);
      expect(openSend).toHaveBeenCalledWith(JSON.stringify({ type: 'return_to_lobby' }));
      expect(closedSend).not.toHaveBeenCalled();
      expect(showLobbyScreen).toHaveBeenCalledWith(true);

      clearResultAutoTimer.mockClear();
      (ov.querySelector(SEL_BTN_QUIT) as HTMLButtonElement).click();
      expect(clearResultAutoTimer).toHaveBeenCalledTimes(1);
      expect(openSend).toHaveBeenCalledWith(JSON.stringify({ type: 'host_ended_game' }));
      expect(showTitleScreen).toHaveBeenCalledTimes(1);
    });

    it('ソロ時は再戦設定がなければロビー画面へ戻り、終了時にホスト通知を送らない', () => {
      const openSend = vi.fn();
      const {
        ctx,
        getOverlay,
        clearResultAutoTimer,
        showLobbyScreen,
        showTitleScreen,
        startMatchAsHost,
        recordMatchResult,
      } = makeResultContext({
        isGuest: false,
        isMultiplayerHost: false,
        lastMatchConfig: null,
        activeMatchConfig: null,
        hostSessions: [{ session: { eventChannel: { readyState: 'open', send: openSend } } as never }],
      });

      renderResultScreen(ctx);
      const ov = getOverlay();

      expect(recordMatchResult).toHaveBeenCalledTimes(1);
      expect(recordMatchResult).toHaveBeenCalledWith(ctx.world.map.id, 1500, 3);

      (ov.querySelector('#btn-again') as HTMLButtonElement).click();
      expect(clearResultAutoTimer).toHaveBeenCalled();
      expect(startMatchAsHost).not.toHaveBeenCalled();
      expect(showLobbyScreen).toHaveBeenCalledWith(false);

      (ov.querySelector(SEL_BTN_QUIT) as HTMLButtonElement).click();
      expect(openSend).not.toHaveBeenCalled();
      expect(showTitleScreen).toHaveBeenCalledTimes(1);
    });

    it('リプレイ再生時は戦績を記録せず、タイトル戻りボタンだけを接続して自動タイマーを設定しない', () => {
      const { ctx, getOverlay, recordMatchResult, setResultAutoTimerId, showTitleScreen } = makeResultContext({
        isReplay: true,
        isMultiplayerHost: true,
      });

      renderResultScreen(ctx);
      const ov = getOverlay();

      expect(recordMatchResult).not.toHaveBeenCalled();
      expect(setResultAutoTimerId).not.toHaveBeenCalled();
      expect(ov.querySelector('#btn-again')).toBeNull();
      expect(ov.querySelector(SEL_BTN_LOBBY)).toBeNull();

      (ov.querySelector(SEL_BTN_QUIT) as HTMLButtonElement).click();
      expect(showTitleScreen).toHaveBeenCalledTimes(1);
    });
  });
});
