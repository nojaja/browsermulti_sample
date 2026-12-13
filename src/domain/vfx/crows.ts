/**
 * カラスの群れ（visual_update_daytime_tokyo_spec §9.1）
 *
 * 屋上・街路の止まり場に 3〜8 羽の群れを置き、車両・人物が 12m 以内に近づくと
 * 近づいたものから遠ざかる向きへ飛び立って画面外へ去る。一定時間後に、近くに誰もいない別の止まり場へ再出現する。
 * 各端末ローカルの演出なので、同期はしない。毎フレームの更新は割り当てを行わない。
 */

import { mulberry32 } from '../math/prng';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER, type ShadowSunLike } from '../placement/projectedShadow';
import { BIRD_APPEAR_STAGGER } from './birdSchedule';

/** 止まり場 */
export interface CrowRoost {
  x: number;
  y: number;
  /** 止まる面の高さ（屋上なら屋上面、街路なら歩道面）[m] */
  z: number;
  /** 真下の地面の高さ（飛行中の影を落とす面）[m] */
  groundZ: number;
}

/** 群れの状態（perched = 止まっている、flying = 飛び去る途中、away = 画面外で再出現待ち） */
export type CrowFlockState = 'perched' | 'flying' | 'away';

/** 群れの 1 羽 */
export interface CrowBird {
  /** 止まり場の中心からのずれ [m] */
  ox: number;
  oy: number;
  /** 止まっているときの向き [rad] */
  heading: number;
  /** 羽ばたき・首振りの位相（0..1） */
  phase: number;
  /** 飛び立ちの遅れ [s]（群れが一度に飛ばず、ばらばらに飛び立つ） */
  delay: number;
  /** 止まっているときの高さ [m]（settleCrowFlock が足元の面から求める。NaN なら止まり場の高さ） */
  perchZ: number;
  /** 足元の面の高さ [m]（飛行中の影を落とす面。NaN なら止まり場の地面） */
  surfaceZ: number;
}

/** 止まる面の高さ（地点 → 鳥が立つ高さ）[m] */
export type CrowPerchFn = (x: number, y: number) => number;

/** 群れ */
export interface CrowFlock {
  state: CrowFlockState;
  /** 止まり場の番号 */
  roost: number;
  birds: CrowBird[];
  /** 飛び去る向き（単位ベクトル） */
  dirX: number;
  dirY: number;
  /** 飛び立ってからの経過時間 [s] */
  flightTime: number;
  /** 再出現までの残り時間 [s] */
  respawnTimer: number;
}

/** 1 羽の姿勢（描画用。出力先を使い回す） */
export interface CrowPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  /** 飛んでいるか（羽ばたきの 2 フレームを使う） */
  flying: boolean;
  /** 地面からの高さ [m]（飛行中の影のずれ） */
  heightAboveGround: number;
  groundZ: number;
}

/** 車両・人物がこの距離（水平）以内に来ると飛び立つ [m] */
export const CROW_FLEE_RADIUS = 12;
/** 群れの羽数 */
export const CROW_FLOCK_MIN = 3;
export const CROW_FLOCK_MAX = 8;
/** 群れの広がり（止まり場の中心からの半径）[m] */
export const CROW_SCATTER_RADIUS = 2.2;
/** 飛び立ちの遅れの最大 [s] */
export const CROW_TAKEOFF_STAGGER = 0.5;
/** 水平の飛行速度 [m/s] */
export const CROW_FLIGHT_SPEED = 11;
/** 上昇速度 [m/s] */
export const CROW_CLIMB_SPEED = 4;
/** 止まり場からの上昇の上限 [m] */
export const CROW_CRUISE_RISE = 22;
/** 止まり場からこれだけ離れたら画面外とみなして消す [m] */
export const CROW_AWAY_DISTANCE = 110;
/** 再出現までの時間 [s] */
export const CROW_RESPAWN_MIN = 8;
export const CROW_RESPAWN_MAX = 20;
/** 再出現する止まり場の周りに車両・人物がいてはいけない半径 [m] */
export const CROW_RESPAWN_CLEAR_RADIUS = 40;
/** 羽ばたきの速さ [回/s] */
export const CROW_FLAP_HZ = 5;
/** 止まり場どうしの最小間隔 [m] */
export const CROW_ROOST_MIN_SPACING = 30;

/** 最寄りの車両・人物の位置の出力先 */
export interface CrowThreat {
  x: number;
  y: number;
}

/**
 * 半径内で最寄りの車両・人物を探す関数（見つかれば out へ書いて true）
 * @param x 中心 X
 * @param y 中心 Y
 * @param radius 半径 [m]
 * @param out 見つかった位置の出力先
 * @returns 見つかれば true
 */
export type FindCrowThreat = (x: number, y: number, radius: number, out: CrowThreat) => boolean;

/**
 * 候補から最小間隔を保ってランダムに止まり場を選ぶ
 * @param candidates 候補配列
 * @param count 選ぶ数
 * @param minSpacing 最小間隔 [m]
 * @param rand 乱数
 * @returns 選ばれた止まり場
 */
export function selectSpacedRoosts(
  candidates: readonly CrowRoost[],
  count: number,
  minSpacing: number,
  rand: () => number,
): CrowRoost[] {
  const order = candidates.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const picked: CrowRoost[] = [];
  const minSq = minSpacing * minSpacing;
  for (const i of order) {
    if (picked.length >= count) break;
    const c = candidates[i];
    if (picked.every((p) => (p.x - c.x) ** 2 + (p.y - c.y) ** 2 >= minSq)) picked.push(c);
  }
  return picked;
}

/**
 * 候補から止まり場を選ぶ（決定論的。互いに CROW_ROOST_MIN_SPACING 以上離す）
 * @param candidates 候補（屋上・街路）
 * @param count 選ぶ数
 * @param seed 乱数の種
 * @returns 止まり場
 */
export function selectCrowRoosts(candidates: readonly CrowRoost[], count: number, seed: number): CrowRoost[] {
  return selectSpacedRoosts(candidates, count, CROW_ROOST_MIN_SPACING, mulberry32(seed ^ 0x5c0ffee));
}

/**
 * 1 羽を作る
 * @param rand 乱数
 * @returns 鳥
 */
function createBird(rand: () => number): CrowBird {
  const a = rand() * Math.PI * 2;
  const r = Math.sqrt(rand()) * CROW_SCATTER_RADIUS;
  return {
    ox: Math.cos(a) * r,
    oy: Math.sin(a) * r,
    heading: rand() * Math.PI * 2,
    phase: rand(),
    delay: rand() * CROW_TAKEOFF_STAGGER,
    perchZ: Number.NaN,
    surfaceZ: Number.NaN,
  };
}

/**
 * 群れを作る（止まり場 1 か所に 1 群れ。羽数は 3〜8 羽）
 * @param roosts 止まり場
 * @param seed 乱数の種
 * @returns 群れ
 */
export function createCrowFlocks(roosts: readonly CrowRoost[], seed: number): CrowFlock[] {
  const rand = mulberry32(seed ^ 0xc407);
  return roosts.map((_, roost) => {
    const n = CROW_FLOCK_MIN + Math.floor(rand() * (CROW_FLOCK_MAX - CROW_FLOCK_MIN + 1));
    const birds: CrowBird[] = [];
    for (let i = 0; i < n; i++) birds.push(createBird(rand));
    return { state: 'perched', roost, birds, dirX: 1, dirY: 0, flightTime: 0, respawnTimer: 0 };
  });
}

/**
 * 群れの各羽を足元の面に止まらせる（止まり場に着いたときに 1 度だけ呼ぶ）。
 * 羽は止まり場から最大 CROW_SCATTER_RADIUS 散らばるので、止まり場 1 点の高さでは
 * 坂や歩道の縁・点字ブロックで足元の面より低くなり、面の下に埋もれる。止まり場より低くはしない（屋上）。
 * @param flock 群れ
 * @param roost 止まり場
 * @param perchAt 止まる面の高さ
 */
export function settleCrowFlock(flock: CrowFlock, roost: CrowRoost, perchAt: CrowPerchFn): void {
  for (const b of flock.birds) {
    const z = perchAt(roost.x + b.ox, roost.y + b.oy);
    b.perchZ = Math.max(roost.z, z);
    b.surfaceZ = z;
  }
}

/**
 * 飛び立たせる（近づいたものから遠ざかる向きへ）
 * @param flock 群れ
 * @param roost 止まり場
 * @param threat 近づいたものの位置
 */
function takeOff(flock: CrowFlock, roost: CrowRoost, threat: CrowThreat): void {
  const dx = roost.x - threat.x;
  const dy = roost.y - threat.y;
  const len = Math.hypot(dx, dy);
  flock.dirX = len > 1e-3 ? dx / len : 1;
  flock.dirY = len > 1e-3 ? dy / len : 0;
  flock.state = 'flying';
  flock.flightTime = 0;
}

/**
 * 再出現する止まり場を選ぶ（今の止まり場以外で、周りに車両・人物がいない所）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param findThreat 車両・人物の探索
 * @param rand 乱数
 * @param scratch 探索結果の作業領域
 * @returns 止まり場の番号（無ければ -1）
 */
/**
 * 別の止まり場から脅威の無い場所をランダムに選ぶ
 * @param currentRoost 現在の止まり場番号
 * @param roosts 止まり場配列
 * @param clearRadius 脅威判定半径 [m]
 * @param findThreat 脅威検索関数
 * @param rand 乱数
 * @param scratch 探索結果の作業領域
 * @returns 止まり場の番号（無ければ -1）
 */
export function pickClearRespawnRoost(
  currentRoost: number,
  roosts: readonly CrowRoost[],
  clearRadius: number,
  findThreat: FindCrowThreat,
  rand: () => number,
  scratch: CrowThreat,
): number {
  const n = roosts.length;
  const start = Math.floor(rand() * n);
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (n > 1 && i === currentRoost) continue;
    const r = roosts[i];
    if (!findThreat(r.x, r.y, clearRadius, scratch)) return i;
  }
  return -1;
}

/**
 * 再出現先の止まり場をランダムに探す（今とは別で、周囲に脅威が無い場所）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param findThreat 車両・人物の探索
 * @param rand 乱数
 * @param scratch 探索結果の作業領域
 * @returns 止まり場の番号（無ければ -1）
 */
function pickRespawnRoost(
  flock: CrowFlock,
  roosts: readonly CrowRoost[],
  findThreat: FindCrowThreat,
  rand: () => number,
  scratch: CrowThreat,
): number {
  return pickClearRespawnRoost(flock.roost, roosts, CROW_RESPAWN_CLEAR_RADIUS, findThreat, rand, scratch);
}

/**
 * 画面外で待つ群れを進める（時間が来たら別の止まり場へ再出現。羽の並びも変える）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param findThreat 車両・人物の探索
 * @param dt 経過時間 [s]
 * @param rand 乱数
 * @param scratch 作業領域
 */
function updateAway(
  flock: CrowFlock,
  roosts: readonly CrowRoost[],
  findThreat: FindCrowThreat,
  dt: number,
  rand: () => number,
  scratch: CrowThreat,
): void {
  flock.respawnTimer -= dt;
  if (flock.respawnTimer > 0) return;
  const next = pickRespawnRoost(flock, roosts, findThreat, rand, scratch);
  if (next < 0) {
    flock.respawnTimer = CROW_RESPAWN_MIN * 0.25;
    return;
  }
  flock.roost = next;
  flock.state = 'perched';
  flock.flightTime = 0;
  for (const b of flock.birds) {
    b.heading = rand() * Math.PI * 2;
    b.delay = rand() * CROW_TAKEOFF_STAGGER;
  }
}

/**
 * 時間外になった群れを飛び去らせる（向きは乱数。§9.1 の時間帯）
 * @param flock 群れ
 * @param rand 乱数
 */
function dismiss(flock: CrowFlock, rand: () => number): void {
  const a = rand() * Math.PI * 2;
  flock.dirX = Math.cos(a);
  flock.dirY = Math.sin(a);
  flock.state = 'flying';
  flock.flightTime = 0;
}

/**
 * 全ての群れを画面外にする（時間外で始まったとき）
 * @param flocks 群れ
 */
export function hideCrowFlocks(flocks: CrowFlock[]): void {
  for (const f of flocks) {
    f.state = 'away';
    f.respawnTimer = 0;
  }
}

/**
 * 時間に入ったとき、画面外の群れを 0〜BIRD_APPEAR_STAGGER 秒ずつずらして現れるようにする
 * @param flocks 群れ
 * @param rand 乱数
 */
export function wakeCrowFlocks(flocks: CrowFlock[], rand: () => number): void {
  for (const f of flocks) if (f.state === 'away') f.respawnTimer = rand() * BIRD_APPEAR_STAGGER;
}

/**
 * 群れを 1 フレーム進める（割り当てなし）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param findThreat 車両・人物の探索
 * @param dt 経過時間 [s]
 * @param rand 乱数（再出現の時間・場所）
 * @param scratch 探索結果の作業領域
 * @param active 出る時間か（false なら止まっている群れは飛び去り、画面外の群れは戻らない）
 */
export function updateCrowFlock(
  flock: CrowFlock,
  roosts: readonly CrowRoost[],
  findThreat: FindCrowThreat,
  dt: number,
  rand: () => number,
  scratch: CrowThreat,
  active = true,
): void {
  const roost = roosts[flock.roost];
  if (!roost) return;
  if (flock.state === 'perched') {
    if (!active) dismiss(flock, rand);
    else if (findThreat(roost.x, roost.y, CROW_FLEE_RADIUS, scratch)) takeOff(flock, roost, scratch);
    return;
  }
  if (flock.state === 'away' && !active) return;
  if (flock.state === 'flying') {
    flock.flightTime += dt;
    if ((flock.flightTime - CROW_TAKEOFF_STAGGER) * CROW_FLIGHT_SPEED >= CROW_AWAY_DISTANCE) {
      flock.state = 'away';
      flock.respawnTimer = CROW_RESPAWN_MIN + rand() * (CROW_RESPAWN_MAX - CROW_RESPAWN_MIN);
    }
    return;
  }
  updateAway(flock, roosts, findThreat, dt, rand, scratch);
}

/**
 * 1 羽の姿勢を求める（割り当てなし）
 * 止まっている間はゆっくり首を振り、飛び立つと遅れの後に遠ざかる向きへ上昇しながら進む。
 * @param flock 群れ
 * @param bird 鳥
 * @param roost 止まり場
 * @param time 経過時間 [s]（首振り）
 * @param out 出力先
 * @returns 描くなら true（画面外で待つ群れは false）
 */
export function crowBirdPose(flock: CrowFlock, bird: CrowBird, roost: CrowRoost, time: number, out: CrowPose): boolean {
  if (flock.state === 'away') return false;
  const e = flock.state === 'flying' ? Math.max(0, flock.flightTime - bird.delay) : 0;
  const travel = e * CROW_FLIGHT_SPEED;
  // 飛んでいる間は少しずつ広がる
  const spread = 1 + e * 0.35;
  out.x = roost.x + bird.ox * spread + flock.dirX * travel;
  out.y = roost.y + bird.oy * spread + flock.dirY * travel;
  const baseZ = Number.isNaN(bird.perchZ) ? roost.z : bird.perchZ;
  out.z = baseZ + Math.min(CROW_CRUISE_RISE, e * CROW_CLIMB_SPEED);
  out.flying = e > 0;
  out.heading = out.flying
    ? Math.atan2(flock.dirY, flock.dirX)
    : bird.heading + Math.sin(time * 0.8 + bird.phase * 6.283) * 0.5;
  out.groundZ = Number.isNaN(bird.surfaceZ) ? roost.groundZ : Math.max(roost.groundZ, bird.surfaceZ);
  out.heightAboveGround = Math.max(0, out.z - out.groundZ);
  return true;
}

/**
 * 飛行中の影の位置のずれ（建物の投影影と同じ向き・長さ）
 * @param heightAboveGround 地面からの高さ [m]
 * @param out 出力先（x, y にずれを書く）
 * @param sun 今の太陽の影の向きと長さ（省略時は固定の太陽。visual_update_daytime_tokyo_spec §10.6）
 * @returns out
 */
export function crowShadowOffset(heightAboveGround: number, out: CrowThreat, sun?: ShadowSunLike): CrowThreat {
  const len = (sun ? sun.lengthPerMeter : SHADOW_LENGTH_PER_METER) * heightAboveGround;
  out.x = (sun ? sun.dirX : SHADOW_DIR.x) * len;
  out.y = (sun ? sun.dirY : SHADOW_DIR.y) * len;
  return out;
}

/**
 * 羽ばたきのフレーム（0 = 翼を上げる、1 = 翼を下げる、2 = 翼をたたむ）。頂点シェーダと同じ式
 * @param flying 飛んでいるか
 * @param time 経過時間 [s]
 * @param phase 位相（0..1）
 * @returns フレーム番号
 */
export function crowFlapFrame(flying: boolean, time: number, phase: number): number {
  if (!flying) return 2;
  const t = time * CROW_FLAP_HZ + phase;
  return t - Math.floor(t) < 0.5 ? 0 : 1;
}
