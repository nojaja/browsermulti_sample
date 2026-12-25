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
