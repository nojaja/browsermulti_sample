import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import {
  computeInitialTrailerPose,
  detachTrailerPair,
  findReattachableTrailer,
  getTractorCouplerWorldPos,
  getTrailerKingpinWorldPos,
  resolveCouplingPair,
  stepAttachedTrailer,
  TRAILER_MAX_ARTICULATION_RAD,
  TRAILER_REATTACH_DISTANCE_METERS,
  tryAttachTrailerOnContact,
} from '../../../../../src/game-app/game/systems/vehicle/TrailerArticulation';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';

const COUPLER = VEHICLES.truck.trailer!.couplerOffsetMeters;
const KINGPIN = VEHICLES.truck_trailer.kingpinOffsetMeters!;
const AXLE = VEHICLES.truck_trailer.axleOffsetMeters!;

/**
 * トラクタヘッドを作る
 * @param x X座標
 * @param y Y座標
 * @param angle 向き
 * @param over 上書き
 * @returns トラクタ
 */
function makeTractor(x: number, y: number, angle: number, over: Partial<VehicleActor> = {}): VehicleActor {
  return Object.assign(createVehicleActor('truck', 'tr', 1, x, y, angle), over);
}

/**
 * キングピンが指定位置に来るトレーラを作る
 * @param x キングピンX
 * @param y キングピンY
 * @param angle 向き
 * @param over 上書き
 * @returns トレーラ
 */
function makeTrailerAt(x: number, y: number, angle: number, over: Partial<VehicleActor> = {}): VehicleActor {
  const cx = x - Math.cos(angle) * KINGPIN;
  const cy = y - Math.sin(angle) * KINGPIN;
  return Object.assign(createVehicleActor('truck_trailer', 'tl', 2, cx, cy, angle), over);
}

/** 高さ 0 の地面
 * @returns 地面高度
 */
const flat = (): number => 0;

describe('連結部の座標', () => {
  it('カプラとキングピンは車体の向きに沿って車体中心からずれる', () => {
    const c = getTractorCouplerWorldPos(makeTractor(10, 20, 0.5))!;
    expect(c.x).toBeCloseTo(10 + COUPLER * Math.cos(0.5), 10);
    expect(c.y).toBeCloseTo(20 + COUPLER * Math.sin(0.5), 10);
    const trailer = createVehicleActor('truck_trailer', 'tl', 2, 10, 20, 0.5);
    const k = getTrailerKingpinWorldPos(trailer)!;
    expect(k.x).toBeCloseTo(10 + KINGPIN * Math.cos(0.5), 10);
    expect(k.y).toBeCloseTo(20 + KINGPIN * Math.sin(0.5), 10);
  });

  it('連結部のない車両では座標も初期位置も求めない', () => {
    const taxi = createVehicleActor('taxi', 'tx', 3, 0, 0, 0);
    expect(getTractorCouplerWorldPos(taxi)).toBeNull();
    expect(getTrailerKingpinWorldPos(taxi)).toBeNull();
    expect(computeInitialTrailerPose(taxi, 'truck_trailer')).toBeNull();
    expect(computeInitialTrailerPose(makeTractor(0, 0, 0), 'taxi')).toBeNull();
  });
});

describe('detachTrailerPair: 切り離し', () => {
  it('別のトラクタが牽引中のトレーラには触らない', () => {
    const trailer = makeTrailerAt(0, 0, 0, { towingTractorId: 'other' });
    const tractor = makeTractor(0, 0, 0, { attachedTrailerId: 'tl' });
    detachTrailerPair(tractor, trailer);
    expect(tractor.attachedTrailerId).toBeNull();
    expect(trailer.towingTractorId).toBe('other');
  });

  it('トレーラが見つからなくてもトラクタ側は解除する', () => {
    const tractor = makeTractor(0, 0, 0, { attachedTrailerId: 'tl' });
    detachTrailerPair(tractor, null);
    expect(tractor.attachedTrailerId).toBeNull();
  });
});

describe('stepAttachedTrailer: 牽引', () => {
  it.each([
    ['ほぼ直進', 0.3, 0.1],
    ['π をまたぐ左曲がり', 3.0, -2.9],
    ['π をまたぐ右曲がり', -3.0, 2.9],
    ['何周も回った後', 0.3 + Math.PI * 6, 0.1],
  ])('%sでは後輪軸からカプラへの向きを新しい車体の向きにする', (_label, tractorAngle, trailerAngle) => {
    const tractor = makeTractor(50, 60, tractorAngle);
    const c = getTractorCouplerWorldPos(tractor)!;
    const trailer = makeTrailerAt(c.x - 0.3, c.y + 0.2, trailerAngle);
    const before = { x: trailer.x, y: trailer.y };
    const axleX = trailer.x + AXLE * Math.cos(trailerAngle);
    const axleY = trailer.y + AXLE * Math.sin(trailerAngle);
    stepAttachedTrailer(tractor, trailer, 0.05, flat);
    const want = Math.atan2(c.y - axleY, c.x - axleX);
    expect(Math.cos(trailer.angle - want)).toBeCloseTo(1, 10);
    expect(Math.abs(trailer.angle - tractorAngle)).toBeLessThan(TRAILER_MAX_ARTICULATION_RAD);
    const k = getTrailerKingpinWorldPos(trailer)!;
    expect(k.x).toBeCloseTo(c.x, 8);
    expect(k.y).toBeCloseTo(c.y, 8);
    expect(trailer.vx).toBeCloseTo((trailer.x - before.x) / 0.05, 8);
    expect(trailer.vy).toBeCloseTo((trailer.y - before.y) / 0.05, 8);
  });

  it.each([
    [2, 1],
    [-2, -1],
  ])('折れ角 %f rad は 82 度で止める', (rel, sign) => {
    const tractor = makeTractor(0, 0, 0.4);
    const c = getTractorCouplerWorldPos(tractor)!;
    const trailer = makeTrailerAt(c.x, c.y, 0.4 + rel);
    stepAttachedTrailer(tractor, trailer, 0.05, flat);
    expect(trailer.angle - 0.4).toBeCloseTo(sign * 1.4311699866, 8);
  });

  it('経過時間が 0 なら速度を変えない', () => {
    const tractor = makeTractor(0, 0, 0);
    const trailer = makeTrailerAt(5, 5, 0, { vx: 3, vy: 4 });
    stepAttachedTrailer(tractor, trailer, 0, flat);
    expect([trailer.vx, trailer.vy]).toEqual([3, 4]);
  });

  it('後輪軸がカプラと重なったら向きを保つ', () => {
    const tractor = makeTractor(0, 0, 0.2);
    const c = getTractorCouplerWorldPos(tractor)!;
    const angle = 0.9;
    const trailer = createVehicleActor(
      'truck_trailer',
      'tl',
      2,
      c.x - AXLE * Math.cos(angle),
      c.y - AXLE * Math.sin(angle),
      angle,
    );
    stepAttachedTrailer(tractor, trailer, 0.05, flat);
    expect(trailer.angle).toBeCloseTo(angle, 8);
  });

  it.each([
    [2, 5, 5],
    [5, 2, 5],
  ])('トラクタの高さ %f と地面 %f の高い方に乗り、走行状態を引き継ぐ', (z, ground, expected) => {
    const state: Partial<VehicleActor> = { vz: 1.5, braking: true, handbraking: true, skidding: true, tireCoat: 2 };
    const tractor = makeTractor(0, 0, 0, { z, ...state });
    const trailer = makeTrailerAt(0, 0, 0, { omega: 3 });
    stepAttachedTrailer(tractor, trailer, 0.05, () => ground);
    expect(trailer).toMatchObject({ z: expected, omega: 0, ...state });
  });

  it('連結部のない車両は動かさない', () => {
    const trailer = makeTrailerAt(3, 4, 0.5);
    const before = { x: trailer.x, y: trailer.y, angle: trailer.angle };
    stepAttachedTrailer(createVehicleActor('taxi', 'tx', 3, 0, 0, 0), trailer, 0.05, flat);
    expect(trailer).toMatchObject(before);
    const taxi = createVehicleActor('taxi', 'tx', 3, 7, 8, 0.5);
    stepAttachedTrailer(makeTractor(0, 0, 0), taxi, 0.05, flat);
    expect(taxi).toMatchObject({ x: 7, y: 8, angle: 0.5 });
  });
});

describe('resolveCouplingPair: 役割の判定', () => {
  const tractor = makeTractor(0, 0, 0);
  const trailer = makeTrailerAt(0, 0, 0);
  const taxi = createVehicleActor('taxi', 'tx', 3, 0, 0, 0);

  it('渡す順番によらずトラクタとトレーラを見分ける', () => {
    expect(resolveCouplingPair(tractor, trailer)).toEqual({ tractor, trailer });
    expect(resolveCouplingPair(trailer, tractor)).toEqual({ tractor, trailer });
  });

  it.each([
    ['トラクタと乗用車', tractor, taxi],
    ['乗用車とトラクタ', taxi, tractor],
    ['トレーラと乗用車', trailer, taxi],
    ['乗用車とトレーラ', taxi, trailer],
    ['爆発したトラクタ', makeTractor(0, 0, 0, { exploded: true }), trailer],
    ['爆発したトレーラ', tractor, makeTrailerAt(0, 0, 0, { exploded: true })],
  ])('%sは連結の組にならない', (_label, a, b) => {
    expect(resolveCouplingPair(a, b)).toBeNull();
    expect(tryAttachTrailerOnContact(a, b)).toBe(false);
  });
});

/**
 * カプラから指定量だけ離れた位置にキングピンを置いた組を作る
 * @param dx X方向のずれ
 * @param dy Y方向のずれ
 * @param tractorOver トラクタの上書き
 * @param trailerOver トレーラの上書き
 * @returns トラクタとトレーラ
 */
function pairAt(
  dx: number,
  dy: number,
  tractorOver: Partial<VehicleActor> = {},
  trailerOver: Partial<VehicleActor> = {},
) {
  const tractor = makeTractor(30, 40, 0, tractorOver);
  const c = getTractorCouplerWorldPos(tractor)!;
  return { tractor, trailer: makeTrailerAt(c.x + dx, c.y + dy, 0, trailerOver) };
}

const R = TRAILER_REATTACH_DISTANCE_METERS;

describe('接続部の距離による再連結', () => {
  it.each([
    ['縦横とも近い', 1.5, 1.5, true],
    ['縦に届く', 0, R - 0.01, true],
    ['横に届く', R - 0.01, 0, true],
    ['縦に遠い', 0, R + 0.01, false],
    ['横に遠い', R + 0.01, 0, false],
    ['斜めに遠い', 2, 2, false],
  ])('%s（ずれ %f, %f）なら連結 %s', (_label, dx, dy, expected) => {
    const near = pairAt(dx, dy);
    expect(findReattachableTrailer(near.tractor, [near.trailer])).toBe(expected ? near.trailer : null);
    expect(tryAttachTrailerOnContact(near.tractor, near.trailer)).toBe(expected);
  });

  it('判定距離ちょうどは連結する', () => {
    const tractor = makeTractor(-COUPLER, 0, 0);
    const c = getTractorCouplerWorldPos(tractor)!;
    expect(c).toEqual({ x: 0, y: 0 });
    const trailer = createVehicleActor('truck_trailer', 'tl', 2, -KINGPIN + 2, 0, 0);
    expect(findReattachableTrailer(tractor, [trailer], 2)).toBe(trailer);
    expect(tryAttachTrailerOnContact(tractor, trailer, 2)).toBe(true);
  });

  it.each([
    ['連結済みのトラクタ', { attachedTrailerId: 'x' }, {}],
    ['切り離しキー押下中', { detachTrailerHeld: true }, {}],
    ['爆発したトラクタ', { exploded: true }, {}],
    ['牽引中のトレーラ', {}, { towingTractorId: 'x' }],
    ['爆発したトレーラ', {}, { exploded: true }],
  ])('%sは近くても連結しない', (_label, tractorOver, trailerOver) => {
    const { tractor, trailer } = pairAt(0, 0, tractorOver, trailerOver);
    expect(findReattachableTrailer(tractor, [trailer])).toBeNull();
    expect(tryAttachTrailerOnContact(tractor, trailer)).toBe(false);
  });

  it('連結できない車両を飛ばして、最も近いトレーラを選ぶ', () => {
    const far = pairAt(0, 2);
    const near = pairAt(0, 1).trailer;
    const farther = pairAt(0, 2.2).trailer;
    const taxi = createVehicleActor('taxi', 'tx', 3, 30, 40, 0);
    const all = [far.tractor, taxi, far.trailer, near, farther];
    expect(findReattachableTrailer(far.tractor, all)).toBe(near);
  });

  it('連結部のない車両からは探さない', () => {
    const taxi = createVehicleActor('taxi', 'tx', 3, 0, 0, 0);
    expect(findReattachableTrailer(taxi, [makeTrailerAt(0, 0, 0)])).toBeNull();
  });
});
