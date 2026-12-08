/**
 * ハトの群れ（visual_update_daytime_tokyo_spec §9.5）
 *
 * 歩道・空き地の止まり場に 6〜14 羽の群れを置き、1 羽ずつ歩き回らせる。車両・人物が 6m 以内に来ても
 * 飛ぶのは 2 割だけで、飛んでもすぐに着地する。飛ばない鳥は走る車両に轢かれ、羽根が散る。
 * 各端末ローカルの演出なので同期しない。毎フレームの更新は割り当てを行わない。
 */

import { mulberry32 } from '../math/prng';
import { BIRD_APPEAR_STAGGER } from './birdSchedule';
import type { CrowPerchFn, CrowRoost, CrowThreat, FindCrowThreat } from './crows';

/** 鳥の状態（ground = 地上、hop = 短い飛行、leave = 時間外で飛び去る、dead = 轢かれて羽根が舞う、gone = 消えた） */
export type PigeonState = 'ground' | 'hop' | 'leave' | 'dead' | 'gone';

/** 1 羽 */
export interface PigeonBird {
  x: number;
  y: number;
  /** 足元の面の高さ [m] */
  groundZ: number;
  heading: number;
  /** 歩く目標 */
  tx: number;
  ty: number;
  /** 次に目標を変えるまで [s] */
  walkTimer: number;
  /** 次に「飛ぶか」を引き直すまで [s] */
  alertTimer: number;
  state: PigeonState;
  /** 今の状態になってからの時間 [s] */
  t: number;
  /** 飛ぶ向き */
  dirX: number;
  dirY: number;
  /** 羽ばたき・羽根の散り方の位相（0..1） */
  phase: number;
}

/** 群れ */
export interface PigeonFlock {
  state: 'present' | 'away';
  roost: number;
  birds: PigeonBird[];
  respawnTimer: number;
}

/** 描画用の 1 羽の姿勢 */
export interface PigeonPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  flying: boolean;
  /** テクスチャのコマ（0 翼を上げる・1 下げる・2 たたむ） */
  frame: number;
  heightAboveGround: number;
  groundZ: number;
}

/** 羽根 1 枚の姿勢 */
export interface FeatherPose {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** 車両の足元（轢く判定） */
export interface VehicleFootprint {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  /** 速さ [m/s]（後退は負） */
  speed: number;
}

/** 群れが参照する世界（描画側が与える） */
export interface PigeonWorld {
  /** 半径内の最寄りの車両・人物（カラスと同じ） */
  findThreat: FindCrowThreat;
  /** その点が走る車両の下か */
  vehicleCovers(x: number, y: number): boolean;
}

/** 群れの数・止まり場どうしの最小間隔 [m] */
export const PIGEON_FLOCK_COUNT = 16;
export const PIGEON_ROOST_MIN_SPACING = 30;
/** 群れの羽数・広がり [m] */
export const PIGEON_FLOCK_MIN = 6;
export const PIGEON_FLOCK_MAX = 14;
export const PIGEON_SCATTER_RADIUS = 3;
/** 歩く速さ [m/s]・目標を変える間隔 [s] */
export const PIGEON_WALK_SPEED = 0.35;
export const PIGEON_RETARGET_MIN = 2;
export const PIGEON_RETARGET_MAX = 5;
/** 驚く半径 [m]・飛ぶ確率・引き直しの間隔 [s] */
export const PIGEON_FLEE_RADIUS = 6;
export const PIGEON_FLY_CHANCE = 0.2;
export const PIGEON_ALERT_INTERVAL = 3;
/** 短い飛行の速さ [m/s]・時間 [s]・高さ [m] */
export const PIGEON_HOP_SPEED = 4.5;
export const PIGEON_HOP_DURATION = 1.4;
export const PIGEON_HOP_HEIGHT = 1.6;
/** 時間外に飛び去る速さ・上昇・消える距離 */
export const PIGEON_LEAVE_SPEED = 9;
export const PIGEON_LEAVE_CLIMB = 3;
export const PIGEON_LEAVE_DISTANCE = 80;
/** 轢く車両の最低の速さ [m/s]・車体の矩形を広げる量 [m] */
export const PIGEON_RUNOVER_MIN_SPEED = 2;
export const PIGEON_RUNOVER_MARGIN = 0.15;
/** 羽根の枚数・寿命 [s]・散る半径 [m]・舞い始める高さ [m] */
export const PIGEON_FEATHER_COUNT = 8;
export const PIGEON_FEATHER_LIFE = 2.5;
export const PIGEON_FEATHER_RADIUS = 1.2;
export const PIGEON_FEATHER_HEIGHT = 0.8;
/** 全羽が死んだ群れの再出現まで [s] */
export const PIGEON_RESPAWN_MIN = 20;
export const PIGEON_RESPAWN_MAX = 40;
/** 再出現する止まり場の周りに誰もいてはいけない半径 [m] */
const PIGEON_RESPAWN_CLEAR_RADIUS = 40;
/** 羽ばたきの速さ [回/s] */
export const PIGEON_FLAP_HZ = 7;
/** 地上の止まり場とみなす、止まる面と地面の高さの差の上限 [m] */
const GROUND_ROOST_MAX_RISE = 1;

/**
 * 候補から地上の止まり場を選ぶ（決定論的。互いに 30m 以上離す。屋上は使わない）
 * @param candidates 候補（カラスと同じ）
 * @param count 選ぶ数
 * @param seed 乱数の種
 * @returns 止まり場
 */
export function selectPigeonRoosts(candidates: readonly CrowRoost[], count: number, seed: number): CrowRoost[] {
  const ground = candidates.filter((c) => c.z - c.groundZ < GROUND_ROOST_MAX_RISE);
  const rand = mulberry32(seed ^ 0x9163);
  const order = ground.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const picked: CrowRoost[] = [];
  const minSq = PIGEON_ROOST_MIN_SPACING * PIGEON_ROOST_MIN_SPACING;
  for (const i of order) {
    if (picked.length >= count) break;
    const c = ground[i];
    if (picked.every((p) => (p.x - c.x) ** 2 + (p.y - c.y) ** 2 >= minSq)) picked.push(c);
  }
  return picked;
}

/**
 * 止まり場の周りの散らばった点を書く
 * @param roost 止まり場
 * @param rand 乱数
 * @param out 出力先（x, y）
 * @param out.x X
 * @param out.y Y
 */
function scatterPoint(roost: CrowRoost, rand: () => number, out: { x: number; y: number }): void {
  const a = rand() * Math.PI * 2;
  const r = Math.sqrt(rand()) * PIGEON_SCATTER_RADIUS;
  out.x = roost.x + Math.cos(a) * r;
  out.y = roost.y + Math.sin(a) * r;
}

/**
 * 止まり場に鳥を置き直す（地上・目標・時刻を初期化）
 * @param b 鳥
 * @param roost 止まり場
 * @param rand 乱数
 */
function placeBird(b: PigeonBird, roost: CrowRoost, rand: () => number): void {
  scatterPoint(roost, rand, b);
  b.tx = b.x;
  b.ty = b.y;
  b.groundZ = roost.z;
  b.heading = rand() * Math.PI * 2;
  b.walkTimer = rand() * PIGEON_RETARGET_MAX;
  b.alertTimer = 0;
  b.state = 'ground';
  b.t = 0;
}

/**
 * 群れを作る（止まり場 1 か所に 1 群れ）
 * @param roosts 止まり場
 * @param seed 乱数の種
 * @returns 群れ
 */
export function createPigeonFlocks(roosts: readonly CrowRoost[], seed: number): PigeonFlock[] {
  const rand = mulberry32(seed ^ 0x51ce);
  return roosts.map((roost, i) => {
    const n = PIGEON_FLOCK_MIN + Math.floor(rand() * (PIGEON_FLOCK_MAX - PIGEON_FLOCK_MIN + 1));
    const birds: PigeonBird[] = [];
    for (let k = 0; k < n; k++) {
      const b: PigeonBird = {
        x: 0,
        y: 0,
        groundZ: 0,
        heading: 0,
        tx: 0,
        ty: 0,
        walkTimer: 0,
        alertTimer: 0,
        state: 'ground',
        t: 0,
        dirX: 1,
        dirY: 0,
        phase: rand(),
      };
      placeBird(b, roost, rand);
      birds.push(b);
    }
    return { state: 'present', roost: i, birds, respawnTimer: 0 };
  });
}

/**
 * 車両がその点を轢くか（走っている車両の車体の矩形を各辺 0.15m 広げた中）
 * @param v 車両
 * @param x 点 X
 * @param y 点 Y
 * @returns 轢くなら true
 */
export function vehicleCoversPoint(v: VehicleFootprint, x: number, y: number): boolean {
  if (Math.abs(v.speed) < PIGEON_RUNOVER_MIN_SPEED) return false;
  const c = Math.cos(v.angle);
  const s = Math.sin(v.angle);
  const dx = x - v.x;
  const dy = y - v.y;
  const along = dx * c + dy * s;
  const across = -dx * s + dy * c;
  return (
    Math.abs(along) <= v.length / 2 + PIGEON_RUNOVER_MARGIN && Math.abs(across) <= v.width / 2 + PIGEON_RUNOVER_MARGIN
  );
}

/** 歩く目標の作業領域 */
const targetTmp = { x: 0, y: 0 };

/**
 * 地上の鳥を歩かせる（目標へ進み、時間が来たら群れの中の別の目標へ）
 * @param b 鳥
 * @param roost 止まり場
 * @param dt 経過時間
 * @param rand 乱数
 * @param perchAt 止まる面の高さ
 */
function walk(b: PigeonBird, roost: CrowRoost, dt: number, rand: () => number, perchAt: CrowPerchFn | null): void {
  b.walkTimer -= dt;
  if (b.walkTimer <= 0) {
    scatterPoint(roost, rand, targetTmp);
    b.tx = targetTmp.x;
    b.ty = targetTmp.y;
    b.walkTimer = PIGEON_RETARGET_MIN + rand() * (PIGEON_RETARGET_MAX - PIGEON_RETARGET_MIN);
  }
  const dx = b.tx - b.x;
  const dy = b.ty - b.y;
  const d = Math.hypot(dx, dy);
  if (d >= 1e-6) {
    const step = Math.min(d, PIGEON_WALK_SPEED * dt);
    b.x += (dx / d) * step;
    b.y += (dy / d) * step;
    b.heading = Math.atan2(dy, dx);
  }
  // 現在位置の路面（歩道なら点字ブロックより上の高さ）へ毎フレーム追従させ、目標点が車道に出て沈むのを防ぐ
  if (perchAt) b.groundZ = Math.max(roost.groundZ, perchAt(b.x, b.y));
}

/**
 * 飛び立たせる
 * @param b 鳥
 * @param state 飛び方
 * @param dx 向き X
 * @param dy 向き Y
 */
function launch(b: PigeonBird, state: 'hop' | 'leave', dx: number, dy: number): void {
  const len = Math.hypot(dx, dy);
  b.dirX = len > 1e-6 ? dx / len : 1;
  b.dirY = len > 1e-6 ? dy / len : 0;
  b.heading = Math.atan2(b.dirY, b.dirX);
  b.state = state;
  b.t = 0;
}

/** 1 羽の更新に使う共通の値 */
interface StepCtx {
  roost: CrowRoost;
  world: PigeonWorld;
  dt: number;
  rand: () => number;
  scratch: CrowThreat;
  active: boolean;
  perchAt: CrowPerchFn | null;
}

/**
 * 何もしない判定（初期値）
 * @returns 常に false
 */
function never(): boolean {
  return false;
}

/** 共通の値の使い回し（毎フレーム割り当てない） */
const stepCtx: StepCtx = {
  roost: { x: 0, y: 0, z: 0, groundZ: 0 },
  world: { findThreat: never, vehicleCovers: never },
  dt: 0,
  rand: Math.random,
  scratch: { x: 0, y: 0 },
  active: true,
  perchAt: null,
};

/**
 * 地上の鳥を 1 フレーム進める（轢かれる・驚く・歩く）
 * @param b 鳥
 * @param c 共通の値
 */
function stepGround(b: PigeonBird, c: StepCtx): void {
  if (!c.active) {
    const a = c.rand() * Math.PI * 2;
    launch(b, 'leave', Math.cos(a), Math.sin(a));
    return;
  }
  if (c.world.vehicleCovers(b.x, b.y)) {
    b.state = 'dead';
    b.t = 0;
    return;
  }
  b.alertTimer -= c.dt;
  if (b.alertTimer <= 0 && c.world.findThreat(b.x, b.y, PIGEON_FLEE_RADIUS, c.scratch)) {
    b.alertTimer = PIGEON_ALERT_INTERVAL;
    if (c.rand() < PIGEON_FLY_CHANCE) {
      launch(b, 'hop', b.x - c.scratch.x, b.y - c.scratch.y);
      return;
    }
  }
  walk(b, c.roost, c.dt, c.rand, c.perchAt);
}

/**
 * 飛び跳ねる鳥を進め、終わったら着地させる
 * @param b 鳥（t は進めた後）
 * @param c 共通の値
 */
function stepHop(b: PigeonBird, c: StepCtx): void {
  const step = Math.min(c.dt, Math.max(0, PIGEON_HOP_DURATION - (b.t - c.dt)));
  b.x += b.dirX * PIGEON_HOP_SPEED * step;
  b.y += b.dirY * PIGEON_HOP_SPEED * step;
  if (b.t < PIGEON_HOP_DURATION) return;
  b.state = 'ground';
  b.t = 0;
  b.tx = b.x;
  b.ty = b.y;
  if (c.perchAt) b.groundZ = Math.max(c.roost.groundZ, c.perchAt(b.x, b.y));
}

/**
 * 1 羽を 1 フレーム進める
 * @param b 鳥
 * @param c 共通の値
 */
function stepBird(b: PigeonBird, c: StepCtx): void {
  if (b.state === 'ground') {
    stepGround(b, c);
    return;
  }
  b.t += c.dt;
  if (b.state === 'hop') {
    stepHop(b, c);
  } else if (b.state === 'leave') {
    if (b.t * PIGEON_LEAVE_SPEED >= PIGEON_LEAVE_DISTANCE) b.state = 'gone';
  } else if (b.state === 'dead' && b.t >= PIGEON_FEATHER_LIFE) {
    b.state = 'gone';
  }
}

/**
 * 再出現する止まり場（今の止まり場以外で、周りに誰もいない所）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param world 世界
 * @param rand 乱数
 * @param scratch 作業領域
 * @returns 番号（無ければ -1）
 */
function pickRespawnRoost(
  flock: PigeonFlock,
  roosts: readonly CrowRoost[],
  world: PigeonWorld,
  rand: () => number,
  scratch: CrowThreat,
): number {
  const n = roosts.length;
  const start = Math.floor(rand() * n);
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (n > 1 && i === flock.roost) continue;
    const r = roosts[i];
    if (!world.findThreat(r.x, r.y, PIGEON_RESPAWN_CLEAR_RADIUS, scratch)) return i;
  }
  return -1;
}

/**
 * 全ての群れを画面外にする（時間外で始まったとき）
 * @param flocks 群れ
 */
export function hidePigeonFlocks(flocks: PigeonFlock[]): void {
  for (const f of flocks) {
    f.state = 'away';
    f.respawnTimer = 0;
    for (const b of f.birds) b.state = 'gone';
  }
}

/**
 * 時間に入ったとき、画面外の群れを 0〜3 秒ずつずらして現れるようにする
 * @param flocks 群れ
 * @param rand 乱数
 */
export function wakePigeonFlocks(flocks: PigeonFlock[], rand: () => number): void {
  for (const f of flocks) if (f.state === 'away') f.respawnTimer = rand() * BIRD_APPEAR_STAGGER;
}

/**
 * 画面外の群れを進める（時間が来たら別の止まり場に全羽を戻す）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param c 共通の値
 */
function updateAway(flock: PigeonFlock, roosts: readonly CrowRoost[], c: StepCtx): void {
  if (!c.active) return;
  flock.respawnTimer -= c.dt;
  if (flock.respawnTimer > 0) return;
  const next = pickRespawnRoost(flock, roosts, c.world, c.rand, c.scratch);
  if (next < 0) {
    flock.respawnTimer = 2;
    return;
  }
  flock.roost = next;
  flock.state = 'present';
  const roost = roosts[next];
  for (const b of flock.birds) {
    placeBird(b, roost, c.rand);
    if (c.perchAt) b.groundZ = Math.max(roost.groundZ, c.perchAt(b.x, b.y));
  }
}

/**
 * まだ消えていない鳥か（死んで羽根が舞っている間も含む）
 * @param b 鳥
 * @returns 消えていなければ true
 */
function isPresent(b: PigeonBird): boolean {
  return b.state !== 'gone';
}

/**
 * 群れを 1 フレーム進める（割り当てなし）
 * @param flock 群れ
 * @param roosts 止まり場
 * @param world 世界（脅威と轢く車両）
 * @param dt 経過時間 [s]
 * @param rand 乱数
 * @param scratch 作業領域
 * @param active 出る時間か
 * @param perchAt 止まる面の高さ（省略時は止まり場の高さ）
 */
export function updatePigeonFlock(
  flock: PigeonFlock,
  roosts: readonly CrowRoost[],
  world: PigeonWorld,
  dt: number,
  rand: () => number,
  scratch: CrowThreat,
  active: boolean,
  perchAt: CrowPerchFn | null = null,
): void {
  const roost = roosts[flock.roost];
  if (!roost) return;
  const c = stepCtx;
  c.roost = roost;
  c.world = world;
  c.dt = dt;
  c.rand = rand;
  c.scratch = scratch;
  c.active = active;
  c.perchAt = perchAt;
  if (flock.state === 'away') {
    updateAway(flock, roosts, c);
    return;
  }
  let anyLeft = false;
  for (const b of flock.birds) {
    if (b.state === 'gone') continue;
    stepBird(b, c);
    if (isPresent(b)) anyLeft = true;
  }
  if (anyLeft) return;
  flock.state = 'away';
  flock.respawnTimer = PIGEON_RESPAWN_MIN + rand() * (PIGEON_RESPAWN_MAX - PIGEON_RESPAWN_MIN);
}

/**
 * 1 羽の姿勢（割り当てなし）
 * @param b 鳥
 * @param time 経過時間 [s]（羽ばたき・首振り）
 * @param out 出力先
 * @returns 描くなら true（死んだ・消えた鳥は false）
 */
export function pigeonPose(b: PigeonBird, time: number, out: PigeonPose): boolean {
  if (b.state === 'dead' || b.state === 'gone') return false;
  out.x = b.x;
  out.y = b.y;
  out.groundZ = b.groundZ;
  let h = 0;
  if (b.state === 'hop') h = PIGEON_HOP_HEIGHT * Math.sin((Math.PI * Math.min(b.t, PIGEON_HOP_DURATION)) / PIGEON_HOP_DURATION);
  else if (b.state === 'leave') {
    out.x = b.x + b.dirX * PIGEON_LEAVE_SPEED * b.t;
    out.y = b.y + b.dirY * PIGEON_LEAVE_SPEED * b.t;
    h = PIGEON_LEAVE_CLIMB * b.t;
  }
  out.flying = b.state !== 'ground';
  out.z = b.groundZ + h;
  out.heightAboveGround = h;
  // 地上ではついばむ首振り（向きを小さく揺らす）
  out.heading = out.flying ? b.heading : b.heading + Math.sin(time * 3 + b.phase * 6.283) * 0.25;
  const f = time * PIGEON_FLAP_HZ + b.phase;
  const flap = f - Math.floor(f) < 0.5 ? 0 : 1;
  out.frame = out.flying ? flap : 2;
  return true;
}

/**
 * 0..1 の決定論的な値
 * @param a 入力
 * @returns 0..1
 */
function hash01(a: number): number {
  const v = Math.sin(a) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * 轢かれた鳥の羽根 1 枚の姿勢（散って舞い落ちる。割り当てなし）
 * @param b 鳥（死んだ場所・時間）
 * @param k 羽根の番号
 * @param t 死んでからの時間 [s]
 * @param out 出力先
 * @returns 描くなら true
 */
export function featherPose(b: PigeonBird, k: number, t: number, out: FeatherPose): boolean {
  if (b.state !== 'dead' || t >= PIGEON_FEATHER_LIFE) return false;
  const u = t / PIGEON_FEATHER_LIFE;
  const a = (k / PIGEON_FEATHER_COUNT) * Math.PI * 2 + b.phase * 6.283 + hash01(k * 12.9898 + b.phase * 78.233);
  const r = PIGEON_FEATHER_RADIUS * (0.3 + 0.7 * hash01(k * 39.3468 + b.phase * 11.135));
  // 散るのは最初の 1/3 で、そのあとはゆっくり舞い落ちる
  const spread = 1 - (1 - Math.min(1, u * 3)) ** 2;
  out.x = b.x + Math.cos(a) * r * spread;
  out.y = b.y + Math.sin(a) * r * spread;
  out.z = b.groundZ + 0.03 + PIGEON_FEATHER_HEIGHT * (1 - u) ** 1.5;
  out.heading = a + t * (k % 2 === 0 ? 2.5 : -2.5);
  return true;
}
