import {
  createCanvas,
  fillEllipse,
  fillRect,
  hexToRgba,
  quantizeCanvas,
} from '../lib/sprite_stack_pipeline.mjs';

function makeSymmetricViews(w, l, h, drawTop, drawSide, drawFrontBack) {
  const top = createCanvas(w, l);
  const side = createCanvas(l, h);
  const front = createCanvas(w, h);
  const back = createCanvas(w, h);
  drawTop(top);
  drawSide(side);
  drawFrontBack(front, true);
  drawFrontBack(back, false);
  return {
    views: {
      top: quantizeCanvas(top),
      side: quantizeCanvas(side),
      front: quantizeCanvas(front),
      back: quantizeCanvas(back),
    },
    dims: { width: w, length: l, height: h },
  };
}

export const PROP_BLUEPRINTS = [
  // 自販機 (14 x 12 x 14)
  {
    id: 'vending_machine',
    category: 'prop',
    ...makeSymmetricViews(
      14, 12, 14,
      (t) => {
        fillRect(t, 1, 1, 12, 10, hexToRgba('#0284c7'));
        fillRect(t, 2, 2, 10, 8, hexToRgba('#38bdf8'));
      },
      (s) => {
        fillRect(s, 1, 0, 10, 14, hexToRgba('#0284c7'));
        fillRect(s, 3, 2, 6, 10, hexToRgba('#f8fafc'));
      },
      (fb, isFront) => {
        fillRect(fb, 1, 0, 12, 14, hexToRgba('#0284c7'));
        if (isFront) {
          fillRect(fb, 2, 2, 10, 6, hexToRgba('#bae6fd'));
          fillRect(fb, 3, 3, 8, 2, hexToRgba('#ef4444'));
          fillRect(fb, 3, 10, 8, 2, hexToRgba('#18181b'));
        }
      }
    ),
  },
  // 信号機 (10 x 10 x 16)
  {
    id: 'traffic_light',
    category: 'prop',
    ...makeSymmetricViews(
      10, 10, 16,
      (t) => {
        fillRect(t, 3, 3, 4, 4, hexToRgba('#52525b'));
        fillRect(t, 1, 4, 8, 3, hexToRgba('#27272a'));
      },
      (s) => {
        fillRect(s, 4, 4, 2, 12, hexToRgba('#71717a'));
        fillRect(s, 2, 0, 6, 4, hexToRgba('#27272a'));
      },
      (fb, isFront) => {
        fillRect(fb, 4, 4, 2, 12, hexToRgba('#71717a'));
        fillRect(fb, 1, 0, 8, 4, hexToRgba('#27272a'));
        if (isFront) {
          fillRect(fb, 2, 1, 2, 2, hexToRgba('#22c55e'));
          fillRect(fb, 4, 1, 2, 2, hexToRgba('#f59e0b'));
          fillRect(fb, 6, 1, 2, 2, hexToRgba('#ef4444'));
        }
      }
    ),
  },
  // 街路樹 (16 x 16 x 16)
  {
    id: 'street_tree',
    category: 'prop',
    ...makeSymmetricViews(
      16, 16, 16,
      (t) => {
        fillEllipse(t, 8, 8, 6.5, 6.5, hexToRgba('#166534'));
        fillEllipse(t, 8, 8, 4.5, 4.5, hexToRgba('#22c55e'));
      },
      (s) => {
        fillRect(s, 6, 9, 4, 7, hexToRgba('#713f12'));
        fillEllipse(s, 8, 6, 6.5, 5.5, hexToRgba('#15803d'));
      },
      (fb) => {
        fillRect(fb, 6, 9, 4, 7, hexToRgba('#713f12'));
        fillEllipse(fb, 8, 6, 6.5, 5.5, hexToRgba('#15803d'));
      }
    ),
  },
  // ガードレール (16 x 6 x 8)
  {
    id: 'guard_rail',
    category: 'prop',
    ...makeSymmetricViews(
      16, 6, 8,
      (t) => fillRect(t, 0, 1, 16, 4, hexToRgba('#f4f4f5')),
      (s) => {
        fillRect(s, 1, 4, 4, 4, hexToRgba('#a1a1aa'));
        fillRect(s, 0, 1, 6, 3, hexToRgba('#f4f4f5'));
      },
      (fb) => {
        fillRect(fb, 2, 4, 2, 4, hexToRgba('#a1a1aa'));
        fillRect(fb, 12, 4, 2, 4, hexToRgba('#a1a1aa'));
        fillRect(fb, 0, 1, 16, 3, hexToRgba('#f4f4f5'));
      }
    ),
  },
  // ゴミ箱 (10 x 10 x 10)
  {
    id: 'trash_bin',
    category: 'prop',
    ...makeSymmetricViews(
      10, 10, 10,
      (t) => {
        fillRect(t, 1, 1, 8, 8, hexToRgba('#52525b'));
        fillRect(t, 3, 3, 4, 4, hexToRgba('#18181b'));
      },
      (s) => {
        fillRect(s, 1, 0, 8, 10, hexToRgba('#52525b'));
        fillRect(s, 2, 2, 6, 2, hexToRgba('#a1a1aa'));
      },
      (fb) => {
        fillRect(fb, 1, 0, 8, 10, hexToRgba('#52525b'));
        fillRect(fb, 2, 2, 6, 2, hexToRgba('#a1a1aa'));
      }
    ),
  },
];

export const ITEM_BLUEPRINTS = [
  // 回復メディキット (12 x 10 x 7)
  {
    id: 'pickup_health',
    category: 'item',
    ...makeSymmetricViews(
      12, 10, 7,
      (t) => {
        fillRect(t, 1, 1, 10, 8, hexToRgba('#f8fafc'));
        fillRect(t, 5, 2, 2, 6, hexToRgba('#22c55e'));
        fillRect(t, 3, 4, 6, 2, hexToRgba('#22c55e'));
      },
      (s) => fillRect(s, 1, 0, 8, 7, hexToRgba('#f8fafc')),
      (fb) => {
        fillRect(fb, 1, 0, 10, 7, hexToRgba('#f8fafc'));
        fillRect(fb, 4, 2, 4, 3, hexToRgba('#22c55e'));
      }
    ),
  },
  // アーマー (12 x 10 x 8)
  {
    id: 'pickup_armor',
    category: 'item',
    ...makeSymmetricViews(
      12, 10, 8,
      (t) => {
        fillRect(t, 2, 1, 8, 8, hexToRgba('#38bdf8'));
        fillRect(t, 4, 3, 4, 4, hexToRgba('#0284c7'));
      },
      (s) => fillRect(s, 1, 0, 8, 8, hexToRgba('#0284c7')),
      (fb) => {
        fillRect(fb, 2, 0, 8, 8, hexToRgba('#38bdf8'));
        fillRect(fb, 4, 2, 4, 4, hexToRgba('#bae6fd'));
      }
    ),
  },
  // パワーアップ (10 x 10 x 8)
  {
    id: 'pickup_powerup',
    category: 'item',
    ...makeSymmetricViews(
      10, 10, 8,
      (t) => {
        fillEllipse(t, 5, 5, 4, 4, hexToRgba('#c084fc'));
        fillEllipse(t, 5, 5, 2, 2, hexToRgba('#fef08a'));
      },
      (s) => fillRect(s, 2, 0, 6, 8, hexToRgba('#9333ea')),
      (fb) => fillRect(fb, 2, 0, 6, 8, hexToRgba('#c084fc'))
    ),
  },
  // マネー / 現金束 (12 x 8 x 6)
  {
    id: 'pickup_money',
    category: 'item',
    ...makeSymmetricViews(
      12, 8, 6,
      (t) => {
        fillRect(t, 1, 1, 10, 6, hexToRgba('#22c55e'));
        fillRect(t, 5, 1, 2, 6, hexToRgba('#facc15'));
      },
      (s) => fillRect(s, 1, 0, 6, 6, hexToRgba('#15803d')),
      (fb) => {
        fillRect(fb, 1, 0, 10, 6, hexToRgba('#22c55e'));
        fillRect(fb, 5, 0, 2, 6, hexToRgba('#facc15'));
      }
    ),
  },
  // 武器クレート (12 x 10 x 7)
  {
    id: 'pickup_weapon',
    category: 'item',
    ...makeSymmetricViews(
      12, 10, 7,
      (t) => {
        fillRect(t, 1, 1, 10, 8, hexToRgba('#713f12'));
        fillRect(t, 3, 4, 6, 2, hexToRgba('#facc15'));
      },
      (s) => fillRect(s, 1, 0, 8, 7, hexToRgba('#451a03')),
      (fb) => {
        fillRect(fb, 1, 0, 10, 7, hexToRgba('#713f12'));
        fillRect(fb, 2, 3, 8, 2, hexToRgba('#facc15'));
      }
    ),
  },
];
