import {
  createCanvas,
  fillEllipse,
  fillRect,
  hexToRgba,
  quantizeCanvas,
} from '../lib/sprite_stack_pipeline.mjs';

const SKIN = hexToRgba('#fed7aa');
const SKIN_SHADOW = hexToRgba('#d69e70');
const SHOES = hexToRgba('#09090b');
const OUTLINE_DARK = hexToRgba('#18181b');
const GUN_DARK = hexToRgba('#09090b');
const GUN_METAL = hexToRgba('#27272a');
const GUN_LIGHT = hexToRgba('#52525b');
const FLAME_ORANGE = hexToRgba('#f97316');
const FLAME_DARK = hexToRgba('#7f1d1d');
const ROCKET_DARK = hexToRgba('#14532d');
const ROCKET_GREEN = hexToRgba('#15803d');
const ROCKET_LIGHT = hexToRgba('#22c55e');

/**
 * RGBA色を暗く（陰影化）した配列を返す。
 */
function shadeRgba(rgba, factor) {
  return [
    Math.max(0, Math.min(255, Math.round(rgba[0] * factor))),
    Math.max(0, Math.min(255, Math.round(rgba[1] * factor))),
    Math.max(0, Math.min(255, Math.round(rgba[2] * factor))),
    rgba[3],
  ];
}

/**
 * 人物素体 4面図ビルダー (16 x 16 x 20 層 = 実寸約 1.69m)
 * 仕様 5.1節準拠: 真上カメラでも頭・肩・袖・襟・陰影・武器シルエットを明瞭化しつつ、
 * 斜め視点（航空写真・ヘリ視点）や電動キックボード搭乗時に自然な人間頭身（約 1.7m）となる 20 層構成。
 */
function buildCharacterViews({ id, shirtHex, pantsHex, hairHex, hatHex = null }) {
  const w = 16;
  const l = 16;
  const h = 20;

  const shirt = hexToRgba(shirtHex);
  const shirtDark = shadeRgba(shirt, 0.65);
  const shirtLight = shadeRgba(shirt, 1.18);
  const pants = hexToRgba(pantsHex);
  const pantsDark = shadeRgba(pants, 0.7);
  const hair = hexToRgba(hairHex);
  const hairLight = shadeRgba(hair, 1.35);
  const hat = hatHex ? hexToRgba(hatHex) : null;
  const headBase = hat ?? hair;
  const headHighlight = hat ? shadeRgba(hat, 1.25) : hairLight;

  // TOP (16 x 16): +Yが前方
  const top = createCanvas(w, l);
  // 胴体・両肩の濃いベースシルエット（肩パッド風の立体感）
  fillEllipse(top, 8, 8, 6.4, 4.2, shirtDark);
  // 両肩・背中のメインシャツ色
  fillEllipse(top, 8, 8, 5.4, 3.4, shirt);
  // 肩上部ハイライト（真上からの視認性向上）
  fillRect(top, 4, 7, 2, 2, shirtLight);
  fillRect(top, 10, 7, 2, 2, shirtLight);
  // 両腕・袖＋手
  fillRect(top, 2, 6, 2, 3, shirtDark);
  fillRect(top, 12, 6, 2, 3, shirtDark);
  fillRect(top, 2, 8, 2, 2, SKIN);
  fillRect(top, 12, 8, 2, 2, SKIN);
  // 頭部・髪/帽子（後頭部に影、頭頂にハイライト）
  fillEllipse(top, 8, 8, 3.5, 3.5, OUTLINE_DARK);
  fillEllipse(top, 8, 8, 3.1, 3.1, headBase);
  fillRect(top, 6, 6, 4, 2, headHighlight);
  // 顔（前方+Y側）と鼻先アクセント
  fillRect(top, 6, 10, 4, 2, SKIN);
  fillRect(top, 7, 11, 2, 1, SKIN_SHADOW);

  // SIDE (16 x 20): 左端が前方、下端(v=19)が接地(z=0)
  const side = createCanvas(l, h);
  fillRect(side, 6, 18, 4, 2, SHOES);         // z=0..1 靴
  fillRect(side, 6, 11, 4, 7, pants);         // z=2..8 脚
  fillRect(side, 6, 14, 2, 2, pantsDark);     // 膝陰影
  fillRect(side, 6, 10, 4, 1, OUTLINE_DARK);  // z=9 腰ベルト
  fillRect(side, 5, 5, 6, 5, shirtDark);      // z=10..14 胴・腕ベース
  fillRect(side, 6, 5, 4, 5, shirt);          // 胴体側面
  fillRect(side, 5, 0, 6, 5, headBase);       // z=15..19 頭
  fillRect(side, 6, 0, 3, 2, headHighlight);  // 頭頂ハイライト
  fillRect(side, 5, 2, 2, 3, SKIN);           // 顔側面

  // FRONT (16 x 20)
  const front = createCanvas(w, h);
  fillRect(front, 5, 18, 2, 2, SHOES);
  fillRect(front, 9, 18, 2, 2, SHOES);
  fillRect(front, 5, 11, 2, 7, pants);
  fillRect(front, 9, 11, 2, 7, pants);
  fillRect(front, 5, 14, 2, 2, pantsDark);
  fillRect(front, 9, 14, 2, 2, pantsDark);
  fillRect(front, 5, 10, 6, 1, pants);
  fillRect(front, 7, 10, 2, 1, OUTLINE_DARK); // ベルトバックル
  fillRect(front, 3, 5, 10, 5, shirtDark);
  fillRect(front, 4, 5, 8, 5, shirt);
  fillRect(front, 7, 5, 2, 2, shirtLight);    // 襟元
  fillRect(front, 2, 7, 2, 3, SKIN);
  fillRect(front, 12, 7, 2, 3, SKIN);
  fillRect(front, 5, 0, 6, 5, headBase);
  fillRect(front, 6, 2, 4, 3, SKIN);

  // BACK (16 x 20)
  const back = createCanvas(w, h);
  fillRect(back, 5, 18, 2, 2, SHOES);
  fillRect(back, 9, 18, 2, 2, SHOES);
  fillRect(back, 5, 11, 2, 7, pantsDark);
  fillRect(back, 9, 11, 2, 7, pantsDark);
  fillRect(back, 5, 10, 6, 1, pantsDark);
  fillRect(back, 3, 5, 10, 5, shirtDark);
  fillRect(back, 4, 5, 8, 5, shirt);
  fillRect(back, 5, 0, 6, 5, headBase);
  fillRect(back, 6, 0, 4, 2, headHighlight);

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

/**
 * 人物素体 倒れ・スタン状態 4面図ビルダー (16 x 20 x 4 層)
 * 参考動画のスタン姿勢のように、地面に大の字に手足を広げたシルエットと陰影を生成する。
 */
function buildDownedCharacterViews({ id, shirtHex, pantsHex, hairHex, hatHex = null }) {
  const w = 16;
  const l = 20;
  const h = 4;

  const shirt = hexToRgba(shirtHex);
  const shirtDark = shadeRgba(shirt, 0.65);
  const shirtLight = shadeRgba(shirt, 1.18);
  const pants = hexToRgba(pantsHex);
  const pantsDark = shadeRgba(pants, 0.7);
  const hair = hexToRgba(hairHex);
  const hat = hatHex ? hexToRgba(hatHex) : null;
  const headBase = hat ?? hair;

  // TOP (16 x 20): +Yが前方（頭側）
  const top = createCanvas(w, l);
  // 外向きに開いた靴（足先: y=0..2）
  fillRect(top, 3, 0, 3, 2, SHOES);
  fillRect(top, 10, 0, 3, 2, SHOES);
  // 少し開いて倒れた脚（y=2..8）＋膝の陰影
  fillRect(top, 4, 2, 3, 6, pantsDark);
  fillRect(top, 5, 3, 2, 4, pants);
  fillRect(top, 9, 2, 3, 6, pantsDark);
  fillRect(top, 9, 3, 2, 4, pants);
  // 腰ベルト
  fillRect(top, 5, 8, 6, 1, OUTLINE_DARK);
  // 胴体（y=9..14）肩と胸の立体感
  fillEllipse(top, 8, 11.2, 4.5, 3.2, shirtDark);
  fillEllipse(top, 8, 11.2, 3.6, 2.5, shirt);
  fillRect(top, 6, 10, 4, 2, shirtLight);
  // 左右に大きく投げ出された腕・袖・手
  fillRect(top, 2, 9, 3, 2, shirtDark);
  fillRect(top, 1, 10, 2, 2, SKIN);
  fillRect(top, 0, 11, 2, 1, SKIN_SHADOW);
  fillRect(top, 11, 8, 3, 2, shirtDark);
  fillRect(top, 13, 9, 2, 2, SKIN);
  fillRect(top, 14, 10, 2, 1, SKIN_SHADOW);
  // 頭部（y=14..19）
  fillEllipse(top, 8, 16.2, 3.1, 3.0, OUTLINE_DARK);
  fillEllipse(top, 8, 16.2, 2.7, 2.6, headBase);
  // 上を向いた顔と顎影
  fillRect(top, 6, 15, 4, 2, SKIN);
  fillRect(top, 7, 15, 2, 1, SKIN_SHADOW);

  // SIDE (20 x 4): 左端(u=0)が前方(y=19)、下端(v=3)が接地(z=0)
  const side = createCanvas(l, h);
  fillRect(side, 2, 2, 18, 2, pantsDark);
  fillRect(side, 6, 2, 6, 2, shirtDark);
  fillRect(side, 17, 2, 3, 2, SHOES);
  fillRect(side, 1, 0, 5, 2, headBase);
  fillRect(side, 2, 0, 3, 1, SKIN);
  fillRect(side, 6, 0, 6, 2, shirt);

  // FRONT (16 x 4): 頭側から見た断面
  const front = createCanvas(w, h);
  fillRect(front, 1, 2, 14, 2, shirtDark);
  fillRect(front, 5, 0, 6, 2, headBase);
  fillRect(front, 6, 0, 4, 1, SKIN);

  // BACK (16 x 4): 足側から見た断面
  const back = createCanvas(w, h);
  fillRect(back, 1, 2, 14, 2, pantsDark);
  fillRect(back, 3, 2, 3, 2, SHOES);
  fillRect(back, 10, 2, 3, 2, SHOES);
  fillRect(back, 5, 0, 6, 2, shirt);

  return {
    id: `${id}_downed`,
    views: {
      top: quantizeCanvas(top),
      side: quantizeCanvas(side),
      front: quantizeCanvas(front),
      back: quantizeCanvas(back),
    },
    dims: { width: w, length: l, height: h },
  };
}

const CHARACTER_SPECS = [
  // 他の色は assets_src/characters/player/player_palette.png で定義する（部位ごとの色がすべて異なる緑を元にする）
  { id: 'player', shirtHex: '#22c55e', pantsHex: '#3f3f46', hairHex: '#713f12' },
  { id: 'ped_suit', shirtHex: '#475569', pantsHex: '#18181b', hairHex: '#18181b' },
  { id: 'ped_casual', shirtHex: '#f4f4f5', pantsHex: '#0284c7', hairHex: '#92400e' },
  { id: 'police_officer', shirtHex: '#0f172a', pantsHex: '#0f172a', hairHex: '#18181b', hatHex: '#1e293b' },
];

export const CHARACTER_BLUEPRINTS = CHARACTER_SPECS.map(buildCharacterViews);
export const DOWNED_CHARACTER_BLUEPRINTS = CHARACTER_SPECS.map(buildDownedCharacterViews);

/**
 * 歩行サイクル脚部差分スライス (16 x 16 x 9層: z=0..8)
 * 4フレームすべて異なる明確なステップ幅と靴先・膝の陰影を持たせ、股関節付近は胴体へ自然につなげる。
 */
export function buildWalkLegLayers(pantsHex = '#1e293b') {
  const pants = hexToRgba(pantsHex);
  const pantsDark = shadeRgba(pants, 0.72);
  const frames = [
    { leftY: 8, rightY: 8, leftLen: 3, rightLen: 3 },    // walk_0: 直立ニュートラル
    { leftY: 12, rightY: 2, leftLen: 4, rightLen: 4 },   // walk_1: 左脚大きく前、右脚大きく後
    { leftY: 6, rightY: 10, leftLen: 3, rightLen: 3 },   // walk_2: 中間クロス（右脚前寄り）
    { leftY: 2, rightY: 12, leftLen: 4, rightLen: 4 },   // walk_3: 右脚大きく前、左脚大きく後
  ];

  const sliceCount = 9;
  return frames.map((f, idx) => {
    const sheet = createCanvas(16 * sliceCount, 16);
    for (let z = 0; z < sliceCount; z++) {
      const ox = z * 16;
      const col = z < 2 ? SHOES : z < 5 ? pantsDark : pants;
      // 股関節に近い上層 (z=6..8) ほど歩幅を中心(y=8)へ寄せて胴体と自然につなげる
      const blend = z >= 6 ? (9 - z) / 4 : 1;
      const ly = Math.round(8 + (f.leftY - 8) * blend);
      const ry = Math.round(8 + (f.rightY - 8) * blend);
      fillRect(sheet, ox + 5, ly - 1, 2, f.leftLen, col);
      fillRect(sheet, ox + 9, ry - 1, 2, f.rightLen, col);
    }
    return { id: `walk_${idx}`, sheet: quantizeCanvas(sheet), sliceW: 16, sliceH: 16, sliceCount };
  });
}

/**
 * 武器構え腕部差分スライス (16 x 16 x 5層: z=10..14)
 * 素手・拳銃・SMG・ショットガン・火炎放射器・ロケットランチャーの立体造形ディテール。
 */
export function buildWeaponArmLayers() {
  const specs = [
    {
      id: 'weapon_fist',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 2, 8, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 2, 9, 2, 2, SKIN);
        fillRect(s, ox + 12, 8, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 12, 9, 2, 2, SKIN);
      },
    },
    {
      id: 'weapon_bike_grip',
      zRange: [0, 2],
      draw: (s, ox) => {
        // バイク乗車姿勢: 両肩から前方の左右ハンドルグリップ (y=13..15) へ両腕を伸ばして握る
        fillRect(s, ox + 2, 8, 2, 4, SKIN_SHADOW);
        fillRect(s, ox + 2, 9, 2, 3, SKIN);
        fillRect(s, ox + 3, 12, 2, 4, SKIN_SHADOW);
        fillRect(s, ox + 3, 13, 2, 3, SKIN);
        fillRect(s, ox + 12, 8, 2, 4, SKIN_SHADOW);
        fillRect(s, ox + 12, 9, 2, 3, SKIN);
        fillRect(s, ox + 11, 12, 2, 4, SKIN_SHADOW);
        fillRect(s, ox + 11, 13, 2, 3, SKIN);
      },
    },
    {
      id: 'weapon_fist_w1',
      zRange: [1, 3],
      draw: (s, ox) => {
        // 左脚前(walk_1)に合わせて左手後ろ・右手前
        fillRect(s, ox + 2, 4, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 2, 4, 2, 2, SKIN);
        fillRect(s, ox + 12, 11, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 12, 12, 2, 2, SKIN);
      },
    },
    {
      id: 'weapon_fist_w2',
      zRange: [1, 3],
      draw: (s, ox) => {
        // 中間クロス(walk_2)に合わせて左手やや前・右手やや後
        fillRect(s, ox + 2, 9, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 2, 10, 2, 2, SKIN);
        fillRect(s, ox + 12, 6, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 12, 6, 2, 2, SKIN);
      },
    },
    {
      id: 'weapon_fist_w3',
      zRange: [1, 3],
      draw: (s, ox) => {
        // 右脚前(walk_3)に合わせて左手前・右手後ろ
        fillRect(s, ox + 2, 11, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 2, 12, 2, 2, SKIN);
        fillRect(s, ox + 12, 4, 2, 3, SKIN_SHADOW);
        fillRect(s, ox + 12, 4, 2, 2, SKIN);
      },
    },
    {
      id: 'weapon_pistol',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 10, 9, 2, 3, SKIN);
        fillRect(s, ox + 10, 12, 2, 3, GUN_METAL);
        fillRect(s, ox + 10, 14, 1, 1, GUN_LIGHT);
      },
    },
    {
      id: 'weapon_dual_pistol',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 3, 9, 2, 3, SKIN);
        fillRect(s, ox + 3, 12, 2, 3, GUN_METAL);
        fillRect(s, ox + 4, 14, 1, 1, GUN_LIGHT);
        fillRect(s, ox + 11, 9, 2, 3, SKIN);
        fillRect(s, ox + 11, 12, 2, 3, GUN_METAL);
        fillRect(s, ox + 11, 14, 1, 1, GUN_LIGHT);
      },
    },
    {
      id: 'weapon_smg',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 9, 9, 3, 2, SKIN);
        fillRect(s, ox + 9, 10, 2, 5, GUN_DARK);
        fillRect(s, ox + 10, 11, 1, 4, GUN_LIGHT);
      },
    },
    {
      id: 'weapon_shotgun',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 8, 9, 4, 2, SKIN);
        fillRect(s, ox + 9, 9, 2, 7, GUN_DARK);
        fillRect(s, ox + 10, 11, 1, 4, GUN_LIGHT);
      },
    },
    {
      id: 'weapon_flamethrower',
      zRange: [1, 3],
      draw: (s, ox) => {
        fillRect(s, ox + 8, 9, 4, 2, SKIN);
        fillRect(s, ox + 9, 10, 3, 5, FLAME_ORANGE);
        fillRect(s, ox + 9, 10, 1, 4, FLAME_DARK);
        fillRect(s, ox + 10, 14, 2, 2, GUN_METAL);
      },
    },
    {
      id: 'weapon_rocket',
      zRange: [2, 4],
      draw: (s, ox) => {
        // 肩に担ぐ両手＋緑色バズーカ砲身＋ハイライト＋後端排気フレア・先端弾頭口
        fillRect(s, ox + 8, 8, 3, 2, SKIN);          // 左添え手
        fillRect(s, ox + 11, 10, 2, 2, SKIN);         // 右グリップ手
        fillRect(s, ox + 10, 5, 3, 10, ROCKET_DARK);  // 砲身ベース
        fillRect(s, ox + 10, 6, 2, 8, ROCKET_GREEN);  // 砲身本体
        fillRect(s, ox + 11, 7, 1, 6, ROCKET_LIGHT);  // 上面ハイライト
        fillRect(s, ox + 9, 4, 5, 2, GUN_METAL);      // 後端排気フレア
        fillRect(s, ox + 10, 14, 3, 2, GUN_DARK);     // 先端発射口
        fillRect(s, ox + 11, 15, 1, 1, GUN_LIGHT);    // 口元ハイライト
      },
    },
  ];

  const sliceCount = 5;
  return specs.map((sp) => {
    const sheet = createCanvas(16 * sliceCount, 16);
    for (let z = sp.zRange[0]; z <= sp.zRange[1]; z++) {
      sp.draw(sheet, z * 16);
    }
    return { id: sp.id, sheet: quantizeCanvas(sheet), sliceW: 16, sliceH: 16, sliceCount };
  });
}
