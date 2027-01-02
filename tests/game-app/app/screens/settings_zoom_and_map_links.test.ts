// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildKeyControlsHelpHtml,
  buildSettingsHtml,
  renderCreditsScreen,
  renderSettingsScreen,
  type SettingsScreenContext,
} from '../../../../src/game-app/app/screens/SettingsAndResultScreens';
import type { GameSettings } from '../../../../src/game-app/app/StorageService';

const SETTINGS: GameSettings = {
  quality: 'medium',
  masterVolume: 0.8,
  bgmVolume: 0.6,
  seVolume: 0.4,
  joystickSensitivity: 1,
  controlPreset: 'type1',
  touchControlMode: 'plan_a',
  cameraMode: 'classic',
};
const SEL_ZOOM = '#inp-base-zoom';
const SEL_ZOOM_LABEL = '#lbl-base-zoom';

/**
 * 設定画面を開く
 * @param settings 保存済みの設定
 * @param showMobileBaseZoom 基礎ズームを表示するか
 * @returns 画面と、設定を保存する関数の記録
 */
function openSettings(settings: GameSettings, showMobileBaseZoom: boolean) {
  const overlay = document.createElement('div');
  const saveSettings = vi.fn();
  renderSettingsScreen({
    storage: { loadSettings: vi.fn(() => settings), saveSettings },
    createOverlay: vi.fn((html: string) => {
      overlay.innerHTML = html;
      return overlay;
    }),
    applyNightTuning: vi.fn(),
    applyRuntimeSettings: vi.fn(),
    onDefaultBack: vi.fn(),
    showMobileBaseZoom,
  } as unknown as SettingsScreenContext);
  return { overlay, saveSettings };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('基礎ズームのスライダー', () => {
  it.each([
    [0.3, -200, '30%'],
    [0.65, -100, '65%'],
    [1, 0, '100%'],
    [2, 100, '200%'],
    [3, 200, '300%'],
  ])('保存済みの倍率 %f は、標準の 1 倍を中央にした位置 %i に表示する', (mobileBaseZoom, position, percent) => {
    const wrap = document.createElement('div');
    wrap.innerHTML = buildSettingsHtml({ ...SETTINGS, mobileBaseZoom }, true);
    const input = wrap.querySelector<HTMLInputElement>(SEL_ZOOM);
    expect(Number(input?.getAttribute('value'))).toBe(position);
    expect(input?.getAttribute('aria-valuetext')).toBe(percent);
    expect(wrap.querySelector(SEL_ZOOM_LABEL)?.textContent).toBe(`基礎ズーム (${percent})`);
  });

  it('動かした位置の倍率を、ラベルと保存する設定に反映する', () => {
    const { overlay, saveSettings } = openSettings({ ...SETTINGS, mobileBaseZoom: 1 }, true);
    const input = overlay.querySelector<HTMLInputElement>(SEL_ZOOM)!;
    input.value = '-100';
    input.dispatchEvent(new Event('input'));
    expect(overlay.querySelector(SEL_ZOOM_LABEL)?.textContent).toBe('基礎ズーム (65%)');
    expect(input.getAttribute('aria-valuetext')).toBe('65%');
    expect(saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ mobileBaseZoom: 0.65 }));
  });

  it('基礎ズームを表示しない端末で保存しても、保存済みの倍率を消さない', () => {
    const { overlay, saveSettings } = openSettings({ ...SETTINGS, mobileBaseZoom: 1.7 }, false);
    expect(overlay.querySelector(SEL_ZOOM)).toBeNull();
    (overlay.querySelector('#btn-save') as HTMLButtonElement).click();
    expect(saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ mobileBaseZoom: 1.7 }));
  });
});

/**
 * 要素の直下にある、空白以外の文字
 * @param el 要素
 * @returns 文字の一覧
 */
function directText(el: Element): string[] {
  return [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).flatMap((n) => n.textContent?.trim() || []);
}

describe('端末に合わせた表示', () => {
  it.each([
    [0, 3],
    [2, 2],
  ])('コントローラの操作ガイドは PC だけに出す（同時タッチ数 %i なら見出しは %i 個）', (maxTouchPoints, titles) => {
    vi.stubGlobal('navigator', { maxTouchPoints });
    const wrap = document.createElement('div');
    wrap.innerHTML = buildKeyControlsHelpHtml('type1', 'plan_a');
    expect(wrap.querySelectorAll('.controls-help-title')).toHaveLength(titles);
    expect(wrap.textContent?.includes('コントローラ操作ガイド')).toBe(maxTouchPoints === 0);
    // 案内を出さない所に、余計な文字を残さない
    expect(directText(wrap.children[0])).toEqual([]);
  });

  it('基礎ズームと夜の見え方を出さないとき、設定画面に余計な文字を残さない', () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = buildSettingsHtml(SETTINGS, false, false);
    const containers = [wrap, ...wrap.querySelectorAll('div')];
    expect(containers.flatMap(directText)).toEqual([]);
  });
});

describe('マップデータのダウンロードリンク', () => {
  it.each([
    ['maps/v4/tokyo.tar.gz', 'map', './maps/v4/tokyo.tar.gz'],
    ['maps/v4/tokyo.tar.gz', 'se', undefined],
    ['../maps/v4/tokyo.tar.gz', 'map', undefined],
    ['maps/v4/tokyo.tar.gz/../../index.html', 'map', undefined],
    ['maps/v4/a/b.tar.gz', 'map', undefined],
  ])('%s（種類 %s）のリンク先は %s', async (assetPath, category, expected) => {
    const entry = {
      assetPath,
      category,
      sourceName: 'Source',
      sourceUrl: '-',
      author: 'Author',
      licenseType: 'CC0',
      attributionRequired: false,
      notes: '',
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue([entry]) }));
    const overlay = document.createElement('div');
    await renderCreditsScreen((html) => {
      overlay.innerHTML = html;
      return overlay;
    }, vi.fn());
    expect(overlay.querySelector('strong')?.textContent).toBe('Source');
    expect(overlay.querySelector('a')?.getAttribute('href')).toBe(expected);
  });
});
