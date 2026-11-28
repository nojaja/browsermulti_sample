import {
  createCanvas,
  fillRect,
  hexToRgba,
  quantizeCanvas,
} from '../lib/sprite_stack_pipeline.mjs';

const TIRE = hexToRgba('#09090b');
const TIRE_RIM = hexToRgba('#a1a1aa');
const GLASS = hexToRgba('#1e293b');
const GLASS_HI = hexToRgba('#94a3b8');
const HEADLIGHT = hexToRgba('#fef08a');
const TAILLIGHT = hexToRgba('#ff1e42');
const BUMPER = hexToRgba('#3f3f46');
const SIREN_RED = hexToRgba('#ef4444');
const SIREN_BLUE = hexToRgba('#3b82f6');
const TAXI_SIGN = hexToRgba('#fef9c3');
const WHITE = hexToRgba('#f8fafc');
const BLACK = hexToRgba('#18181b');
const SILVER = hexToRgba('#d4d4d8');
const DARK_METAL = hexToRgba('#52525b');

/**
 * 汎用車両 4面図ビルダー
 * TOP(+Y=下方向が前方) / SIDE(左が前方) / FRONT / BACK
 */
function buildVehicleViews(cfg) {
  const {
    w,
    l,
    h,
    bodyHex,
    roofHex = bodyHex,
    twoToneLowerHex = null,
    cabinStartRatio = 0.25,
    cabinEndRatio = 0.72,
    cabinHeightStart = 0.45,
    wheelRadius = 2,
    roofEquip = 'none', // 'none' | 'taxi' | 'siren' | 'ladder' | 'ac'
    stripeHex = null,
    isTrain = false,
  } = cfg;

  const body = hexToRgba(bodyHex);
  const roof = hexToRgba(roofHex);
  const lower = twoToneLowerHex ? hexToRgba(twoToneLowerHex) : body;
  const stripe = stripeHex ? hexToRgba(stripeHex) : null;

  const cabY0 = Math.floor(l * cabinStartRatio); // 後端寄り
  const cabY1 = Math.floor(l * cabinEndRatio);   // 前端寄り
  const cabH = cabY1 - cabY0;
  const zCab = Math.floor(h * cabinHeightStart);
  const zWheelTop = wheelRadius * 2;
  const wfY = Math.floor(l * 0.78); // 前輪中心 (y大=前)
  const wrY = Math.floor(l * 0.22); // 後輪中心 (y小=後)

  // 1. TOP (W x L): y=0が後、y=L-1が前
  const top = createCanvas(w, l);
  fillRect(top, 1, 1, w - 2, l - 2, body);
  // コーナーを少し丸める
  fillRect(top, 0, 2, w, l - 4, body);
  // バンパー
  fillRect(top, 1, 0, w - 2, 1, BUMPER);
  fillRect(top, 1, l - 1, w - 2, 1, BUMPER);
  // キャビン（ガラス＋屋根）
  fillRect(top, 2, cabY0, w - 4, cabH, GLASS);
  fillRect(top, 3, cabY0 + 3, w - 6, Math.max(2, cabH - 7), roof);
  // フロントガラスハイライト
  fillRect(top, 3, cabY1 - 3, w - 6, 1, GLASS_HI);
  // ヘッドライト・テールライト天面表現
  fillRect(top, 1, l - 2, 3, 2, HEADLIGHT);
  fillRect(top, w - 4, l - 2, 3, 2, HEADLIGHT);
  fillRect(top, 1, 0, 3, 2, TAILLIGHT);
  fillRect(top, w - 4, 0, 3, 2, TAILLIGHT);

  if (stripe) {
    fillRect(top, Math.floor(w / 2) - 1, 2, 2, l - 4, stripe);
  }
  if (roofEquip === 'taxi') {
    fillRect(top, Math.floor(w / 2) - 2, cabY0 + Math.floor(cabH / 2) - 1, 4, 2, TAXI_SIGN);
  } else if (roofEquip === 'siren') {
    const sy = cabY0 + Math.floor(cabH / 2) - 1;
    fillRect(top, 3, sy, Math.floor((w - 6) / 2), 2, SIREN_RED);
    fillRect(top, Math.floor(w / 2), sy, Math.floor((w - 6) / 2), 2, SIREN_BLUE);
  } else if (roofEquip === 'ladder') {
    fillRect(top, Math.floor(w / 2) - 3, 3, 6, l - 12, SILVER);
    fillRect(top, Math.floor(w / 2) - 1, 4, 2, l - 14, DARK_METAL);
  } else if (roofEquip === 'ac') {
    for (let ay = 8; ay < l - 10; ay += 14) {
      fillRect(top, 4, ay, w - 8, 8, SILVER);
      fillRect(top, 6, ay + 2, w - 12, 4, DARK_METAL);
    }
  }

  // 2. SIDE (L x H): 左端(u=0)が前方(y=L-1)、下端(v=H-1)が接地(z=0)
  const side = createCanvas(l, h);
  // 下部ボディ (z = 1 .. zCab)
  const lowerTopV = h - zCab;
  fillRect(side, 0, lowerTopV, l, zCab - 1, lower);
  // バンパー前後
  fillRect(side, 0, h - 4, 2, 3, BUMPER);
  fillRect(side, l - 2, h - 4, 2, 3, BUMPER);
  // 側面ライト
  fillRect(side, 0, h - 6, 2, 2, HEADLIGHT);
  fillRect(side, l - 2, h - 6, 2, 2, TAILLIGHT);
  if (stripe) {
    fillRect(side, 2, h - Math.floor(zCab * 0.55), l - 4, 2, stripe);
  }
  // 上部キャビン (z = zCab .. H-2)
  const uCabStart = l - cabY1; // 前側
  fillRect(side, uCabStart, 1, cabH, lowerTopV - 1, roof);
  // 側面窓
  fillRect(side, uCabStart + 2, 2, Math.max(2, cabH - 4), Math.max(2, lowerTopV - 3), GLASS);
  // 屋根装備
  if (roofEquip === 'taxi') {
    fillRect(side, uCabStart + Math.floor(cabH / 2) - 2, 0, 4, 2, TAXI_SIGN);
  } else if (roofEquip === 'siren') {
    fillRect(side, uCabStart + Math.floor(cabH / 2) - 2, 0, 4, 2, SIREN_RED);
  } else if (roofEquip === 'ladder') {
    fillRect(side, 6, 0, l - 10, 2, SILVER);
  } else if (roofEquip === 'ac') {
    for (let au = 8; au < l - 10; au += 14) {
      fillRect(side, au, 0, 8, 2, SILVER);
    }
  }
  // タイヤ (左向きなので u = L - 1 - y)
  if (!isTrain) {
    for (const wy of [wfY, wrY]) {
      const uw = l - 1 - wy;
      fillRect(side, uw - wheelRadius, h - zWheelTop, wheelRadius * 2 + 1, zWheelTop, TIRE);
      fillRect(side, uw - 1, h - zWheelTop + 1, 3, Math.max(1, zWheelTop - 2), TIRE_RIM);
    }
  } else {
    fillRect(side, 0, h - 2, l, 2, DARK_METAL);
  }

  // 3. FRONT (W x H)
  const front = createCanvas(w, h);
  fillRect(front, 0, lowerTopV, w, zCab - 1, lower);
  fillRect(front, 2, 1, w - 4, lowerTopV - 1, roof);
  fillRect(front, 3, 2, w - 6, Math.max(2, lowerTopV - 3), GLASS);
  // グリル・ヘッドライト・バンパー
  fillRect(front, 1, h - 3, w - 2, 2, BUMPER);
  fillRect(front, 1, h - 5, 3, 2, HEADLIGHT);
  fillRect(front, w - 4, h - 5, 3, 2, HEADLIGHT);
  fillRect(front, Math.floor(w / 2) - 3, h - 5, 6, 2, DARK_METAL);
  if (!isTrain) {
    fillRect(front, 1, h - 2, 3, 2, TIRE);
    fillRect(front, w - 4, h - 2, 3, 2, TIRE);
  }
  if (roofEquip === 'siren') {
    fillRect(front, 4, 0, Math.floor((w - 8) / 2), 2, SIREN_RED);
    fillRect(front, Math.floor(w / 2), 0, Math.floor((w - 8) / 2), 2, SIREN_BLUE);
  } else if (roofEquip === 'taxi') {
    fillRect(front, Math.floor(w / 2) - 2, 0, 4, 2, TAXI_SIGN);
  }

  // 4. BACK (W x H)
  const back = createCanvas(w, h);
  fillRect(back, 0, lowerTopV, w, zCab - 1, lower);
  fillRect(back, 2, 1, w - 4, lowerTopV - 1, roof);
  fillRect(back, 3, 2, w - 6, Math.max(2, lowerTopV - 3), GLASS);
  fillRect(back, 1, h - 3, w - 2, 2, BUMPER);
  fillRect(back, 1, h - 5, 3, 2, TAILLIGHT);
  fillRect(back, w - 4, h - 5, 3, 2, TAILLIGHT);
  fillRect(back, Math.floor(w / 2) - 2, h - 4, 4, 1, WHITE);
  if (!isTrain) {
    fillRect(back, 1, h - 2, 3, 2, TIRE);
    fillRect(back, w - 4, h - 2, 3, 2, TIRE);
  }

  // オーバーハング/タイヤハウス削り込み (タイヤと地面の隙間)
  const carveVoxel = (x, y, z) => {
    if (!isTrain && z === 0) {
      const inFrontWheel = Math.abs(y - wfY) <= wheelRadius;
      const inRearWheel = Math.abs(y - wrY) <= wheelRadius;
      const isWheelX = x <= 2 || x >= w - 3;
      if (!((inFrontWheel || inRearWheel) && isWheelX)) {
        return false; // シャーシ底面を地面から 1px 浮かせる
      }
    }
    return true;
  };

  return {
    views: {
      top: quantizeCanvas(top),
      side: quantizeCanvas(side),
      front: quantizeCanvas(front),
      back: quantizeCanvas(back),
    },
    dims: { width: w, length: l, height: h, carveVoxel },
  };
}

export const VEHICLE_BLUEPRINTS = [
  {
    id: 'compact',
    name: 'コンパクトカー',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 20, l: 34, h: 13,
      bodyHex: '#38bdf8',
      cabinStartRatio: 0.18, cabinEndRatio: 0.72,
    }),
  },
  {
    id: 'sedan',
    name: '東京タクシー / セダン',
    generateDamaged: true,
    ...buildVehicleViews({
      w: 22, l: 40, h: 14,
      bodyHex: '#facc15',
      stripeHex: '#15803d',
      roofEquip: 'taxi',
    }),
  },
  {
    id: 'sports',
    name: 'スポーツクーペ',
    generateDamaged: true,
    ...buildVehicleViews({
      w: 22, l: 40, h: 12,
      bodyHex: '#ef4444',
      stripeHex: '#f8fafc',
      cabinStartRatio: 0.22, cabinEndRatio: 0.65,
      cabinHeightStart: 0.5,
    }),
  },
  {
    id: 'truck',
    name: '配送トラック',
    generateDamaged: true,
    ...buildVehicleViews({
      w: 24, l: 48, h: 18,
      bodyHex: '#e2e8f0',
      twoToneLowerHex: '#334155',
      cabinStartRatio: 0.06, cabinEndRatio: 0.94,
      cabinHeightStart: 0.35,
      stripeHex: '#0284c7',
    }),
  },
  {
    id: 'police',
    name: '警視庁パトカー',
    generateDamaged: true,
    ...buildVehicleViews({
      w: 22, l: 40, h: 15,
      bodyHex: '#f8fafc',
      twoToneLowerHex: '#1e293b',
      roofHex: '#f8fafc',
      roofEquip: 'siren',
    }),
  },
  {
    id: 'ambulance',
    name: '救急車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 24, l: 44, h: 17,
      bodyHex: '#f8fafc',
      stripeHex: '#dc2626',
      cabinStartRatio: 0.06, cabinEndRatio: 0.85,
      cabinHeightStart: 0.38,
      roofEquip: 'siren',
    }),
  },
  {
    id: 'firetruck',
    name: 'ポンプ消防車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 24, l: 50, h: 18,
      bodyHex: '#dc2626',
      cabinStartRatio: 0.08, cabinEndRatio: 0.92,
      cabinHeightStart: 0.38,
      roofEquip: 'ladder',
    }),
  },
  {
    id: 'swat',
    name: 'SWAT 装甲車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 26, l: 48, h: 19,
      bodyHex: '#334155',
      twoToneLowerHex: '#1e293b',
      cabinStartRatio: 0.1, cabinEndRatio: 0.86,
      cabinHeightStart: 0.42,
      roofEquip: 'siren',
    }),
  },
  {
    id: 'train',
    name: '山手線 E235系',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 28, l: 64, h: 20,
      bodyHex: '#d4d4d8',
      twoToneLowerHex: '#84cc16',
      roofHex: '#a1a1aa',
      stripeHex: '#84cc16',
      cabinStartRatio: 0.03, cabinEndRatio: 0.97,
      cabinHeightStart: 0.42,
      roofEquip: 'ac',
      isTrain: true,
    }),
  },
  {
    id: 'bus',
    name: '都営バス',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 24, l: 54, h: 19,
      bodyHex: '#22c55e',
      twoToneLowerHex: '#f8fafc',
      cabinStartRatio: 0.05, cabinEndRatio: 0.95,
      cabinHeightStart: 0.35,
      roofEquip: 'ac',
    }),
  },
  {
    id: 'taxi',
    name: 'タクシー',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 22, l: 40, h: 15,
      bodyHex: '#facc15',
      stripeHex: '#1e293b',
      roofEquip: 'siren',
    }),
  },
  {
    id: 'tv_van',
    name: 'TV中継車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 24, l: 46, h: 18,
      bodyHex: '#94a3b8',
      stripeHex: '#38bdf8',
      cabinStartRatio: 0.08, cabinEndRatio: 0.9,
      cabinHeightStart: 0.38,
      roofEquip: 'ac',
    }),
  },
  {
    id: 'agent_car',
    name: '特殊エージェント車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 22, l: 42, h: 14,
      bodyHex: '#0f172a',
      twoToneLowerHex: '#1e293b',
      roofEquip: 'siren',
    }),
  },
  {
    id: 'tank',
    name: '戦車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 28, l: 52, h: 18,
      bodyHex: '#3f6212',
      twoToneLowerHex: '#365314',
      cabinStartRatio: 0.2, cabinEndRatio: 0.8,
      cabinHeightStart: 0.5,
    }),
  },
  {
    id: 'apc',
    name: '装甲輸送車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 26, l: 48, h: 18,
      bodyHex: '#4d7c0f',
      twoToneLowerHex: '#365314',
      cabinStartRatio: 0.1, cabinEndRatio: 0.88,
      cabinHeightStart: 0.42,
    }),
  },
  {
    id: 'land_roamer',
    name: 'ランドローマー',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 23, l: 44, h: 17,
      bodyHex: '#65a30d',
      twoToneLowerHex: '#3f6212',
      cabinStartRatio: 0.12, cabinEndRatio: 0.85,
      cabinHeightStart: 0.44,
    }),
  },
  {
    id: 'armed_land_roamer',
    name: '武装ランドローマー',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 23, l: 44, h: 18,
      bodyHex: '#365314',
      twoToneLowerHex: '#1a2e05',
      cabinStartRatio: 0.12, cabinEndRatio: 0.85,
      cabinHeightStart: 0.44,
      roofEquip: 'siren',
    }),
  },
  {
    id: 'gang_car',
    name: '勢力専用車',
    generateDamaged: false,
    ...buildVehicleViews({
      w: 22, l: 42, h: 14,
      bodyHex: '#9333ea',
      stripeHex: '#facc15',
    }),
  },
];
