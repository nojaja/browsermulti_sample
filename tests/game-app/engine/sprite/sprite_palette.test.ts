import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { paletteToHexMap, readPaletteColumns, recolorCanvas } from '../../../../scripts/lib/sprite_palette.mjs';
import { buildSlicesFromSheet, readSpriteSources, resolveSpriteConfig } from '../../../../scripts/lib/sprite_source.mjs';
import {
  type Canvas,
  composeFourViewSheet,
  createCanvas,
  fillRect,
  getPixel,
  hexToRgba,
  readPng,
  setPixel,
  writePng,
} from '../../../../scripts/lib/sprite_stack_pipeline.mjs';
import { DynamicLightPool } from '../../../../src/game-app/engine/lighting/DynamicLightPool';
import { ActorShadeTracker } from '../../../../src/game-app/engine/sprite/ActorShadeTracker';
import { CharacterStackVisuals } from '../../../../src/game-app/engine/sprite/CharacterStackVisuals';
import { StackGeometryCache } from '../../../../src/game-app/engine/sprite/RendererTypes';
import {
  recolorPixels,
  SpriteStackAssets,
  type SpriteStackMetaEntry,
} from '../../../../src/game-app/engine/sprite/SpriteStackAssets';
import { CombatVfxPool } from '../../../../src/game-app/engine/vfx/CombatVfxPool';
import { computePaletteUnit } from '../../../../src/game-app/game/ActorLook';
import { PlayerActor } from '../../../../src/game-app/game/CharacterActor';
import { PLAYER_COLORS } from '../../../../src/game-app/game/constants';
import type { WorldState } from '../../../../src/game-app/game/WorldState';

const GRAY = '#475569';
const MINT = '#12f3a7';
const CASUAL = 'characters/ped_casual';

/**
 * 1 画素 = 1 色のパレット画像
 * @param rows 行ごとの色（null は透明）
 * @returns パレット画像
 */
function palette(rows: Array<Array<string | null>>): Canvas {
  const c = createCanvas(rows[0].length, rows.length);
  rows.forEach((row, y) =>
    row.forEach((hex, x) => {
      if (hex) setPixel(c, x, y, hexToRgba(hex));
    }),
  );
  return c;
}

/**
 * 単色の直方体の 4面図
 * @param hex 色
 * @returns 4面図シート
 */
function boxSheet(hex: string): Canvas {
  /**
   * 1 面分の単色ビュー
   * @param w 幅
   * @param h 高さ
   * @returns ビュー
   */
  const view = (w: number, h: number): Canvas => {
    const c = createCanvas(w, h);
    fillRect(c, 0, 0, w, h, hexToRgba(hex));
    return c;
  };
  return composeFourViewSheet({ top: view(6, 10), side: view(10, 4), front: view(6, 4), back: view(6, 4) });
}

/**
 * 画素ごとの不透明度（立体の形の比較用）
 * @param c 画像
 * @returns 不透明度の一覧
 */
const alphaOf = (c: Canvas) => [...c.data].filter((_, i) => i % 4 === 3);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('カラーパレット PNG の読み取り', () => {
  it('行が色・左端の列が元の色で、列を足した分だけ色違いが増える（透明は元の色のまま）', () => {
    const columns = readPaletteColumns(
      palette([
        [GRAY, MINT, '#ff0000'],
        ['#18181b', null, '#0000ff'],
      ]),
    );
    expect(columns.map(paletteToHexMap)).toEqual([{}, { [GRAY]: MINT }, { [GRAY]: '#ff0000', '#18181b': '#0000ff' }]);
  });

  it('元の色の列に透明・重複があればエラーにする', () => {
    expect(() => readPaletteColumns(palette([[GRAY], [null]]))).toThrow('2 行目が透明');
    expect(() => readPaletteColumns(palette([[GRAY], [GRAY]]))).toThrow(`同じ色があります: ${GRAY}`);
  });

  it('対応する色だけを置き換え、元の画像は書き換えない', () => {
    const source = palette([[GRAY, '#18181b', null]]);
    const out = recolorCanvas(source, readPaletteColumns(palette([[GRAY, MINT]]))[1]);
    expect([0, 1, 2].map((x) => [...getPixel(out, x, 0)])).toEqual([
      hexToRgba(MINT),
      hexToRgba('#18181b'),
      [0, 0, 0, 0],
    ]);
    expect([...getPixel(source, 0, 0)]).toEqual(hexToRgba(GRAY));
  });
});

describe('色違いのスライス生成', () => {
  it.each(['legacy', 'cook'])('%s: 立体の形を変えずに色だけを替える', (slicer) => {
    const config = resolveSpriteConfig('characters', { sprite: { slicer, shade: 0 } });
    const colors = readPaletteColumns(palette([[GRAY, MINT]]))[1];
    const base = buildSlicesFromSheet(boxSheet(GRAY), config);
    const variant = buildSlicesFromSheet(boxSheet(GRAY), config, colors);
    expect(alphaOf(variant.sheet)).toEqual(alphaOf(base.sheet));
    expect([...getPixel(base.sheet, 2, 4)]).toEqual(hexToRgba(GRAY));
    expect([...getPixel(variant.sheet, 2, 4)]).toEqual(hexToRgba(MINT));
  });

  it('sprite.palette で別のスプライトのパレットを共用でき、指す先が無ければエラーにする', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sprite-palette-'));
    /**
     * スプライトのソースを一時フォルダへ書く
     * @param id スプライト ID
     * @param json <id>.json の内容
     * @returns 書いたフォルダ
     */
    const add = (id: string, json: object): string => {
      const dir = path.join(root, 'characters', id);
      fs.mkdirSync(dir, { recursive: true });
      writePng(path.join(dir, `${id}_4view.png`), boxSheet(GRAY));
      fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(json));
      return dir;
    };
    try {
      writePng(path.join(add('a', {}), 'a_palette.png'), palette([[GRAY, MINT]]));
      add('a_downed', { sprite: { palette: 'a' } });
      add('b', {});
      expect(readSpriteSources(root, ['characters']).map((s) => s.palette.length)).toEqual([2, 2, 0]);
      add('b', { sprite: { palette: 'missing' } });
      expect(() => readSpriteSources(root, ['characters'])).toThrow('b の sprite.palette が指すパレットがありません');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('同梱アセットの色違い', () => {
  const sources = readSpriteSources('assets_src', ['characters', 'vehicles']);
  const meta = JSON.parse(fs.readFileSync('public/assets/assets_atlas_meta.json', 'utf8')) as {
    assets: Record<string, SpriteStackMetaEntry>;
  };

  it.each([
    ['ped_casual', 10],
    ['ped_casual_downed', 10],
    ['ped_suit', 10],
    ['ped_suit_downed', 10],
    ['player', 6],
    ['player_downed', 6],
    ['kei_truck', 2],
    ['taxi', 3],
  ])('%s は %i 色あり、すべて別の色で、atlas メタに出力されている', (id, count) => {
    const source = sources.find((s) => s.id === id)!;
    const sheets = source.palette.map((colors) =>
      Buffer.from(buildSlicesFromSheet(source.sheet, source.config, colors).sheet.data).toString('base64'),
    );
    expect(new Set(sheets).size).toBe(count);
    const key = `${source.category}/${id}`;
    expect(meta.assets[key].paletteColumns).toBe(count);
    for (let c = 1; c < count; c++) expect(fs.existsSync(`public/${meta.assets[`${key}_c${c}`].path}`)).toBe(true);
  });

  it.each([
    ['vehicles', 'kei_truck'],
    ['vehicles', 'taxi'],
    ['characters', 'player'],
  ])('%s/%s のパレットの元の色はすべて 4面図で使われている（色をまとめると検出する）', (category, id) => {
    const source = sources.find((s) => s.id === id)!;
    const image = readPng(`assets_src/${category}/${id}/${id}_palette.png`);
    const used = new Set<string>();
    for (let i = 0; i < source.sheet.data.length; i += 4) used.add(source.sheet.data.slice(i, i + 4).join());
    for (let y = 0; y < image.height; y++) expect(used).toContain(getPixel(image, 0, y).join());
  });

  it('プレイヤーの色番号ごとに、立ち姿・倒れ姿・死体の服が PLAYER_COLORS と同じ色の列になる', () => {
    const { palette: columns } = sources.find((s) => s.id === 'player')!;
    const shirt = '#22c55e';
    const assets = new SpriteStackAssets();
    assets.ready = true;
    const textures = new Map<string, THREE.Texture>();
    vi.spyOn(assets, 'getMeta').mockImplementation((key) => meta.assets[key]);
    vi.spyOn(assets, 'getTexture').mockImplementation((key) => {
      if (!textures.has(key)) textures.set(key, Object.assign(new THREE.Texture(), { name: key }));
      return textures.get(key);
    });
    const characters = new CharacterStackVisuals(
      new THREE.Group(),
      assets,
      new StackGeometryCache(assets),
      new ActorShadeTracker(),
      new CombatVfxPool(4),
      new DynamicLightPool(4),
    );
    const players = PLAYER_COLORS.map(
      (_, i) => new PlayerActor({ id: `p${i}`, name: '', isBot: false, colorIndex: i, x: 0, y: 0, z: 0 }),
    );
    const world = {
      players: new Map(players.map((p) => [p.id, p])),
      playerCorpses: players.map((p) => ({ id: p.id, playerId: '', colorIndex: p.colorIndex, x: 0, y: 0, angle: 0 })),
      elapsedSec: 0,
      getGroundElevationAt: vi.fn().mockReturnValue(0),
    } as unknown as WorldState;
    characters.syncPlayers(world, 'p0');
    const standing = [...characters.playerMeshes.values()];
    characters.syncPlayerCorpses(world, 0, 0, false);
    const corpses = characters.collectOwnedGroups().filter((g) => g.userData.baseKey && !standing.includes(g));
    expect([standing.length, corpses.length]).toEqual([PLAYER_COLORS.length, PLAYER_COLORS.length]);
    for (const group of [standing, corpses]) {
      const suffixes = group.map((g) => (g.userData.spriteKey as string).replace('characters/player', ''));
      const shirts = suffixes.map((s) => (s ? paletteToHexMap(columns[Number(s.slice(2))])[shirt] : shirt));
      expect(shirts).toEqual(PLAYER_COLORS);
      expect(group.map((g) => g.userData.downedStackMesh.material.map.name)).toEqual(
        suffixes.map((s) => `characters/player_downed${s}`),
      );
    }
  });

  it('タクシーは橙が元の色で、市松の帯は黄・緑では単色になり、緑の側面の点だけ白を保つ', () => {
    const { palette: columns } = sources.find((s) => s.id === 'taxi')!;
    const [, yellow, green] = columns.map(paletteToHexMap);
    expect([yellow['#e86222'], green['#e86222']]).toEqual(['#f6c82c', '#268e50']);
    expect([yellow['#f2f2ee'], yellow['#28282e'], yellow['#f2f2ef']]).toEqual(['#ce2428', '#ce2428', '#ce2428']);
    expect([green['#f2f2ee'], green['#28282e'], green['#f2f2ef']]).toEqual(['#fad438', '#fad438', '#f2f2ee']);
  });

  it('軽トラの 2 列目は白い車体で、灯火の位置は元の色と同じ', () => {
    const kei = sources.find((s) => s.id === 'kei_truck')!;
    expect(
      kei.palette[1]
        .get('#444854')!
        .slice(0, 3)
        .every((v) => v > 230),
    ).toBe(true);
    expect(meta.assets['vehicles/kei_truck_c1'].lights).toEqual(meta.assets['vehicles/kei_truck'].lights);
    expect(fs.existsSync('public/assets/vehicles/kei_truck_c1_burned_slices.png')).toBe(true);
  });
});

describe('色違いの選択', () => {
  it('同じ数値IDなら ID の文字列によらず同じ色になり、連番の偶数・奇数だけでも全 10 色が出る', () => {
    expect(computePaletteUnit('ped_5', 30005)).toBe(computePaletteUnit('ped_30005', 30005));
    expect(computePaletteUnit('ped_5')).toBe(computePaletteUnit('ped_5'));
    for (const parity of [0, 1]) {
      const counts = Array.from({ length: 10 }, () => 0);
      for (let i = 0; i < 1000; i++) counts[Math.floor(computePaletteUnit('', 30000 + parity + i * 2) * 10)]++;
      expect(Math.min(...counts)).toBeGreaterThan(50);
    }
  });

  it('数値IDがなければ文字列 ID の FNV-1a ハッシュを番号として使う', () => {
    // FNV-1a (32bit) の公開テストベクトル
    for (const [id, hash] of [
      ['', 0x811c9dc5],
      ['a', 0xe40c292c],
      ['foobar', 0xbf9cf968],
    ] as const) {
      expect(computePaletteUnit(id)).toBe(computePaletteUnit('x', hash));
    }
  });

  it('値を列番号へ割り当て、左端の列・未読み込み・パレット無しは元のキーにする', () => {
    const assets = new SpriteStackAssets();
    const entry = { path: '', category: 'character', sliceW: 1, sliceH: 1, sliceCount: 1 };
    const metas: Record<string, SpriteStackMetaEntry> = {
      a: { ...entry, paletteColumns: 3 },
      a_c1: entry,
      a_c2: entry,
      b: entry,
    };
    vi.spyOn(assets, 'getMeta').mockImplementation((key) => metas[key]);
    vi.spyOn(assets, 'getTexture').mockImplementation((key) => (key === 'a_c2' ? undefined : new THREE.Texture()));
    expect([0, 0.33, 0.34, 0.66, 0.67].map((u) => assets.resolvePaletteKey('a', u))).toEqual([
      'a',
      'a',
      'a_c1',
      'a_c1',
      'a',
    ]);
    expect(assets.resolvePaletteKey('b', 0.99)).toBe('b');
  });
});

describe('歩行の脚の塗り替え', () => {
  it('対応する色の不透明画素だけを塗り替える', () => {
    const data = new Uint8ClampedArray([30, 41, 59, 255, 9, 9, 11, 255, 30, 41, 59, 0]);
    recolorPixels(data, { '#1e293b': '#c8b48a' });
    expect([...data]).toEqual([200, 180, 138, 255, 9, 9, 11, 255, 30, 41, 59, 0]);
  });

  it.each([
    [{ '#1e293b': '#c8b48a' }, 1, 1],
    [{ '#1e293b': '#c8b48a' }, 0, 0],
    [undefined, 1, 0],
  ])('脚の範囲だけに適用する（対応表 %o・歩行 %i）', (partColors, walk, times) => {
    const assets = new SpriteStackAssets();
    const legs = { data: new Uint8ClampedArray([30, 41, 59, 255]) };
    const context = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn().mockReturnValue(legs),
      putImageData: vi.fn(),
    };
    const canvas = { getContext: vi.fn().mockReturnValue(context) };
    vi.stubGlobal('document', { createElement: vi.fn().mockReturnValue(canvas) });
    const images = (assets as unknown as { images: Map<string, unknown> }).images;
    images.set(CASUAL, {});
    images.set('characters/walk_1', {});
    vi.spyOn(assets, 'getMeta').mockReturnValue({
      path: '',
      category: 'character',
      sliceW: 16,
      sliceH: 16,
      sliceCount: 8,
      partColors,
    });
    assets.getComposedCharacterTexture(CASUAL, walk, 'fist');
    expect(context.putImageData).toHaveBeenCalledTimes(times);
    if (times === 0) return;
    expect(context.getImageData).toHaveBeenCalledWith(0, 0, 64, 16);
    expect(context.putImageData).toHaveBeenCalledWith(legs, 0, 0);
    expect([...legs.data]).toEqual([200, 180, 138, 255]);
  });
});
