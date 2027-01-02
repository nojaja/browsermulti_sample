import { describe, expect, it } from 'vitest';
import {
  formatCycles,
  growthPerMatch,
  judgeResources,
  type ResourceCycle,
  type ResourceSample,
} from '../../scripts/lib/resource_audit.mjs';

const MB = 1024 * 1024;
const NO_RESOURCES: ResourceSample['webgl'] = {
  textures: 0,
  buffers: 0,
  renderbuffers: 0,
  bytes: 0,
  contexts: 1,
  unexpectedLost: 0,
  linkErrors: 0,
  maxTextureSize: 0,
};

/**
 * 問題の無い使用量を作る
 * @param changes 変える値
 * @returns 使用量
 */
function sample(changes: Partial<ResourceSample> = {}): ResourceSample {
  return {
    heapBytes: 40 * MB,
    arrayBytes: 50 * MB,
    nodes: 300,
    listeners: 400,
    transferredBytes: 8 * MB,
    webgl: NO_RESOURCES,
    ...changes,
  };
}

/**
 * 退出後の値だけを変えた 3 試合分の計測結果を作る
 * @param change 試合の番号（0 始まり）から変える値を求める処理
 * @returns 計測結果
 */
function leftCycles(change: (match: number) => Partial<ResourceSample>): ResourceCycle[] {
  return [0, 1, 2].map((match) => ({ playing: sample(), left: sample(change(match)) }));
}

/**
 * 合格でない項目を集める
 * @param cycles 計測結果
 * @param errors 捕捉されなかったエラー
 * @returns `判定 項目名` の一覧
 */
function problems(cycles: ResourceCycle[], errors: string[] = []): string[] {
  return judgeResources(cycles, errors)
    .filter((result) => result.level !== 'pass')
    .map((result) => `${result.level} ${result.name}`);
}

const DOM_GROWTH = 'DOM の増加（1 試合あたり）';
const LISTENER_GROWTH = 'リスナーの増加（1 試合あたり）';
const TOTAL_MEMORY = '試合中の総メモリ（ヒープ＋CPU 側の配列＋GPU 資源の推定）';

describe('リソース監査（監査 C）の判定', () => {
  it('増加は 1 試合目の退出後を基準に 1 試合あたりで求め、減少は 0、比べられなければ NaN にする', () => {
    expect(growthPerMatch([100, 150, 160])).toBe(30);
    expect(growthPerMatch([100, 90])).toBe(0);
    expect(growthPerMatch([100])).toBeNaN();
  });

  it('増減が無ければ全項目が合格し、1 試合だけでは合格しない', () => {
    const cycles = leftCycles(() => ({}));
    expect(problems(cycles)).toEqual([]);
    expect(problems(cycles.slice(0, 1))).toContain(`fail ${DOM_GROWTH}`);
  });

  it.each<[string, (match: number) => Partial<ResourceSample>, string[]]>([
    ['DOM が 1 試合に 21 増える', (i) => ({ nodes: 300 + i * 21 }), [`warn ${DOM_GROWTH}`]],
    ['DOM が 1 試合に 101 増える', (i) => ({ nodes: 300 + i * 101 }), [`fail ${DOM_GROWTH}`]],
    ['リスナーが 1 試合に 3 増える', (i) => ({ listeners: 400 + i * 3 }), [`warn ${LISTENER_GROWTH}`]],
    ['リスナーが 1 試合に 11 増える', (i) => ({ listeners: 400 + i * 11 }), [`fail ${LISTENER_GROWTH}`]],
    ['再試合で 1MB を取り直す', (i) => ({ transferredBytes: (8 + i) * MB }), ['fail 再試合の転送量']],
    [
      '途中の試合だけテクスチャが残る',
      (i) => ({ webgl: { ...NO_RESOURCES, textures: i === 1 ? 1 : 0 } }),
      ['fail 退出後に残るテクスチャ'],
    ],
    [
      'シェーダーのエラーと想定外の喪失がある',
      () => ({ webgl: { ...NO_RESOURCES, linkErrors: 1, unexpectedLost: 1 } }),
      ['fail シェーダーのリンク失敗', 'fail 想定外のコンテキスト喪失'],
    ],
  ])('%s', (_name, change, expected) => {
    expect(problems(leftCycles(change))).toEqual(expected);
  });

  it('メモリは試合中の最大で判定し、総メモリに CPU 側の配列と GPU 資源を含める', () => {
    const cycles = leftCycles(() => ({}));
    cycles[1].playing = sample({
      heapBytes: 210 * MB,
      arrayBytes: 200 * MB,
      webgl: { ...NO_RESOURCES, bytes: 100 * MB },
    });
    expect(problems(cycles)).toEqual(['warn 試合中の JS ヒープ', `fail ${TOTAL_MEMORY}`]);
  });

  it('捕捉されないエラーは不合格', () => {
    expect(
      problems(
        leftCycles(() => ({})),
        ['boom'],
      ),
    ).toEqual(['fail 捕捉されないエラー']);
  });

  it('試合ごとの計測値を MB で示す', () => {
    const text = formatCycles(leftCycles(() => ({ nodes: 321 })));
    expect(text.split('\n')).toHaveLength(6);
    expect(text).toContain(
      '3 試合目  試合中: ヒープ 40.0MB・配列 50.0MB・GPU 0.0MB・DOM 300・リスナー 400・累計転送 8.0MB',
    );
    expect(text).toContain('退出後: ヒープ 40.0MB・配列 50.0MB・GPU 0.0MB・DOM 321');
  });
});
