/** 車両の地面に沿った描画姿勢 */
export interface VehicleGroundPose {
  /** 車両グループの高さ [m]（Three.js の Y） */
  y: number;
  /** 縦の傾き [rad]（正で前が上がる。ローカル Z 軸まわり） */
  pitch: number;
  /** 横の傾き [rad]（正で右側が下がる。ローカル X 軸まわり） */
  roll: number;
}

/** 接地しているとみなす地面からの高さ [m]（これより上はジャンプ中として傾けない） */
const GROUNDED_EPSILON = 0.15;

/**
 * 車両の地面に沿った描画姿勢
 * 車体の四隅（前後 ±全長/2・左右 ±幅/2）の地面の高さから、前後の差で縦の傾き、左右の差で横の傾きを求め、
 * 四隅の平均の高さに置く。地面がねじれていて平面に乗り切らないときは、どの隅も地面に埋まらないだけ持ち上げる。
 * 車両の物理（位置・衝突）は中心の接地高さのままで、描画だけを傾ける。坂道で水平の車体の上り側が地面に埋まるため。
 * ジャンプ中（地面から離れている）は傾けず、そのままの高さで描く。ただし水平の車体底面が地面に埋まるとき（坂の頂上から飛び出した直後）は埋まらないだけ持ち上げる。
 * @param groundAt 接地面の高さ (x, y) → z
 * @param x 車両の中心 X
 * @param y 車両の中心 Y
 * @param angle 車両の向き [rad]（前方 = (cos, sin)）
 * @param size 車体の表示サイズ [m]
 * @param size.lengthMeters 全長
 * @param size.widthMeters 幅
 * @param z 車両の高さ（物理）
 * @returns 描画姿勢
 */
/** 持ち上げ量計算の前後方向サンプル比率 */
const LIFT_F_STEPS = [-1, -0.5, 0, 0.5, 1] as const;
/** 持ち上げ量計算の左右方向サンプル比率 */
const LIFT_R_STEPS = [-1, 0, 1] as const;

/** 車両の地面に沿った描画姿勢（再利用バッファ付き） */
export interface VehicleGroundPoseWithCenter extends VehicleGroundPose {
  /** 車両中心の地面高さ [m] */
  centerY: number;
}

/**
 * 車両の地面に沿った描画姿勢を既存オブジェクトへ書き込む（ゼロアロケーション版）
 * @param groundAt 接地面の高さ (x, y) → z
 * @param x 車両の中心 X
 * @param y 車両の中心 Y
 * @param angle 車両の向き [rad]（前方 = (cos, sin)）
 * @param size 車体の表示サイズ [m]
 * @param size.lengthMeters 全長
 * @param size.widthMeters 幅
 * @param z 車両の高さ（物理）
 * @param out 書き込み先オブジェクト
 * @returns out（中心の地面高さも centerY に格納）
 */
export function computeVehicleGroundPoseInto(
  groundAt: (x: number, y: number) => number,
  x: number,
  y: number,
  angle: number,
  size: { lengthMeters: number; widthMeters: number },
  z: number,
  out: VehicleGroundPoseWithCenter,
): VehicleGroundPoseWithCenter {
  const center = groundAt(x, y);
  out.centerY = center;
  const hl = size.lengthMeters / 2;
  const hw = size.widthMeters / 2;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  if (z > center + GROUNDED_EPSILON) {
    // ジャンプ中は傾けない。ただし坂の頂上から飛び出した直後は車体の後ろ側がまだ頂上の上にあるため、
    // 水平の車体底面が地面に埋まらないだけ持ち上げる
    out.y = z + computeVehiclePoseLift(groundAt, x, y, fx, fy, hl, hw, z, center, 0, 1, 0, 1);
    out.pitch = 0;
    out.roll = 0;
    return out;
  }
  // 右方向 = 前方を 90° 回した (-sin, cos)
  const fl = groundAt(x + fx * hl + fy * hw, y + fy * hl - fx * hw);
  const fr = groundAt(x + fx * hl - fy * hw, y + fy * hl + fx * hw);
  const rl = groundAt(x - fx * hl + fy * hw, y - fy * hl - fx * hw);
  const rr = groundAt(x - fx * hl - fy * hw, y - fy * hl + fx * hw);
  const avg = (fl + fr + rl + rr) / 4;
  const halfRise = (fl + fr - rl - rr) / 4;
  const halfSide = (fr + rr - fl - rl) / 4;
  // 平面 (avg + halfRise × f + halfSide × r) に対して 3D 回転後の車体底面 15 点が地面に埋まらない持ち上げ量を求める
  const pitch = Math.atan2(halfRise * 2, size.lengthMeters);
  const roll = -Math.atan2(halfSide * 2, size.widthMeters);
  const sinP = Math.sin(pitch);
  const cosP = Math.cos(pitch);
  const sinR = Math.sin(roll);
  const cosR = Math.cos(roll);
  const lift = computeVehiclePoseLift(groundAt, x, y, fx, fy, hl, hw, avg, center, sinP, cosP, sinR, cosR);
  out.y = Math.max(0, z - center) + avg + lift;
  out.pitch = pitch;
  out.roll = roll;
  return out;
}

/**
 * 車両の地面に沿った描画姿勢
 * 車体の四隅（前後 ±全長/2・左右 ±幅/2）の地面の高さから、前後の差で縦の傾き、左右の差で横の傾きを求め、
 * 四隅の平均の高さに置く。地面がねじれていて平面に乗り切らないときは、どの隅も地面に埋まらないだけ持ち上げる。
 * 車両の物理（位置・衝突）は中心の接地高さのままで、描画だけを傾ける。坂道で水平の車体の上り側が地面に埋まるため。
 * ジャンプ中（地面から離れている）は傾けず、そのままの高さで描く。ただし水平の車体底面が地面に埋まるとき（坂の頂上から飛び出した直後）は埋まらないだけ持ち上げる。
 * @param groundAt 接地面の高さ (x, y) → z
 * @param x 車両の中心 X
 * @param y 車両の中心 Y
 * @param angle 車両の向き [rad]（前方 = (cos, sin)）
 * @param size 車体の表示サイズ [m]
 * @param size.lengthMeters 全長
 * @param size.widthMeters 幅
 * @param z 車両の高さ（物理）
 * @returns 描画姿勢
 */
export function computeVehicleGroundPose(
  groundAt: (x: number, y: number) => number,
  x: number,
  y: number,
  angle: number,
  size: { lengthMeters: number; widthMeters: number },
  z: number,
): VehicleGroundPose {
  const out: VehicleGroundPoseWithCenter = { y: 0, pitch: 0, roll: 0, centerY: 0 };
  computeVehicleGroundPoseInto(groundAt, x, y, angle, size, z, out);
  return { y: out.y, pitch: out.pitch, roll: out.roll };
}

/**
 * 3D回転後の車体底面15点が地面に埋まらないための最小持ち上げ量を計算する
 * @param groundAt 接地面の高さ取得関数
 * @param x 車両中心 X
 * @param y 車両中心 Y
 * @param fx 前方向ベクトル X
 * @param fy 前方向ベクトル Y
 * @param hl 半全長 [m]
 * @param hw 半車幅 [m]
 * @param avg 四隅平均高さ [m]
 * @param center 中心の地面高さ [m]
 * @param sinP sin(pitch)
 * @param cosP cos(pitch)
 * @param sinR sin(roll)
 * @param cosR cos(roll)
 * @returns 持ち上げ量 [m]
 */
function computeVehiclePoseLift(
  groundAt: (x: number, y: number) => number,
  x: number,
  y: number,
  fx: number,
  fy: number,
  hl: number,
  hw: number,
  avg: number,
  center: number,
  sinP: number,
  cosP: number,
  sinR: number,
  cosR: number,
): number {
  let lift = 0;
  for (let fi = 0; fi < LIFT_F_STEPS.length; fi++) {
    const f = LIFT_F_STEPS[fi];
    const lx = f * hl * cosP;
    const planeBase = avg + f * hl * sinP;
    for (let ri = 0; ri < LIFT_R_STEPS.length; ri++) {
      const r = LIFT_R_STEPS[ri];
      const lz = r * hw * cosR;
      const sample = f === 0 && r === 0 ? center : groundAt(x + fx * lx - fy * lz, y + fy * lx + fx * lz);
      const planeZ = planeBase - r * hw * sinR * cosP;
      if (sample - planeZ > lift) lift = sample - planeZ;
    }
  }
  return lift;
}
