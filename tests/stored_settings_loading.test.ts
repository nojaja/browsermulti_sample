// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_NIGHT_TUNING } from '../src/domain/vfx/nightTuning';
import { buildNightTuningFieldsHtml } from '../src/game-app/app/NightTuningSettings';
import { MOBILE_BASE_ZOOM, StorageService } from '../src/game-app/app/StorageService';

describe('保存した設定', () => {
  beforeEach(() => localStorage.clear());

  it.each([
    [MOBILE_BASE_ZOOM.min, MOBILE_BASE_ZOOM.min],
    [MOBILE_BASE_ZOOM.max, MOBILE_BASE_ZOOM.max],
    [1.5, 1.5],
    [0.29, 1],
    [3.01, 1],
    ['2', 1],
    [undefined, 1],
  ])('基礎ズーム %s は %s として読む', (saved, expected) => {
    localStorage.setItem('urban25d_v1_settings', JSON.stringify({ mobileBaseZoom: saved }));
    expect(new StorageService().loadSettings().mobileBaseZoom).toBe(expected);
  });

  it('0 点の試合ではハイスコアを作らない', () => {
    expect(new StorageService().recordMatchResult('shibuya', 0, 1)).toEqual({
      totalMatches: 1,
      totalKills: 1,
      highScores: {},
    });
  });

  it('夜の見え方の欄は 5 項目の見出しを決まった文言で出し、余分な文字を挟まない', () => {
    const root = document.createElement('div');
    root.innerHTML = buildNightTuningFieldsHtml(DEFAULT_NIGHT_TUNING);
    const lines = (root.textContent ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    expect(lines).toEqual([
      '🌙 夜の見え方（夜・夕方の画面を見ながら調整）',
      '窓明かりのこぼれ光 (100%)',
      '店舗の 1 階の明かり (100%)',
      '夜の環境光（月明かり・空の照り返し） (100%)',
      '夜の色調と露出（暗部を持ち上げる） (100%)',
      '夜の霧の色（明るい紺） (100%)',
    ]);
  });
});
