// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  type AssetManifestEntry,
  groupCredits,
  parseAssetsManifest,
  validateManifest,
} from '../src/game-app/app/AssetManifest';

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
