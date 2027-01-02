import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG } from '../../../src/game-app/game/config/gameConfig';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { setupPlayerWorld, TEST_DT, tickPlayer } from '../../helpers/world/worldStateTestKit';

/**
 * WorldState のプレイヤー更新（徒歩のタンク操作・ダイレクト操作の旋回、帯電接触、救急車回復、修理ショップ）を
 * 平坦な公園マップ上で 1 フレームずつ検証する。
 */

const DT = TEST_DT;
const setup = setupPlayerWorld;
const tick = tickPlayer;

describe('WorldState 徒歩タンク操作の速度', () => {
  it('接地中の後退は前進と同じ歩行速度で、向きと逆方向へ進む', () => {
    const { world, p } = setup();
    p.angle = 0.5;
    tick(world, { moveY: 1, actions: InputAction.TANK_MODE });
    expect(p.vx).toBeCloseTo(-Math.cos(0.5) * PLAYER_CONFIG.walkSpeed, 6);
    expect(p.vy).toBeCloseTo(-Math.sin(0.5) * PLAYER_CONFIG.walkSpeed, 6);
  });

  it('接地中の前進は全速で、前後入力を離すとその場で止まる', () => {
    const { world, p } = setup();
    p.angle = 1.0;
    tick(world, { moveY: -1, actions: InputAction.TANK_MODE });
    expect(p.vx).toBeCloseTo(Math.cos(1.0) * PLAYER_CONFIG.walkSpeed, 6);
    expect(p.vy).toBeCloseTo(Math.sin(1.0) * PLAYER_CONFIG.walkSpeed, 6);
    tick(world, { actions: InputAction.TANK_MODE });
    expect(p.vx).toBe(0);
    expect(p.vy).toBe(0);
  });

  it('空中で前後入力が無いときは水平の速さを保ったまま向きだけ変わる', () => {
    const { world, p } = setup();
    p.angle = 0;
    p.z += 5;
    p.vx = 3;
    p.vy = 4;
    tick(world, { moveX: 1, actions: InputAction.TANK_MODE });
    const angle = 4.2 * DT;
    expect(p.angle).toBeCloseTo(angle, 6);
    expect(p.vx).toBeCloseTo(Math.cos(angle) * 5, 6);
    expect(p.vy).toBeCloseTo(Math.sin(angle) * 5, 6);
  });

  it('空中でも前後入力があれば入力どおりの速さになる', () => {
    const { world, p } = setup();
    p.angle = 0;
    p.z += 5;
    p.vx = 0;
    p.vy = 9;
    tick(world, { moveY: 1, actions: InputAction.TANK_MODE });
    expect(p.vx).toBeCloseTo(-PLAYER_CONFIG.walkSpeed, 6);
    expect(p.vy).toBeCloseTo(0, 6);
  });
});

describe('WorldState 徒歩ダイレクト操作の旋回', () => {
  it('照準との角度差が 1 フレームの旋回上限以内なら照準角へそろい、超えると上限分だけ回る', () => {
    const { world, p } = setup();
    p.angle = 2.0;
    tick(world, { aimAngle: 2.1 });
    expect(p.angle).toBeCloseTo(2.1, 6);

    p.angle = 2.0;
    tick(world, { aimAngle: 3.0 });
    expect(p.angle).toBeCloseTo(2.0 + Math.PI * 4 * DT, 6);

    p.angle = 2.0;
    tick(world, { aimAngle: 1.0 });
    expect(p.angle).toBeCloseTo(2.0 - Math.PI * 4 * DT, 6);
  });

  it('ダッシュ入力中は走行速度、無ければ歩行速度で入力方向へ進む', () => {
    const { world, p } = setup();
    tick(world, { moveX: 1, actions: InputAction.SPRINT });
    expect(p.vx).toBeCloseTo(PLAYER_CONFIG.sprintSpeed, 6);
    tick(world, { moveY: 1 });
    expect(p.vy).toBeCloseTo(PLAYER_CONFIG.walkSpeed, 6);
    expect(p.vx).toBe(0);
  });
});

describe('WorldState 帯電（ElectroFingers）の接触判定', () => {
  /**
   * 帯電中のプレイヤーと、指定距離に置いた相手プレイヤーを用意する
   * @param distance 2人の距離 [m]
   * @returns ワールド・帯電プレイヤー・相手
   */
  function setupElectro(distance: number) {
    const { world, p } = setup();
    const other = world.addPlayer('p2', 'Bob', false);
    other.invulnTimer = 0;
    other.x = p.x + distance;
    other.y = p.y;
    other.z = p.z;
    p.electroTimer = 10;
    return { world, p, other };
  }

  it('1.2m 以内の相手に 50 ダメージとスタンを与え、帯電側にクールダウンが付く', () => {
    const { world, p, other } = setupElectro(1.1);
    tick(world);
    expect(other.hp).toBe(PLAYER_CONFIG.maxHp - 50);
    expect(other.stunTimer).toBeGreaterThan(0);
    expect(p.electroCooldown).toBeGreaterThan(0);
  });

  it('1.2m より遠い相手、乗車中の相手、クールダウン中・乗車中の帯電側では感電しない', () => {
    const far = setupElectro(1.25);
    tick(far.world);
    expect(far.other.hp).toBe(PLAYER_CONFIG.maxHp);

    const riding = setupElectro(0.5);
    riding.other.vehicleId = 'veh_dummy';
    tick(riding.world);
    expect(riding.other.hp).toBe(PLAYER_CONFIG.maxHp);

    const cooling = setupElectro(0.5);
    cooling.p.electroCooldown = 0.5;
    tick(cooling.world);
    expect(cooling.other.hp).toBe(PLAYER_CONFIG.maxHp);
  });
});

describe('WorldState 運転中の救急車回復と修理ショップ', () => {
  /**
   * プレイヤーを指定車種の運転席に乗せる
   * @param world ワールド
   * @param p プレイヤー
   * @param category 車種
   * @returns 車両
   */
  function drive(world: WorldState, p: PlayerEntity, category: 'ambulance' | 'taxi') {
    const v = world.spawnVehicle(category, p.x, p.y, 0);
    v.driverId = p.id;
    p.vehicleId = v.id;
    return v;
  }

  it('救急車を運転中は毎秒 5 ずつ最大 HP まで回復し、普通車では回復しない', () => {
    const { world, p } = setup();
    drive(world, p, 'ambulance');
    p.hp = 50;
    tick(world);
    expect(p.hp).toBeCloseTo(50 + 5 * DT, 6);
    p.hp = PLAYER_CONFIG.maxHp - 0.01;
    tick(world);
    expect(p.hp).toBe(PLAYER_CONFIG.maxHp);

    const other = setup();
    drive(other.world, other.p, 'taxi');
    other.p.hp = 50;
    tick(other.world);
    expect(other.p.hp).toBe(50);
  });

  it('手配中に修理ショップ 4.5m 以内へ入ると 1000 点で修理・消火・手配解除される', () => {
    const { world, p } = setup();
    const v = drive(world, p, 'taxi');
    world.map.paintShops.push({ x: v.x + 4, y: v.y });
    p.score = 1500;
    p.wantedLevel = 2;
    v.hp = v.maxHp / 2;
    v.isSmoking = true;
    v.isBurning = true;
    tick(world);
    expect(p.score).toBe(500);
    expect(v.hp).toBe(v.maxHp);
    expect(v.isSmoking).toBe(false);
    expect(v.isBurning).toBe(false);
    expect(p.wantedLevel).toBe(0);
  });

  it('資金不足・緊急車両・ショップから遠い・手配も損傷も無い場合は修理ショップを使わない', () => {
    const cases: { score: number; category: 'ambulance' | 'taxi'; dx: number; wanted: number }[] = [
      { score: 999, category: 'taxi', dx: 1, wanted: 2 },
      { score: 5000, category: 'ambulance', dx: 1, wanted: 2 },
      { score: 5000, category: 'taxi', dx: 4.6, wanted: 2 },
      { score: 5000, category: 'taxi', dx: 1, wanted: 0 },
    ];
    for (const c of cases) {
      const { world, p } = setup();
      const v = drive(world, p, c.category);
      world.map.paintShops.push({ x: v.x + c.dx, y: v.y });
      p.score = c.score;
      p.wantedLevel = c.wanted;
      tick(world);
      expect(p.score).toBe(c.score);
    }
  });
});

describe('WorldState スタン中のプレイヤー', () => {
  it('スタン中は入力しても動かず、スタン時間が減り、その間は再スタン防止のクールダウンが付かない', () => {
    const { world, p } = setup();
    const startX = p.x;
    p.angle = 0;
    p.stunTimer = 0.5;
    tick(world, { moveY: -1, actions: InputAction.TANK_MODE });
    expect(p.x).toBe(startX);
    expect(p.vx).toBe(0);
    expect(p.stunTimer).toBeCloseTo(0.5 - DT, 9);
    expect(p.stunCooldown).toBe(0);
  });

  it('スタンが解けたフレームに 1.5 秒の再スタン防止クールダウンが付き、次のフレームから動ける', () => {
    const { world, p } = setup();
    p.stunTimer = DT / 2;
    tick(world, { moveY: -1, actions: InputAction.TANK_MODE });
    expect(p.stunTimer).toBe(0);
    expect(p.stunCooldown).toBe(1.5);

    const startX = p.x;
    p.angle = 0;
    tick(world, { moveY: -1, actions: InputAction.TANK_MODE });
    expect(p.x).toBeGreaterThan(startX);
  });
});
