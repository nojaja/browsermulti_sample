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
const GROUNDED_EPSILON = 0.05;

/**
 * 車両の地面に沿った描画姿勢
 * 車体の四隅（前後 ±全長/2・左右 ±幅/2）の地面の高さから、前後の差で縦の傾き、左右の差で横の傾きを求め、
 * 四隅の平均の高さに置く。地面がねじれていて平面に乗り切らないときは、どの隅も地面に埋まらないだけ持ち上げる。
 * 車両の物理（位置・衝突）は中心の接地高さのままで、描画だけを傾ける。坂道で水平の車体の上り側が地面に埋まるため。
 * ジャンプ中（地面から離れている）は傾けず、そのままの高さで描く。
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
  const center = groundAt(x, y);
  if (z > center + GROUNDED_EPSILON) return { y: z, pitch: 0, roll: 0 };
  const hl = size.lengthMeters / 2;
  const hw = size.widthMeters / 2;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  // 右方向 = 前方を 90° 回した (-sin, cos)
  /**
   * 車両ローカル座標系での地面高さを返す
   * @param f 前後方向比率（-1..1）
   * @param r 左右方向比率（-1..1）
   * @returns 地面の高さ [m]
   */
  const at = (f: number, r: number) => groundAt(x + fx * f * hl - fy * r * hw, y + fy * f * hl + fx * r * hw);
  const fl = at(1, -1);
  const fr = at(1, 1);
  const rl = at(-1, -1);
  const rr = at(-1, 1);
  const avg = (fl + fr + rl + rr) / 4;
  const halfRise = (fl + fr - rl - rr) / 4;
  const halfSide = (fr + rr - fl - rl) / 4;
  // 平面 (avg + halfRise × f + halfSide × r) より上に出る隅の分だけ持ち上げる
  const lift = Math.max(
    0,
    fl - (avg + halfRise - halfSide),
    fr - (avg + halfRise + halfSide),
    rl - (avg - halfRise - halfSide),
    rr - (avg - halfRise + halfSide),
  );
  return {
    y: z - center + avg + lift,
    pitch: Math.atan2(halfRise * 2, size.lengthMeters),
    roll: -Math.atan2(halfSide * 2, size.widthMeters),
  };
}
