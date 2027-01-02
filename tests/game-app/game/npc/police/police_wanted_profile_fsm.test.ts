import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type { NpcDriverAI } from '../../../../../src/game-app/game/npc/NpcTypes';
import { assignPolicePursuitRoles } from '../../../../../src/game-app/game/npc/police/PolicePursuitTactics';
import { getPoliceWantedProfile } from '../../../../../src/game-app/game/npc/police/PoliceWantedProfile';
import { TileType } from '../../../../../src/map/MapData';
import { NORTH, patrol, pursuitWorld, stepCop, trackingDriver } from '../../../../helpers/game/policePursuitFixture';

const { lengthMeters: length, widthMeters: width } = VEHICLES.taxi;
const leadDistance = 1.42 * length;

/**
 * 指定ステートの警察車両とシナリオを用意する。
 * @param wanted 手配度
 * @param forward ターゲット基準の前方距離
 * @param lateral ターゲット基準の右方向距離
 * @param ai ドライバー状態の上書き
 * @param targetSpeed ターゲット速度
 * @returns シナリオと警察車両
 */
function copScene(wanted: number, forward: number, lateral: number, ai: Partial<NpcDriverAI>, targetSpeed = 12) {
  const scene = pursuitWorld(targetSpeed, wanted);
  const cop = patrol(
    'cop',
    forward,
    lateral,
    trackingDriver({ policeRole: 'LEAD_CUTTER', policeStateTimer: 0.1, policeRoleLockTimer: 0.5, ...ai }),
  );
  cop.vy = 8;
  return { scene, cop, ai: cop.aiDriver! };
}

/**
 * ターゲット基準の前方・右方向オフセットをワールド座標へ変換する（ターゲットは (40,40) 北向き）。
 * @param forward 前方距離
 * @param lateral 右方向距離
 * @returns ワールド座標
 */
function world(forward: number, lateral: number): [number, number] {
  return [40 - lateral, 40 + forward];
}

describe('手配度プロファイル（参照実装準拠の3段階）', () => {
  it.each([
    [1, 'LOW'],
    [2, 'LOW'],
    [3, 'HIGH'],
    [4, 'SWAT'],
    [6, 'SWAT'],
  ] as const)('Lv.%i は %s プロファイルになる', (level, tier) => {
    expect(getPoliceWantedProfile(level).tier).toBe(tier);
  });

  it('各段階の速度・幅寄せ・降車・徒歩突撃パラメータは仕様表どおり', () => {
    expect(getPoliceWantedProfile(2)).toEqual({
      tier: 'LOW',
      pursuitSpeedMult: 0.85,
      headOnSpeedMult: 0.9,
      ramForceScale: 0.52,
      ramRearOffset: 0.3,
      ramPushDepth: 1.33,
      ramYieldSec: 2.3,
      dismountDelaySec: 0.81,
      pedChargeSpeedMult: 0.78,
      pedBrakeDist: 10.2,
      pedIgnoreCurb: false,
    });
    expect(getPoliceWantedProfile(3)).toMatchObject({
      tier: 'HIGH',
      pursuitSpeedMult: 0.95,
      headOnSpeedMult: 0.98,
      ramForceScale: 1.25,
      ramRearOffset: -1.2,
      ramPushDepth: -0.74,
      ramYieldSec: null,
      pedBrakeDist: 4.7,
      pedIgnoreCurb: true,
    });
    expect(getPoliceWantedProfile(3).dismountDelaySec).toBeCloseTo(0.408);
    expect(getPoliceWantedProfile(5)).toMatchObject({
      pursuitSpeedMult: 1.0,
      headOnSpeedMult: 1.03,
      ramForceScale: 1.55,
      ramRearOffset: -0.9,
      ramPushDepth: -1.33,
      pedChargeSpeedMult: 1.22,
      pedBrakeDist: 5.3,
    });
    expect(getPoliceWantedProfile(5).dismountDelaySec).toBeCloseTo(0.27);
  });

  it.each([
    [2, 0.85],
    [3, 0.95],
    [4, 1.0],
  ])('Lv.%i の基本追尾速度倍率は %f', (wanted, expected) => {
    const { scene, cop } = copScene(wanted, -30, 0, { policeRole: 'REAR_PINCHER', policeTacticalState: 'PURSUE' });
    expect(stepCop(scene, cop).speedMult).toBeCloseTo(expected);
  });

  it('Lv.5 の対向迎撃速度倍率は 1.03', () => {
    const { scene, cop } = copScene(5, 16, 3, { policeTacticalState: 'HEAD_ON_INTERCEPT' });
    expect(stepCop(scene, cop).speedMult).toBeCloseTo(1.03);
  });
});

describe('SIDE_SWIPE_RAM（側方幅寄せ・体当たり）', () => {
  it.each([
    {
      name: '追越中に並走位置へ入ると幅寄せへ移行する',
      wanted: 3,
      forward: 0.5,
      lateral: 2,
      ai: { policeTacticalState: 'OVERTAKE_PASS', policeStateTimer: 0.3 },
      next: 'SIDE_SWIPE_RAM',
    },
    {
      name: '並走直後（0.35s 以下）は幅寄せへ移行しない',
      wanted: 3,
      forward: 0.5,
      lateral: 2,
      ai: { policeTacticalState: 'OVERTAKE_PASS', policeStateTimer: 0.2 },
      next: 'OVERTAKE_PASS',
    },
    {
      name: '譲歩済みの車両は幅寄せへ移行しない',
      wanted: 2,
      forward: 0.5,
      lateral: 2,
      ai: { policeTacticalState: 'OVERTAKE_PASS', policeStateTimer: 1, policeSideRamYielded: true },
      next: 'OVERTAKE_PASS',
    },
    {
      name: 'Lv.3 以降は時間経過で譲歩しない',
      wanted: 3,
      forward: 0,
      lateral: 2,
      ai: { policeTacticalState: 'SIDE_SWIPE_RAM', policeStateTimer: 5 },
      next: 'SIDE_SWIPE_RAM',
    },
    {
      name: '距離が 23.7m を超えたら追尾へ戻る',
      wanted: 3,
      forward: -24,
      lateral: 0,
      ai: { policeTacticalState: 'SIDE_SWIPE_RAM' },
      next: 'PURSUE',
    },
    {
      name: '前方へ抜けたらカットインする',
      wanted: 3,
      forward: leadDistance + 1,
      lateral: 0,
      ai: { policeTacticalState: 'SIDE_SWIPE_RAM' },
      next: 'CUT_IN_BLOCK',
    },
    {
      name: 'LEAD_CUTTER 以外になった車両は幅寄せを中止する',
      wanted: 3,
      forward: 0,
      lateral: 2,
      ai: { policeTacticalState: 'SIDE_SWIPE_RAM', policeRole: 'REAR_PINCHER' },
      next: 'PURSUE',
    },
  ] as const)('$name', ({ wanted, forward, lateral, ai, next }) => {
    const s = copScene(wanted, forward, lateral, ai);
    stepCop(s.scene, s.cop);
    expect(s.ai.policeTacticalState).toBe(next);
  });

  it.each([
    { wanted: 2, rear: 0.3, push: 1.33, speed: 0.85 * 1.04, boost: 1.2184, mass: 1.26 },
    { wanted: 3, rear: -1.2, push: -0.74, speed: 0.95 * 1.04, boost: 1.525, mass: 1.625 },
    { wanted: 4, rear: -0.9, push: -1.33, speed: 1.04, boost: 1.651, mass: 1.775 },
  ])('Lv.$wanted は側面へ食い込み、手配度別の強度で押し込む', ({ wanted, rear, push, speed, boost, mass }) => {
    const { scene, cop, ai } = copScene(wanted, 0, 2, { policeTacticalState: 'SIDE_SWIPE_RAM' });
    const step = stepCop(scene, cop);
    const [x, y] = world(rear + 2.7, push);
    expect(step.aimX).toBeCloseTo(x);
    expect(step.aimY).toBeCloseTo(y);
    expect(step.speedMult).toBeCloseTo(speed);
    expect(step.steerBoost).toBeCloseTo(boost);
    expect(step.ramMassMult).toBeCloseTo(mass);
    expect(step).toMatchObject({ braking: false, handbraking: false, skipObstacleAvoidance: true });
    expect(ai.policeTacticalState).toBe('SIDE_SWIPE_RAM');
  });

  it('周期的な引きのフェーズでは 2.07m×0.65 だけ外側へ離れる', () => {
    const { scene, cop } = copScene(3, 0, 2, {
      policeTacticalState: 'SIDE_SWIPE_RAM',
      policeStateTimer: 4 / 5.2 - 0.1,
    });
    const step = stepCop(scene, cop);
    expect(step.aimX).toBeCloseTo(world(1.5, -0.74 + 0.65 * 2.07)[0]);
  });

  it('左側にいる車両は左側から押し込み、並走圏外では横に並ぶ位置へ寄せる', () => {
    const { scene, cop } = copScene(3, -length, -2, { policeTacticalState: 'SIDE_SWIPE_RAM' });
    const step = stepCop(scene, cop);
    const [x, y] = world(-1.2 + 1.6, -width * 1.55);
    expect(step.aimX).toBeCloseTo(x);
    expect(step.aimY).toBeCloseTo(y);
    expect(step.speedMult).toBeCloseTo(0.95 * 1.12);
  });

  it('Lv.1〜2 は 2.3s 経過で幅寄せをやめて追越カットインへ譲歩し、追尾へ戻るまで再幅寄せしない', () => {
    const { scene, cop, ai } = copScene(2, 0, 2, { policeTacticalState: 'SIDE_SWIPE_RAM', policeStateTimer: 2.25 });
    stepCop(scene, cop);
    expect(ai).toMatchObject({ policeTacticalState: 'OVERTAKE_PASS', policeSideRamYielded: true });
    ai.policeStateTimer = 1;
    stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe('OVERTAKE_PASS');
    cop.y = 0;
    stepCop(scene, cop);
    expect(ai).toMatchObject({ policeTacticalState: 'PURSUE', policeSideRamYielded: false });
  });
});

describe('全ステート共通の割込み遷移', () => {
  it('徒歩プレイヤーを検知すると PED_CHARGE へ移行する', () => {
    const { scene, cop, ai } = copScene(3, -15, 0, { policeTacticalState: 'TAIL_SHADOW' }, 3);
    scene.target.vehicleId = null;
    stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe('PED_CHARGE');
  });

  it('乗車中のプレイヤーが近距離で停止しかけたら、ステート遷移直後でも即座に PIN_HOLD へ移り降車カウントを始める', () => {
    const { scene, cop, ai } = copScene(
      3,
      -6,
      0,
      { policeRole: 'REAR_PINCHER', policeTacticalState: 'TAIL_SHADOW', policeStateTimer: 0 },
      2,
    );
    stepCop(scene, cop);
    expect(ai).toMatchObject({ policeTacticalState: 'PIN_HOLD' });
    expect(ai.policePinCountdown).toBeCloseTo(0.1);
  });

  it('プレイヤー速度 2.5m/s 以上や 10.2m 以遠では PIN_HOLD へ割込まない', () => {
    const fresh = copScene(
      3,
      -6,
      0,
      { policeRole: 'REAR_PINCHER', policeTacticalState: 'TAIL_SHADOW', policeStateTimer: 1 },
      2.5,
    );
    stepCop(fresh.scene, fresh.cop);
    expect(fresh.ai.policeTacticalState).not.toBe('PIN_HOLD');
    const far = copScene(
      3,
      -11,
      0,
      { policeRole: 'REAR_PINCHER', policeTacticalState: 'TAIL_SHADOW', policeStateTimer: 1 },
      2,
    );
    stepCop(far.scene, far.cop);
    expect(far.ai.policeTacticalState).not.toBe('PIN_HOLD');
  });

  it('単純後方追尾モードでも徒歩突撃・降車系ステートは解除しない', () => {
    const { scene, cop, ai } = copScene(1, -15, 0, { policeTacticalState: 'PED_CHARGE' }, 3);
    scene.next.mockReturnValue(0);
    scene.target.vehicleId = null;
    stepCop(scene, cop);
    expect(ai).toMatchObject({ policeSimpleChaseMode: true, policeTacticalState: 'PED_CHARGE' });
  });
});

describe('PIN_HOLD からの手配度別降車', () => {
  it.each([
    { wanted: 2, countdown: 0.75, next: 'DISMOUNT_SURROUND' },
    { wanted: 2, countdown: 0.35, next: 'PIN_HOLD' },
    { wanted: 3, countdown: 0.35, next: 'DISMOUNT_SURROUND' },
    { wanted: 5, countdown: 0.2, next: 'DISMOUNT_SURROUND' },
  ] as const)('Lv.$wanted は降車カウント $countdown(+0.1)s で $next', ({ wanted, countdown, next }) => {
    const { scene, cop, ai } = copScene(
      wanted,
      5,
      0,
      { policeTacticalState: 'PIN_HOLD', policePinCountdown: countdown },
      1,
    );
    const step = stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe(next);
    expect(step.deployCrew ?? false).toBe(next === 'DISMOUNT_SURROUND');
  });

  it('プレイヤーも自車も動いている間は降車カウントが進まない', () => {
    const { scene, cop, ai } = copScene(3, 5, 0, { policeTacticalState: 'PIN_HOLD', policePinCountdown: 0.3 }, 5);
    stepCop(scene, cop);
    expect(ai.policePinCountdown).toBeCloseTo(0.3);
    expect(ai.policeTacticalState).toBe('PIN_HOLD');
  });
});

describe('PED_CHARGE / PED_BRAKE_DISMOUNT（徒歩プレイヤーへの車両突撃）', () => {
  /**
   * 徒歩のターゲット（北へ 3m/s）を追う PED_CHARGE 車両を用意する。
   * @param wanted 手配度
   * @param forward ターゲット基準の前方距離
   * @returns シナリオ
   */
  function charge(wanted: number, forward: number) {
    const s = copScene(wanted, forward, 0, { policeRole: 'PED_HUNTER', policeTacticalState: 'PED_CHARGE' }, 3);
    s.scene.target.vehicleId = null;
    return s;
  }

  it.each([
    { wanted: 2, speed: 0.85 * 0.78, skip: false },
    { wanted: 3, speed: 0.95 * 1.15, skip: true },
  ])('Lv.$wanted は予測位置へ突撃し、縁石無視は $skip', ({ wanted, speed, skip }) => {
    const { scene, cop, ai } = charge(wanted, -15);
    const step = stepCop(scene, cop);
    expect(step.aimX).toBeCloseTo(40);
    expect(step.aimY).toBeCloseTo(40 + 3 * 0.55);
    expect(step.speedMult).toBeCloseTo(speed);
    expect(step.skipObstacleAvoidance).toBe(skip);
    expect(ai.policeTacticalState).toBe('PED_CHARGE');
  });

  it('近距離では先読み時間を短くする', () => {
    const { scene, cop } = charge(3, -10);
    expect(stepCop(scene, cop).aimY).toBeCloseTo(40 + 3 * (10 / 23.7));
  });

  it('Lv.1〜2 は狙い点が車道外なら車両側へ遡った車道上を狙い、Lv.3 は歩道へ直接突撃する', () => {
    const low = charge(2, -15);
    low.scene.tiles[10 * 20 + 10] = TileType.SIDEWALK;
    expect(stepCop(low.scene, low.cop).aimY).toBeCloseTo(40 + 1.65 - 2);
    const high = charge(3, -15);
    high.scene.tiles[10 * 20 + 10] = TileType.SIDEWALK;
    expect(stepCop(high.scene, high.cop).aimY).toBeCloseTo(40 + 1.65);
  });

  it('車道が見つからない場合は元の狙い点へ突撃する', () => {
    const { scene, cop } = charge(1, -15);
    scene.tiles.fill(TileType.SIDEWALK);
    const step = stepCop(scene, cop);
    expect(step.aimX).toBeCloseTo(40);
    expect(step.aimY).toBeCloseTo(40 + 3 * 0.55);
  });

  it.each([
    { wanted: 2, forward: -9, next: 'PED_BRAKE_DISMOUNT' },
    { wanted: 3, forward: -9, next: 'PED_CHARGE' },
    { wanted: 3, forward: -4.5, next: 'PED_BRAKE_DISMOUNT' },
  ] as const)('Lv.$wanted は距離 $forward で $next', ({ wanted, forward, next }) => {
    const { scene, cop, ai } = charge(wanted, forward);
    stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe(next);
  });

  it('急停車中は車体を斜めに振ってハンドブレーキで止まり、停車すると降車する', () => {
    const { scene, cop, ai } = charge(3, -4);
    cop.x = 39.5;
    ai.policeTacticalState = 'PED_BRAKE_DISMOUNT';
    const braking = stepCop(scene, cop);
    expect(braking.desiredAngle).toBeCloseTo(NORTH - 0.9);
    expect(braking).toMatchObject({
      speedMult: 0,
      braking: true,
      handbraking: true,
      skidding: true,
      skipObstacleAvoidance: true,
    });
    expect(ai.policeTacticalState).toBe('PED_BRAKE_DISMOUNT');
    cop.vy = 2;
    const stop = stepCop(scene, cop);
    expect(stop).toMatchObject({ deployCrew: true, braking: true, speedMult: 0 });
    expect(ai.policeTacticalState).toBe('DISMOUNT_SURROUND');
  });

  it('左側から接近した車両は反対向きへ車体を振り、0.65s 経てば速度が残っても降車する', () => {
    const { scene, cop, ai } = charge(3, -4);
    cop.x = 42;
    ai.policeTacticalState = 'PED_BRAKE_DISMOUNT';
    expect(stepCop(scene, cop).desiredAngle).toBeCloseTo(NORTH + 0.9);
    ai.policeStateTimer = 0.6;
    stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe('DISMOUNT_SURROUND');
  });

  it.each(['PED_CHARGE', 'PED_BRAKE_DISMOUNT'] as const)('%s 中にプレイヤーが再乗車したら追尾へ戻る', (state) => {
    const { scene, cop, ai } = copScene(3, -15, 0, { policeTacticalState: state }, 12);
    stepCop(scene, cop);
    expect(ai.policeTacticalState).toBe('PURSUE');
  });

  it('未降車のまま DISMOUNT_SURROUND にある車両は停止して降車を要求する', () => {
    const { scene, cop } = copScene(3, -5, 0, { policeTacticalState: 'DISMOUNT_SURROUND' }, 0);
    expect(stepCop(scene, cop)).toMatchObject({ deployCrew: true, braking: true, speedMult: 0 });
  });

  it('封鎖拘束中（PIN_HOLD）に押されて逆向きになった車両は対向迎撃役へ再分類しない', () => {
    const { target } = pursuitWorld(12, 3);
    const pinned = patrol(
      'pinned',
      8,
      0,
      trackingDriver({ policeRole: 'LEAD_CUTTER', policeTacticalState: 'PIN_HOLD' }),
    );
    pinned.angle = -NORTH;
    assignPolicePursuitRoles([pinned], target, 12);
    expect(pinned.aiDriver?.policeRole).toBe('LEAD_CUTTER');
  });

  it('徒歩プレイヤーに対しては全有人車両に PED_HUNTER を割り当てる', () => {
    const { target } = pursuitWorld(3, 3);
    target.vehicleId = null;
    const a = patrol('a', 5, 0, trackingDriver({ policeRole: 'LEAD_CUTTER' }));
    const b = patrol('b', -5, 0, trackingDriver({ policeRole: 'REAR_PINCHER' }));
    const gone = patrol('gone', -5, 2, trackingDriver({ policeRole: 'REAR_PINCHER', crewDeployed: true }));
    assignPolicePursuitRoles([a, b, gone], target, 3);
    expect([a, b, gone].map((v) => v.aiDriver?.policeRole)).toEqual(['PED_HUNTER', 'PED_HUNTER', 'REAR_PINCHER']);
  });
});
