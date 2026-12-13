/**
 * 車両で吹き飛ばせる配置物（カラーコーン・バリケード・スタンド看板。Phase 7 フィードバック）
 *
 * ゲームの進行に影響しない見た目だけの物。車両がぶつかると車両の速さに応じて跳ね飛ぶ（車両は減速しない）。
 * ホスト・ゲストがそれぞれ自分の画面のために計算し、同期しない。
 * 地面からの高さ（lift）で持つので、物理は地面の高さを知らなくてよい（描画時に地面の高さを足す）。
 * 状態の更新は割り当て無し。
 */

/** 配置物の種類 */
export type KnockableKind = 'cone' | 'barricade' | 'standSign';

/** 種類ごとの大きさ（長さ = 向きの方向・幅・高さ [m]）と重さ [kg] */
export interface KnockableShape {
  length: number;
  width: number;
  height: number;
  mass: number;
}

/** 種類ごとの既定の大きさ（バリケードの幅は配置で決める） */
export const KNOCKABLE_SHAPES: Readonly<Record<KnockableKind, KnockableShape>> = {
  cone: { length: 0.36, width: 0.36, height: 0.7, mass: 3 },
  barricade: { length: 0.45, width: 1.2, height: 0.85, mass: 12 },
  standSign: { length: 0.45, width: 0.6, height: 0.9, mass: 6 },
};

/** これより遅い車両は配置物を飛ばさない [m/s] */
export const KNOCK_MIN_SPEED = 1;
/** 重力 [m/s²] */
const GRAVITY = 9.8;
/** 地面の摩擦（速さが 1 秒で e^-k 倍）*/
const GROUND_FRICTION = 3.5;
/** 跳ね返り（落ちる速さに掛ける） */
const BOUNCE = 0.3;
/** これより遅く落ちたら跳ねない [m/s] */
const BOUNCE_MIN = 1.5;
/** 止まったとみなす速さ [m/s] */
const REST_SPEED = 0.15;
/** 倒れた角度（寝ている） */
export const FALLEN_TILT = Math.PI / 2;
/** 同じ配置物を続けて飛ばさない時間 [s] */
const KNOCK_COOLDOWN = 0.35;

/** 配置物の状態 */
export type KnockableState = 'home' | 'moving' | 'resting';

/** 吹き飛ばせる配置物 1 つ */
export interface KnockableProp {
  /** 一覧の中の番号（同期に使う） */
  index: number;
  kind: KnockableKind;
  length: number;
  width: number;
  height: number;
  mass: number;
  /** 色の番号（スタンド看板の色） */
  color: number;
  homeX: number;
  homeY: number;
  homeHeading: number;
  x: number;
  y: number;
  /** 地面からの高さ [m] */
  lift: number;
  heading: number;
  /** 倒れ具合（0 = 立っている、π/2 = 寝ている）*/
  tilt: number;
  vx: number;
  vy: number;
  vz: number;
  /** 向きの回る速さ [rad/s] */
  spin: number;
  /** 倒れる速さ [rad/s] */
  tiltRate: number;
  state: KnockableState;
  /** 止まってからの時間 [s]（元の場所へ戻すため） */
  restTimer: number;
  cooldown: number;
  /** 描画の更新が要るか */
  dirty: boolean;
}

/**
 * 配置物を作る
 * @param index 番号
 * @param kind 種類
 * @param x X
 * @param y Y
 * @param heading 向き [rad]
 * @param size 長さ・幅（省略時は種類の既定）
 * @param size.length 長さ [m]
 * @param size.width 幅 [m]
 * @param color 色の番号
 * @returns 配置物
 */
export function createKnockableProp(
  index: number,
  kind: KnockableKind,
  x: number,
  y: number,
  heading: number,
  size?: { length?: number; width?: number },
  color = 0,
): KnockableProp {
  const s = KNOCKABLE_SHAPES[kind];
  return {
    index,
    kind,
    length: size?.length ?? s.length,
    width: size?.width ?? s.width,
    height: s.height,
    mass: s.mass,
    color,
    homeX: x,
    homeY: y,
    homeHeading: heading,
    x,
    y,
    lift: 0,
    heading,
    tilt: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    tiltRate: 0,
    state: 'home',
    restTimer: 0,
    cooldown: 0,
    dirty: true,
  };
}

/**
 * 元の場所に戻す
 * @param p 配置物
 */
export function resetKnockableProp(p: KnockableProp): void {
  p.x = p.homeX;
  p.y = p.homeY;
  p.heading = p.homeHeading;
  p.lift = 0;
  p.tilt = 0;
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  p.spin = 0;
  p.tiltRate = 0;
  p.state = 'home';
  p.restTimer = 0;
  p.cooldown = 0;
  p.dirty = true;
}

/**
 * 当たり判定の半径（円で近似。細長い板は長さの半分より少し小さく）
 * @param p 配置物
 * @returns 半径 [m]
 */
export function knockableRadius(p: KnockableProp): number {
  return Math.max(p.width, p.length) * 0.45;
}

/** 車両の足元（向きのある矩形）と速度 */
export interface KnockerBody {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  vx: number;
  vy: number;
}

/**
 * 車両が配置物に触れているか（配置物を円で近似し、車両の矩形と比べる）
 * @param p 配置物
 * @param v 車両
 * @returns 触れていれば true
 */
export function vehicleTouchesKnockable(p: KnockableProp, v: KnockerBody): boolean {
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const dx = p.x - v.x;
  const dy = p.y - v.y;
  const lx = Math.abs(dx * c + dy * s) - v.length / 2;
  const ly = Math.abs(-dx * s + dy * c) - v.width / 2;
  return Math.hypot(Math.max(0, lx), Math.max(0, ly)) < knockableRadius(p);
}

/**
 * 車両がぶつかった配置物を飛ばす
 * @param p 配置物
 * @param v 車両
 * @param r1 0..1 の乱数（横へのそれ）
 * @param r2 0..1 の乱数（回転）
 * @returns 飛ばしたら true（遅すぎる・続けてぶつかった場合は false）
 */
export function knockKnockableProp(p: KnockableProp, v: KnockerBody, r1: number, r2: number): boolean {
  const speed = Math.hypot(v.vx, v.vy);
  if (speed < KNOCK_MIN_SPEED || p.cooldown > 0) return false;
  // 車両の中心から配置物へ向かう向きにも押し出す（正面だけでなく横に払う）
  const away = Math.atan2(p.y - v.y, p.x - v.x);
  const side = (r1 - 0.5) * 0.6 * speed;
  const push = 1.15 + 0.3 * r2;
  p.vx = v.vx * push + Math.cos(away) * speed * 0.25 - Math.sin(away) * side;
  p.vy = v.vy * push + Math.sin(away) * speed * 0.25 + Math.cos(away) * side;
  p.vz = Math.min(7, 1 + speed * 0.22) * (12 / (12 + p.mass * 0.4));
  p.spin = (r2 - 0.5) * 2 * (2 + speed * 0.5);
  p.tiltRate = speed > 3 ? 4 + speed * 0.4 : 2.5;
  p.state = 'moving';
  p.restTimer = 0;
  p.cooldown = KNOCK_COOLDOWN;
  p.dirty = true;
  return true;
}

/**
 * 配置物を 1 ステップ進める（飛んでいる・転がっている間だけ動く）
 * @param p 配置物
 * @param dt 経過時間 [s]
 */
export function stepKnockableProp(p: KnockableProp, dt: number): void {
  if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
  if (p.state !== 'moving') {
    if (p.state === 'resting') p.restTimer += dt;
    return;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.heading += p.spin * dt;
  p.tilt = Math.min(FALLEN_TILT, p.tilt + p.tiltRate * dt);
  p.vz -= GRAVITY * dt;
  p.lift += p.vz * dt;
  if (p.lift <= 0) touchGround(p, dt);
  p.dirty = true;
  if (p.lift === 0 && p.vz === 0 && Math.hypot(p.vx, p.vy) < REST_SPEED) settleKnockableProp(p);
}

/**
 * 地面に着いた配置物を跳ね返し、地面の摩擦で減速させる
 * @param p 配置物
 * @param dt 経過時間 [s]
 */
function touchGround(p: KnockableProp, dt: number): void {
  p.lift = 0;
  p.vz = p.vz < -BOUNCE_MIN ? -p.vz * BOUNCE : 0;
  const k = Math.exp(-GROUND_FRICTION * dt);
  p.vx *= k;
  p.vy *= k;
  p.spin *= k;
}

/**
 * 止まった配置物を休ませる（傾きかけなら寝かせるか立て直す）
 * @param p 配置物
 */
function settleKnockableProp(p: KnockableProp): void {
  p.vx = 0;
  p.vy = 0;
  p.spin = 0;
  p.tilt = p.tilt > 0.5 ? FALLEN_TILT : 0;
  p.tiltRate = 0;
  p.state = 'resting';
  p.restTimer = 0;
}

/** 工事現場の小物（domain/road/constructionSites.ts の ConstructionProp と同じ形） */
export interface ConstructionPropLike {
  kind: 'cone' | 'barricade';
  x: number;
  y: number;
  heading: number;
  length: number;
  width: number;
}

/**
 * 工事現場の小物から吹き飛ばせる配置物を作る
 * @param props 小物
 * @param out 追加先（番号は追加先の長さから振る）
 */
export function pushConstructionKnockables(props: readonly ConstructionPropLike[], out: KnockableProp[]): void {
  for (const p of props) {
    if (p.kind === 'cone') out.push(createKnockableProp(out.length, 'cone', p.x, p.y, p.heading));
    else
      out.push(createKnockableProp(out.length, 'barricade', p.x, p.y, p.heading, { length: p.length, width: p.width }));
  }
}
