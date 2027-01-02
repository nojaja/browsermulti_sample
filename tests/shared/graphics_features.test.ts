import { describe, expect, it } from 'vitest';
import {
  GRAPHICS_FEATURE_DEFAULTS,
  type GraphicsFeatureName,
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toRoadSurfaceOptions,
  toRooftopOptions,
  toSceneFeatureOptions,
  toWorldLightOptions,
} from '../../src/shared/GraphicsFeatures';

// visual_update_daytime_tokyo_spec §2.3・§12
describe('resolveGraphicsFeatures（品質プリセット → 描画機能）', () => {
  it.each([
    [
      'low',
      {
        heightHaze: true,
        footprintAo: true,
        contactAo: false,
        roadDetail: true,
        roadMottle: false,
        roadSparkle: false,
        roadMarkings: true,
        medianPlanting: true,
        rooftopEquipment: true,
        aviationLights: true,
        postFx: false,
        bloom: false,
        cloudShadows: true,
        dappledLight: false,
        glassGlare: true,
        parkTrees: true,
        smokeShading: false,
        vehicleSoot: true,
        collisionDebris: true,
        crows: false,
        streetDressing: false,
        crowdWave: false,
        japaneseSignals: true,
        windowGlow: true,
        neonLights: true,
        vehicleLightPools: true,
        searchlight: true,
        pigeons: false,
        streetLights: true,
      },
    ],
    [
      'medium',
      {
        heightHaze: true,
        footprintAo: true,
        contactAo: true,
        roadDetail: true,
        roadMottle: true,
        roadSparkle: false,
        roadMarkings: true,
        medianPlanting: true,
        rooftopEquipment: true,
        aviationLights: true,
        postFx: true,
        bloom: false,
        cloudShadows: true,
        dappledLight: true,
        glassGlare: true,
        parkTrees: true,
        smokeShading: true,
        vehicleSoot: true,
        collisionDebris: true,
        crows: true,
        streetDressing: true,
        crowdWave: true,
        japaneseSignals: true,
        windowGlow: true,
        neonLights: true,
        vehicleLightPools: true,
        searchlight: true,
        pigeons: true,
        streetLights: true,
      },
    ],
    [
      'high',
      {
        heightHaze: true,
        footprintAo: true,
        contactAo: true,
        roadDetail: true,
        roadMottle: true,
        roadSparkle: true,
        roadMarkings: true,
        medianPlanting: true,
        rooftopEquipment: true,
        aviationLights: true,
        postFx: true,
        bloom: true,
        cloudShadows: true,
        dappledLight: true,
        glassGlare: true,
        parkTrees: true,
        smokeShading: true,
        vehicleSoot: true,
        collisionDebris: true,
        crows: true,
        streetDressing: true,
        crowdWave: true,
        japaneseSignals: true,
        windowGlow: true,
        neonLights: true,
        vehicleLightPools: true,
        searchlight: true,
        pigeons: true,
        streetLights: true,
      },
    ],
  ] as const)('%s の既定値が §12 の表どおり', (quality, expected) => {
    expect(resolveGraphicsFeatures(quality)).toEqual(expected);
  });

  it('不明な品質名は medium として扱う', () => {
    expect(resolveGraphicsFeatures('ultra')).toEqual(GRAPHICS_FEATURE_DEFAULTS.medium);
  });

  it('上書き指定は既定値より優先する', () => {
    const f = resolveGraphicsFeatures('low', { contactAo: true, heightHaze: false });
    expect(f.contactAo).toBe(true);
    expect(f.heightHaze).toBe(false);
    expect(f.footprintAo).toBe(true);
  });

  it('既定値の表を書き換えない（呼び出し側で値を変えても次の解決に影響しない）', () => {
    const f = resolveGraphicsFeatures('high');
    f.heightHaze = false;
    expect(resolveGraphicsFeatures('high').heightHaze).toBe(true);
  });
});

describe('toRoadSurfaceOptions（描画機能 → 路面の描画オプション。§4）', () => {
  it.each([
    ['low', { detail: { grain: true, mottle: false, sparkle: false }, markings: true, medianPlanting: true }],
    ['high', { detail: { grain: true, mottle: true, sparkle: true }, markings: true, medianPlanting: true }],
  ] as const)('%s', (quality, expected) => {
    expect(toRoadSurfaceOptions(resolveGraphicsFeatures(quality))).toEqual(expected);
  });

  it('路面ディテールの 3 要素がすべて無効ならディテールは渡さない', () => {
    const f = resolveGraphicsFeatures('high', {
      roadDetail: false,
      roadMottle: false,
      roadSparkle: false,
      roadMarkings: false,
    });
    expect(toRoadSurfaceOptions(f)).toEqual({ detail: undefined, markings: false, medianPlanting: true });
  });
});

describe('toRooftopOptions（描画機能・品質 → 屋上の描画オプション。§5）', () => {
  it.each([
    ['low', 2000, false],
    ['medium', 6000, true],
    ['high', 12000, true],
    ['unknown', 6000, true],
  ] as const)(
    '%s の三角形の上限は %d、パラペット %s（Low はパラペット・目地を描かない）',
    (quality, budget, parapets) => {
      expect(toRooftopOptions(resolveGraphicsFeatures(quality), quality)).toEqual({
        equipment: true,
        triangleBudget: budget,
        parapets,
        aviationLights: true,
      });
    },
  );

  it('?gfx= で屋上設備・航空障害灯を個別に無効にできる', () => {
    const f = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=rooftopEquipment:off,aviationLights:off'));
    expect(toRooftopOptions(f, 'high')).toEqual({
      equipment: false,
      triangleBudget: 12000,
      parapets: true,
      aviationLights: false,
    });
  });
});

describe('toPostFxOptions（描画機能 → ポストエフェクトの指定。§6）', () => {
  it.each([
    ['low', { enabled: false, bloom: false }],
    ['medium', { enabled: true, bloom: false }],
    ['high', { enabled: true, bloom: true }],
  ] as const)('%s', (quality, expected) => {
    expect(toPostFxOptions(resolveGraphicsFeatures(quality))).toEqual(expected);
  });

  it.each([
    // Medium でも ?gfx=postFx:off で比較のために無効にできる
    ['medium', '?gfx=postFx:off', { enabled: false, bloom: false }],
    // Low でも ?gfx=postFx:on で有効にできる（Bloom は High のみ）
    ['low', '?gfx=postFx:on', { enabled: true, bloom: false }],
    // ポストエフェクトが無効なら Bloom だけを有効にしても描かない（Bloom はポストエフェクトのパスの一部）
    ['high', '?gfx=postFx:off', { enabled: false, bloom: false }],
  ] as const)('%s %s', (quality, query, expected) => {
    expect(toPostFxOptions(resolveGraphicsFeatures(quality, parseGfxOverrides(query)))).toEqual(expected);
  });
});

describe('toSceneFeatureOptions（ゲーム本体・実ゲームプレビュー・エディタ共通のシーン構築の指定）', () => {
  it.each(['low', 'medium', 'high'] as const)(
    '%s: 足元 AO・路面・屋上・照り返し・公園の木・のぼり旗と日除け・カラスの止まり場の指定をまとめて作る',
    (quality) => {
      const f = resolveGraphicsFeatures(quality);
      expect(toSceneFeatureOptions(f, quality)).toEqual({
        footprintAo: f.footprintAo,
        roadSurface: toRoadSurfaceOptions(f),
        rooftop: toRooftopOptions(f, quality),
        glassGlare: true,
        parkTrees: true,
        streetDressing: quality !== 'low',
        crowRoosts: quality !== 'low',
        japaneseSignals: true,
        nightLights: true,
        streetLights: true,
      });
    },
  );

  it('カラスかハトのどちらかを描くなら止まり場を求める（§9.5）。?gfx=streetLights:off で街灯を置かない', () => {
    const crowsOff = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=crows:off'));
    expect(toSceneFeatureOptions(crowsOff, 'high').crowRoosts).toBe(true);
    const lowPigeons = resolveGraphicsFeatures('low', parseGfxOverrides('?gfx=pigeons:on'));
    expect(toSceneFeatureOptions(lowPigeons, 'low').crowRoosts).toBe(true);
    const noLights = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=streetLights:off'));
    expect(toSceneFeatureOptions(noLights, 'high').streetLights).toBe(false);
  });

  it('?gfx=crows:off,pigeons:off で止まり場を求めない、?gfx=streetDressing:on で Low でものぼり旗・日除けを描く', () => {
    expect(
      toSceneFeatureOptions(resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=crows:off,pigeons:off')), 'high')
        .crowRoosts,
    ).toBe(false);
    expect(
      toSceneFeatureOptions(resolveGraphicsFeatures('low', parseGfxOverrides('?gfx=streetDressing:on')), 'low')
        .streetDressing,
    ).toBe(true);
  });

  it('?gfx=glassGlare:off で照り返しを無効にできる', () => {
    const f = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=glassGlare:off'));
    expect(toSceneFeatureOptions(f, 'high').glassGlare).toBe(false);
  });
});

describe('toWorldLightOptions（描画機能 → 雲の影・木漏れ日の差し込み。§7.1・§7.2）', () => {
  it.each([
    ['low', '', { cloudShadows: true, dappledLight: false }],
    ['medium', '', { cloudShadows: true, dappledLight: true }],
    ['high', '?gfx=cloudShadows:off', { cloudShadows: false, dappledLight: true }],
    ['low', '?gfx=dappledLight:on', { cloudShadows: true, dappledLight: true }],
  ] as const)('%s %s', (quality, query, expected) => {
    expect(toWorldLightOptions(resolveGraphicsFeatures(quality, parseGfxOverrides(query)))).toEqual(expected);
  });
});

describe('parseGfxOverrides（URL クエリ ?gfx= の解釈）', () => {
  it.each([
    [
      '機能名:on / off をカンマ区切りで読む',
      '?gfx=heightHaze:off,contactAo:on',
      { heightHaze: false, contactAo: true },
    ],
    ['gfx が無ければ空', '?seed=1', {}],
    ['クエリが空なら空', '', {}],
    [
      '不明な機能名・不明な値・空要素は無視する',
      '?gfx=unknown:on,footprintAo:maybe,,heightHaze:off,contactAo',
      { heightHaze: false },
    ],
    ['前後の空白と大文字小文字の値を許容する', '?gfx=%20footprintAo%20:%20OFF%20', { footprintAo: false }],
  ])('%s', (_label, search, expected) => {
    expect(parseGfxOverrides(search)).toEqual(expected);
  });

  it('解釈結果を resolveGraphicsFeatures へそのまま渡せる', () => {
    const names: GraphicsFeatureName[] = ['heightHaze', 'footprintAo', 'contactAo'];
    const f = resolveGraphicsFeatures('high', parseGfxOverrides('?gfx=heightHaze:off,footprintAo:off,contactAo:off'));
    for (const n of names) expect(f[n]).toBe(false);
  });
});
