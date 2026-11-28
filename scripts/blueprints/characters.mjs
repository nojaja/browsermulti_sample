import {
  createCanvas,
  fillEllipse,
  fillRect,
  hexToRgba,
  quantizeCanvas,
} from '../lib/sprite_stack_pipeline.mjs';

const SKIN = hexToRgba('#fed7aa');
const SHOES = hexToRgba('#09090b');
const GUN_METAL = hexToRgba('#27272a');
const FLAME_ORANGE = hexToRgba('#f97316');
const ROCKET_GREEN = hexToRgba('#15803d');

/**
 * 人物素体 4面図ビルダー (16 x 16 x 8 層)
 * 仕様 5.1節準拠: 真上カメラでも頭・肩・武器シルエットを明瞭化
 */
function buildCharacterViews({ id, shirtHex, pantsHex, hairHex, hatHex = null }) {
  const w = 16;
  const l = 16;
  const h = 8;

  const shirt = hexToRgba(shirtHex);
  const pants = hexToRgba(pantsHex);
  const hair = hexToRgba(hairHex);
  const hat = hatHex ? hexToRgba(hatHex) : null;

  // TOP (16 x 16): +Yが前方
  const top = createCanvas(w, l);
  // 両肩・胴体 (横長楕円で真上から見分けやすく)
  fillEllipse(top, 8, 8, 6, 4, shirt);
  // 両手
  fillRect(top, 2, 7, 2, 3, SKIN);
  fillRect(top, 12, 7, 2, 3, SKIN);
  // 頭部・髪/帽子
  fillEllipse(top, 8, 8, 3.4, 3.4, hat ?? hair);
  // 顔（前方+Y側を少し見せる）
  fillRect(top, 6, 10, 4, 2, SKIN);

  // SIDE (16 x 8): 左端が前方
  const side = createCanvas(l, h);
  fillRect(side, 6, 6, 4, 2, SHOES);       // z=0..1 足元
  fillRect(side, 6, 4, 4, 2, pants);       // z=2..3 脚
  fillRect(side, 5, 2, 6, 2, shirt);       // z=4..5 胴・腕
  fillRect(side, 5, 0, 6, 2, hat ?? hair); // z=6..7 頭
  fillRect(side, 5, 1, 2, 1, SKIN);        // 顔側面

  // FRONT (16 x 8)
  const front = createCanvas(w, h);
  fillRect(front, 5, 6, 2, 2, SHOES);
  fillRect(front, 9, 6, 2, 2, SHOES);
  fillRect(front, 5, 4, 6, 2, pants);
  fillRect(front, 3, 2, 10, 2, shirt);
  fillRect(front, 2, 3, 2, 1, SKIN);
  fillRect(front, 12, 3, 2, 1, SKIN);
  fillRect(front, 5, 0, 6, 2, hat ?? hair);
  fillRect(front, 6, 1, 4, 1, SKIN);

  // BACK (16 x 8)
  const back = createCanvas(w, h);
  fillRect(back, 5, 6, 2, 2, SHOES);
  fillRect(back, 9, 6, 2, 2, SHOES);
  fillRect(back, 5, 4, 6, 2, pants);
  fillRect(back, 3, 2, 10, 2, shirt);
  fillRect(back, 5, 0, 6, 2, hat ?? hair);

  return {
    id,
    views: {
      top: quantizeCanvas(top),
      side: quantizeCanvas(side),
      front: quantizeCanvas(front),
      back: quantizeCanvas(back),
    },
    dims: { width: w, length: l, height: h },
  };
}

export const CHARACTER_BLUEPRINTS = [
  buildCharacterViews({ id: 'player_sky', shirtHex: '#38bdf8', pantsHex: '#1e293b', hairHex: '#451a03' }),
  buildCharacterViews({ id: 'player_rose', shirtHex: '#f43f5e', pantsHex: '#1e293b', hairHex: '#18181b' }),
  buildCharacterViews({ id: 'player_green', shirtHex: '#22c55e', pantsHex: '#3f3f46', hairHex: '#713f12' }),
  buildCharacterViews({ id: 'player_yellow', shirtHex: '#facc15', pantsHex: '#27272a', hairHex: '#451a03' }),
  buildCharacterViews({ id: 'player_purple', shirtHex: '#c084fc', pantsHex: '#1e293b', hairHex: '#18181b' }),
  buildCharacterViews({ id: 'player_orange', shirtHex: '#fb923c', pantsHex: '#334155', hairHex: '#451a03' }),
  buildCharacterViews({ id: 'ped_suit', shirtHex: '#475569', pantsHex: '#18181b', hairHex: '#18181b' }),
  buildCharacterViews({ id: 'ped_casual', shirtHex: '#f4f4f5', pantsHex: '#0284c7', hairHex: '#92400e' }),
  buildCharacterViews({ id: 'police_officer', shirtHex: '#0f172a', pantsHex: '#0f172a', hairHex: '#18181b', hatHex: '#1e293b' }),
];

/**
 * 歩行サイクル脚部差分スライス (16 x 16 x 4層: z=0..3)
 */
export function buildWalkLegLayers(pantsHex = '#1e293b') {
  const pants = hexToRgba(pantsHex);
  const frames = [
    { leftY: 8, rightY: 8 },   // walk_0: 直立
    { leftY: 11, rightY: 5 },  // walk_1: 左脚前
    { leftY: 8, rightY: 8 },   // walk_2: 中間
    { leftY: 5, rightY: 11 },  // walk_3: 右脚前
  ];

  return frames.map((f, idx) => {
    const sheet = createCanvas(16 * 4, 16);
    for (let z = 0; z < 4; z++) {
      const ox = z * 16;
      const col = z < 2 ? SHOES : pants;
      fillRect(sheet, ox + 5, f.leftY - 1, 2, 3, col);
      fillRect(sheet, ox + 9, f.rightY - 1, 2, 3, col);
    }
    return { id: `walk_${idx}`, sheet: quantizeCanvas(sheet), sliceW: 16, sliceH: 16, sliceCount: 4 };
  });
}

/**
 * 武器構え腕部差分スライス (16 x 16 x 2層: z=4..5)
 */
export function buildWeaponArmLayers() {
  const specs = [
    { id: 'weapon_fist', draw: (s, ox) => { fillRect(s, ox + 3, 9, 2, 3, SKIN); fillRect(s, ox + 11, 9, 2, 3, SKIN); } },
    { id: 'weapon_pistol', draw: (s, ox) => { fillRect(s, ox + 10, 9, 2, 3, SKIN); fillRect(s, ox + 10, 12, 2, 3, GUN_METAL); } },
    { id: 'weapon_dual_pistol', draw: (s, ox) => { fillRect(s, ox + 4, 9, 2, 3, SKIN); fillRect(s, ox + 4, 12, 2, 3, GUN_METAL); fillRect(s, ox + 10, 9, 2, 3, SKIN); fillRect(s, ox + 10, 12, 2, 3, GUN_METAL); } },
    { id: 'weapon_smg', draw: (s, ox) => { fillRect(s, ox + 9, 9, 3, 2, SKIN); fillRect(s, ox + 9, 11, 2, 4, GUN_METAL); } },
    { id: 'weapon_shotgun', draw: (s, ox) => { fillRect(s, ox + 8, 9, 4, 2, SKIN); fillRect(s, ox + 9, 10, 2, 6, GUN_METAL); } },
    { id: 'weapon_flamethrower', draw: (s, ox) => { fillRect(s, ox + 8, 9, 4, 2, SKIN); fillRect(s, ox + 9, 10, 3, 6, FLAME_ORANGE); } },
    { id: 'weapon_rocket', draw: (s, ox) => { fillRect(s, ox + 10, 7, 3, 8, ROCKET_GREEN); fillRect(s, ox + 10, 14, 3, 2, GUN_METAL); } },
  ];

  return specs.map((sp) => {
    const sheet = createCanvas(16 * 2, 16);
    for (let z = 0; z < 2; z++) {
      sp.draw(sheet, z * 16);
    }
    return { id: sp.id, sheet: quantizeCanvas(sheet), sliceW: 16, sliceH: 16, sliceCount: 2 };
  });
}
