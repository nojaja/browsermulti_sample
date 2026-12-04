// テンプレート: 車両のボクセルモデル → ソース一式（郵便軽バンの例。model_template_vehicle.py と同じ出力）
// コピーして ID_model.mjs とし、パレット・モデル・JSON を物体ごとに書き換える。ヘルパーと書き出し部は変更しない。
//   node ID_model.mjs <出力ディレクトリ>
// コピー先がこのスクリプトと別のディレクトリなら、下の import パスをこのディレクトリの voxel_model.mjs に直す。
// 塗った範囲 24x41x15 + 輪郭 → ゲーム内外形 26x43x17px（2.6×4.3×1.7m）
import path from 'node:path';
import process from 'node:process';
import { createModel, exportSources } from './voxel_model.mjs';

const ID = 'postvan';
const m = createModel(24, 43, 15); // W, L, H。x=0 が右側面、y=42 が前端、z=0 が接地
const { put, rect, body } = m;

// ===== パレット =====
const RED = [225, 0, 10], RED_D = [199, 2, 9], RED_DD = [104, 34, 37], RED_L = [234, 60, 64], RED_LL = [243, 104, 99];
const BLK = [42, 31, 34], GLS = [142, 108, 110], GLS_L = [182, 149, 148], WHT = [225, 214, 212], PWH = [255, 255, 254], CAB = [70, 50, 54];
const LAMP = [250, 240, 200], TAIL = [230, 40, 40];

// ===== モデル（前方 = y=42 側） =====
for (let z = 2; z < 10; z++) body(z, 1, 41, z < 5 ? RED_D : RED);
rect(1, 4, 19, 4, 38, BLK); // 車体下面
for (const z of [2, 3]) {
  rect(z, 2, 21, 41, 41, RED_DD); // バンパー
  rect(z, 2, 21, 1, 1, RED_DD);
}
for (const z of [5, 6]) rect(z, 7, 16, 41, 41, z === 5 ? BLK : RED_DD); // グリル
rect(4, 8, 15, 41, 41, BLK);
for (const z of [7, 8]) {
  // ヘッドライト（色を塗りつつ灯として登録）
  m.lightBox('head', 2, 5, 41, 41, z, z, LAMP);
  m.lightBox('head', 18, 21, 41, 41, z, z, LAMP);
  put(z, 1, 40, WHT);
  put(z, 22, 40, WHT);
}
put(8, 7, 41, PWH);
put(7, 7, 41, PWH); // 前面エンブレム
body(9, 1, 40, RED);
rect(9, 3, 20, 39, 40, RED_L); // ボンネット上面
rect(9, 0, 0, 35, 36, BLK);
rect(9, 23, 23, 35, 36, BLK); // ミラー
for (const x of [1, 22]) {
  // 側面ロゴ・ドア
  for (const y of [17, 18, 19, 20, 21]) put(8, x, y, PWH);
  for (const z of [5, 6, 7]) put(z, x, 19, PWH);
  for (const y of [18, 19, 20]) put(7, x, y, PWH);
  for (const y of [24, 25, 26, 27, 28]) put(6, x, y, WHT);
  put(6, x, 30, BLK);
  put(6, x, 22, BLK);
  for (let z = 3; z < 10; z++) if (m.get(x, 25, z)) put(z, x, 25, RED_D);
}
for (const z of [5, 6, 7]) {
  // テールランプ
  m.light('tail', z, 2, 1, TAIL);
  m.light('tail', z, 21, 1, TAIL);
}
rect(4, 9, 14, 1, 1, WHT); // ナンバー
const front = { 10: 38, 11: 36, 12: 34 }; // 窓の層（2px ずつ後退）
for (const [zs, fy] of Object.entries(front)) {
  const z = Number(zs);
  body(z, 1, fy, RED);
  rect(z, 2, 21, 2, fy - 1, CAB);
  rect(z, 3, 20, fy, fy, z < 12 ? GLS : GLS_L);
  put(z, 2, fy, BLK);
  put(z, 21, fy, BLK);
  rect(z, 5, 18, 1, 1, GLS);
  for (const x of [1, 22]) {
    for (const [a, b] of [[3, 11], [14, 23], [27, fy - 2]]) for (let y = a; y <= b; y++) put(z, x, y, z === 12 ? GLS_L : GLS);
  }
}
body(13, 1, 32, RED);
body(14, 2, 31, RED_L); // 屋根（短め）
for (const x of [4, 8, 12, 15, 19]) rect(14, x, x, 4, 29, RED_LL);
// 回転灯の例（緊急車両のみ。屋根の上に載せ、灯として登録する）
// m.lightBox('sirenFlash', 8, 15, 16, 18, 15 - 1, 15 - 1, [40, 80, 255]);  ← 層が足りなければ createModel の H を増やす

/**
 * 1 輪分のホイールを描画する。
 * @param y0 ホイール前端の Y 座標
 * @param xs 輪の X 座標列
 */
const drawWheel = (y0, xs) => {
  for (let z = 0; z < 5; z++) {
    const [ya, yb] = z === 0 || z === 4 ? [y0 + 1, y0 + 3] : [y0, y0 + 4];
    rect(z, xs[0], xs[xs.length - 1], ya, yb, BLK);
  }
  const xo = xs[0] < 12 ? xs[0] : xs[xs.length - 1];
  rect(1, xo, xo, y0 + 1, y0 + 3, WHT);
  rect(2, xo, xo, y0 + 1, y0 + 3, WHT);
  rect(3, xo, xo, y0 + 1, y0 + 3, WHT);
  put(2, xo, y0 + 2, GLS);
};

/**
 * 左右のホイールを描画する。
 * @param y0 ホイール前端の Y 座標
 */
const wheel = (y0) => {
  for (const xs of [[1, 2, 3], [20, 21, 22]]) drawWheel(y0, xs);
};
for (const y0 of [6, 31]) wheel(y0);

// ===== JSON（assets_src/<category>/<id>/<id>.json） =====
const json = {
  sprite: { slicer: 'cook', generateDamaged: true, bakeUiIcon: true },
  credit: { author: 'Project Team', license: 'Original', attributionRequired: false },
  spec: {
    name: '郵便配達バン',
    maxSpeed: 31,
    accel: 24,
    turnRate: 2.2,
    maxHp: 360,
    massRatio: 1.8,
    rearEndStability: 2.6,
    brakeFriction: 1.6,
    handbrakeSlide: 0.4,
    skidThreshold: 0.6,
    antiStrength: 0.8,
    colorHex: '#dc2626',
    widthMeters: 2.6, // = ゲーム内外形 px ÷ 10（書き出し時のログで確認）
    lengthMeters: 4.3,
    heightMeters: 1.7,
    specialAction: 'none',
  },
};

// ===== 書き出し（変更しない） =====
const outDir = path.resolve(process.argv[2] ?? `out/${ID}`);
await exportSources(m, { outDir, id: ID, json });
