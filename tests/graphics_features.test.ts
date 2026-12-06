import { describe, expect, it } from 'vitest';
import {
  GRAPHICS_FEATURE_DEFAULTS,
  type GraphicsFeatureName,
  parseGfxOverrides,
  resolveGraphicsFeatures,
} from '../src/engine/GraphicsFeatures';

// visual_update_daytime_tokyo_spec §2.3・§12
describe('resolveGraphicsFeatures（品質プリセット → 描画機能）', () => {
  it.each([
    ['low', { heightHaze: true, footprintAo: true, contactAo: false }],
    ['medium', { heightHaze: true, footprintAo: true, contactAo: true }],
    ['high', { heightHaze: true, footprintAo: true, contactAo: true }],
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
