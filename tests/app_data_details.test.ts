// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_NIGHT_TUNING } from '../src/domain/vfx/nightTuning';
import {
  type AssetManifestEntry,
  groupCredits,
  parseAssetsManifest,
  validateManifest,
} from '../src/game-app/app/AssetManifest';
import { type ActorVehicle, createCrowActorSource, type CrowActorWorld } from '../src/game-app/app/CrowActorSource';
import { buildNightTuningFieldsHtml } from '../src/game-app/app/NightTuningSettings';
import { MOBILE_BASE_ZOOM, StorageService } from '../src/game-app/app/StorageService';

const HEADER = 'asset_path,category,source,url,author,license,attribution,modification,notes';

/**
 * 台帳の 1 件
 * @param patch 上書き
 * @returns 台帳の項目
 */
function entry(patch: Partial<AssetManifestEntry>): AssetManifestEntry {
  return {
    assetPath: 'a.png',
    category: 'bgm',
    sourceName: 'src',
    sourceUrl: 'url',
    author: 'me',
    licenseType: 'CC0',
    attributionRequired: false,
    modificationAllowed: true,
    notes: '',
    ...patch,
  };
}

describe('アセット台帳', () => {
  it('空行と前後の空白を除いて読み、項目が足りない行は飛ばし、備考のカンマは残す', () => {
    const csv = [
      '',
      `  ${HEADER}  `,
      '   ',
      ' a.png , se , S , U , A , CC-BY , TRUE , False , x , y ',
      'b.png,se,S,U,A,CC0,no,true',
      'c.png,bgm,S,U,A,CC0,false,True,',
      '',
    ].join('\r\n');
    expect(parseAssetsManifest(csv)).toEqual([
      {
        assetPath: 'a.png',
        category: 'se',
        sourceName: 'S',
        sourceUrl: 'U',
        author: 'A',
        licenseType: 'CC-BY',
        attributionRequired: true,
        modificationAllowed: false,
        notes: 'x,y',
      },
      expect.objectContaining({
        assetPath: 'c.png',
        attributionRequired: false,
        modificationAllowed: true,
        notes: '',
      }),
    ]);
    expect(parseAssetsManifest(HEADER)).toEqual([]);
    expect(parseAssetsManifest('')).toEqual([]);
  });

  it('必須項目の欠落と重複を知らせ、帰属表記が要るものを集める', () => {
    const credited = entry({ assetPath: 'c', attributionRequired: true });
    expect(validateManifest([entry({}), credited])).toEqual({ ok: true, errors: [], attributions: [credited] });
    const report = validateManifest([
      entry({ assetPath: '', sourceName: 'パス無し' }),
      entry({ assetPath: 'b', licenseType: '', sourceName: 'ライセンス無し' }),
      entry({ assetPath: 'b' }),
    ]);
    expect(report).toEqual({
      ok: false,
      errors: [
        'Missing required fields in entry: パス無し',
        'Missing required fields in entry: ライセンス無し',
        'Duplicate asset_path: b',
      ],
      attributions: [],
    });
  });

  it('クレジットは見出しの順に分け、出典・URL・作者・ライセンスが同じものだけをまとめる', () => {
    const first = entry({ category: 'se' });
    const others = [{ sourceName: 'x' }, { sourceUrl: 'x' }, { author: 'x' }, { licenseType: 'x' }].map((p) =>
      entry({ category: 'se', ...p }),
    );
    const image = entry({ category: 'sprite' });
    const library = entry({ category: 'library' });
    const bgm = entry({});
    expect(groupCredits([image, library, first, entry({ category: 'se', assetPath: 'z' }), ...others, bgm])).toEqual([
      { title: '🎵 BGM', items: [{ entry: bgm, count: 1 }] },
      { title: '🔊 効果音（SE）', items: [{ entry: first, count: 2 }, ...others.map((e) => ({ entry: e, count: 1 }))] },
      { title: '📦 ライブラリ', items: [{ entry: library, count: 1 }] },
      { title: '🎨 グラフィックほか', items: [{ entry: image, count: 1 }] },
    ]);
    expect(groupCredits([])).toEqual([]);
  });
});

describe('鳥を驚かせる車両・人物の探索', () => {
  /**
   * ワールド
   * @param vehicles 車両
   * @param pedestrians 歩行者
   * @returns ワールド
   */
  function worldOf(vehicles: ActorVehicle[], pedestrians: Array<{ x: number; y: number; alive: boolean }> = []) {
    return { vehicles, players: [], npcManager: { pedestrians } } as unknown as CrowActorWorld;
  }

  /**
   * 走っている車両
   * @param x X
   * @param y Y
   * @param vx 速度 X
   * @returns 車両
   */
  function mover(x: number, y: number, vx = 5): ActorVehicle {
    return { x, y, vx, spec: { lengthMeters: 4, widthMeters: 2 } };
  }

  it('中心が原点でなくても、爆発した車両と倒れた歩行者を除いた最寄りを返す（半径ちょうどを含む）', () => {
    const world = worldOf(
      [
        { x: 50, y: 60, exploded: true },
        { x: 53, y: 64 },
      ],
      [
        { x: 50, y: 61, alive: false },
        { x: -50, y: -60, alive: true },
      ],
    );
    const src = createCrowActorSource(() => world);
    const out = { x: 0, y: 0 };
    expect(src.findNearest(50, 60, 5, out)).toBe(true);
    expect(out).toEqual({ x: 53, y: 64 });
    expect(src.findNearest(50, 60, 4.99, out)).toBe(false);
    expect(src.findNearest(-50, -60, 1, out)).toBe(true);
    expect(out).toEqual({ x: -50, y: -60 });
  });

  it('轢く判定は 2m/秒ちょうどを含み、原点から離れた場所でも車体の中だけに効く', () => {
    const src = createCrowActorSource(() => worldOf([mover(50, 60, 2), mover(80, 60, 1.99)]));
    src.refresh();
    expect(src.vehicleCovers(51.9, 60.9)).toBe(true);
    expect(src.vehicleCovers(51.9, 59.1)).toBe(true);
    expect(src.vehicleCovers(50, 63)).toBe(false);
    expect(src.vehicleCovers(80, 60)).toBe(false);
  });

  it('車両が減ったら前のフレームの車両は使わず、256 台を超えた分は集めない', () => {
    let vehicles = [mover(50, 60), mover(90, 60)];
    const src = createCrowActorSource(() => worldOf(vehicles));
    src.refresh();
    expect(src.vehicleCovers(90, 60)).toBe(true);
    vehicles = [mover(50, 60)];
    src.refresh();
    expect(src.vehicleCovers(90, 60)).toBe(false);
    vehicles = Array.from({ length: 258 }, (_, i) => mover(i * 10, 0));
    src.refresh();
    expect(src.vehicleCovers(2550, 0)).toBe(true);
    expect(src.vehicleCovers(2560, 0)).toBe(false);
  });
});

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
