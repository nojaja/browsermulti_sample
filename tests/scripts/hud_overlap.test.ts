import { describe, expect, it } from 'vitest';
import { findOutside, findOverlaps, type HudBox } from '../../scripts/lib/hud_overlap.mjs';

/**
 * 正方形の要素の位置を作る
 * @param name 名前
 * @param left 左端
 * @param top 上端
 * @param size 一辺
 * @param round 円形か
 * @returns 要素の位置
 */
function box(name: string, left: number, top: number, size: number, round = false): HudBox {
  return { name, left, top, right: left + size, bottom: top + size, round };
}

describe('操作・表示の重なり検査（監査 B）', () => {
  it('重なっている組を、重なりの大きさと共に示す', () => {
    const boxes = [box('a', 0, 0, 100), box('b', 80, 90, 100), box('c', 300, 300, 10)];
    expect(findOverlaps(boxes)).toEqual(['a と b（20×10px）']);
  });

  it.each([
    ['隣り合う', 100],
    ['2px の誤差だけ重なる', 98],
  ])('%s 要素は重なりとしない', (_name, left) => {
    expect(findOverlaps([box('a', 0, 0, 100), box('b', left, 0, 100)])).toEqual([]);
  });

  it.each([
    ['どちらも円形で縁が離れている', 80, true, 0],
    ['片方が四角い', 80, false, 1],
    ['どちらも円形で縁が重なっている', 60, true, 1],
  ])('斜めに並び、外枠が重なる要素: %s', (_name, offset, bRound, count) => {
    expect(findOverlaps([box('a', 0, 0, 100, true), box('b', offset, offset, 100, bRound)])).toHaveLength(count);
  });

  it('画面の四辺のどれかからはみ出した要素を示す', () => {
    const boxes = [
      box('内側', 0, 0, 100),
      box('左', -3, 0, 10),
      box('上', 0, -3, 10),
      box('右', 93, 0, 10),
      box('下', 0, 193, 10),
      box('誤差', 92, 192, 10),
    ];
    expect(findOutside(boxes, { width: 100, height: 200 })).toEqual(['左', '上', '右', '下']);
  });
});
