import { describe, expect, it } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 操作仕様の検証で共通の初期ワールドを用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function createTestWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('player_controls_spec.md 動作仕様 (WorldState)', () => {
  it('徒歩タンク操作: moveX で向きが回転し、moveY=-1 で向いている方向へ前進する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const startAngle = p1.angle;
    const startX = p1.x;
    const startY = p1.y;

    // 右旋回
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.TANK_MODE,
    });
    for (let i = 0; i < 15; i++) world.step(1 / 60);
    expect(p1.angle).toBeGreaterThan(startAngle);
    expect(p1.x).toBeCloseTo(startX, 3);
    expect(p1.y).toBeCloseTo(startY, 3);

    // 向いた方向へ前進
    const turnedAngle = p1.angle;
    world.applyInput('p1', {
      seq: 2,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE,
    });
    for (let i = 0; i < 15; i++) world.step(1 / 60);
    expect(p1.x).toBeGreaterThan(startX);
    expect(Math.atan2(p1.y - startY, p1.x - startX)).toBeCloseTo(turnedAngle, 2);
  });

  it('ジャンプ仕様: Space で Z 軸跳躍し、空中では走行車両に轢かれない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Driver', false);
    const car = world.spawnVehicle('sports', p1.x - 4, p1.y, 0);
    car.driverId = p2.id;
    p2.vehicleId = car.id;
    car.vx = 20;

    // ジャンプ開始
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE | InputAction.JUMP_HANDBRAKE,
    });
    for (let i = 0; i < 10; i++) world.step(1 / 60);

    expect(p1.z).toBeGreaterThan(0.3);
    expect(p1.alive).toBe(true);
  });

  it('素手攻撃: 相手を1発で殺傷せずダメージ(15)と 3秒間ノックダウン (stunTimer) を与える', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.invulnTimer = 0;
    p2.x = p1.x + 1.0;
    p2.y = p1.y;

    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.FIRE,
    });
    world.step(1 / 60);

    expect(p2.alive).toBe(true);
    expect(p2.hp).toBe(85);
    expect(p2.stunTimer).toBeCloseTo(3.0, 1);
  });

  it('素手攻撃: 連続パンチ（スタン中含む）でダメージが蓄積し相手を撃破できる（倍ダメも有効）', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.invulnTimer = 0;
    p2.x = p1.x + 1.0;
    p2.y = p1.y;

    // 1発目: 通常ダメージ15 (HP 100 -> 85) + スタン
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.hp).toBe(85);
    expect(p2.stunTimer).toBeCloseTo(3.0, 1);

    // スタン中でもクールダウン明けに追撃するとダメージが入る（スタン時間は延長されない）
    p1.fireCooldown = 0;
    p1.doubleDamageTimer = 5.0; // 倍ダメで 30 ダメージ (85 -> 55)
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.hp).toBe(55);
    expect(p2.stunTimer).toBeLessThan(3.0);

    // 残りHP55を倍ダメ(30) x 2回で削り切る
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.hp).toBe(25);
    expect(p2.alive).toBe(true);

    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 4, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.hp).toBe(0);
    expect(p2.alive).toBe(false);
    expect(world.recentHudNotices.some((n) => n.kind === 'kill' && n.text.includes('素手'))).toBe(true);
  });

  it('他プレイヤーと接触し続けても素手スタンの連続上書きで永久フリーズせず復帰して移動できる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const attacker = world.addPlayer('p2', 'Bob', false);
    p1.invulnTimer = 0;
    p1.armor = 200; // 連続パンチのダメージで途中死亡せずスタン復帰を検証するため
    attacker.invulnTimer = 0;
    attacker.x = p1.x + 1.0;
    attacker.y = p1.y;

    // 相手が素手で殴り続ける状況で 3.5秒進める
    for (let i = 0; i < 210; i++) {
      attacker.x = p1.x + 1.0;
      attacker.y = p1.y;
      world.applyInput('p2', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: InputAction.FIRE });
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // スタンから復帰しており、移動入力で動けていること
    expect(p1.stunTimer).toBe(0);
    const xAfterRecover = p1.x;
    for (let i = 0; i < 15; i++) {
      world.applyInput('p1', { seq: 300 + i, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(xAfterRecover + 0.5);
  });

  it('素手攻撃: スタン中および復帰直後の耐性時間中は再スタンせず、乗車中や無敵中もスタンしない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.invulnTimer = 0;
    p2.x = p1.x + 1.0;
    p2.y = p1.y;

    // 1回目: スタン付与
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.stunTimer).toBeCloseTo(3.0, 1);

    // 1秒経過後（スタン中）に再攻撃しても stunTimer は上書きされない
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      world.step(1 / 60);
    }
    expect(p2.stunTimer).toBeLessThan(2.1);

    // 乗車中のプレイヤーは素手でスタンしない
    const p3 = world.addPlayer('p3', 'Carol', false);
    p3.invulnTimer = 0;
    const car = world.spawnVehicle('sedan', p1.x + 1.0, p1.y, 0);
    car.driverId = p3.id;
    p3.vehicleId = car.id;
    p3.x = car.x;
    p3.y = car.y;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 100, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p3.stunTimer).toBe(0);

    // 無敵中のプレイヤーは素手でスタンしない
    const p4 = world.addPlayer('p4', 'Dave', false);
    p4.invulnTimer = 2.0;
    p4.x = p1.x + 1.0;
    p4.y = p1.y;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 101, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p4.stunTimer).toBe(0);
  });

  it('武器の双方向切替 (PREV_WEAPON / NEXT_WEAPON) が動作する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 20 }, { id: 'smg', ammo: 50 });
    p1.activeWeaponIndex = 0; // fist

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.NEXT_WEAPON });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(1);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.PREV_WEAPON });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);
  });

  it('歩行時は 1/2/3 キーで武器スロット 0/1/2 に直接切り替わり、乗車中は切り替わらない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 20 }, { id: 'smg', ammo: 50 });
    p1.activeWeaponIndex = 0;

    // 数字キーは入力の weaponSlot（1〜10）で送る (shadow_sfx_and_casual_controls_spec §3.3)
    // 歩行時: 2 -> 3 -> 1
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: 2 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(1);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: 3 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(2);

    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: 1 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);

    // 乗車中: スロット 2 を送っても変わらない
    const car = world.spawnVehicle('sedan', p1.x + 2, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    world.applyInput('p1', { seq: 4, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: 2 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);
  });

  it('投擲武器チャージ: FIRE 長押しでチャージし、離した瞬間に発射される', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'grenade', ammo: 5 });
    p1.activeWeaponIndex = 1;

    // 長押しチャージ
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(world.projectiles).toHaveLength(0);
    expect(p1.throwChargeSec).toBeGreaterThan(0.4);

    // 離すと投擲
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(world.projectiles).toHaveLength(1);
    expect(p1.throwChargeSec).toBe(0);
  });

  it('車両が停止していなくても走行中に ENTER_EXIT を押すと即座に降車できる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 22;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    // 高速走行中でも即座に降車する
    expect(p1.vehicleId).toBeNull();
    expect(car.driverId).toBeNull();
  });

  it('低速・中速走行中に ENTER_EXIT を押した場合も減速を待たずに即座に降車できる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 6;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBeNull();
    expect(car.driverId).toBeNull();
    // 車外に配置されていること
    expect(Math.hypot(p1.x - car.x, p1.y - car.y)).toBeGreaterThan(0.5);
  });

  it('警察NPC運転中のパトカーも強奪でき、元のNPCは降車して手配度1が誘発される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 1.5, p1.y, 0, 'police');

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBe(copCar.id);
    expect(copCar.driverId).toBe(p1.id);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
    const ejectedCop = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === copCar.id);
    expect(ejectedCop).toBeDefined();
    expect(ejectedCop!.alive).toBe(true);
  });

  it('無人パトカーへの乗車は、1画面内に警官か警官乗車パトカーが居る場合のみ手配度1を誘発する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const emptyCopCar = world.spawnVehicle('police', p1.x + 1.5, p1.y, 0, false);

    // 周囲1画面外 (45m) に警官を置いても手配度は誘発されない
    const farCop = world.npcManager.spawnPedestrian('cop', p1.x + 45, p1.y);
    expect(farCop.alive).toBe(true);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(emptyCopCar.id);
    expect(p1.wantedLevel).toBe(0);

    // 一旦キーを離してから降車し、1画面内 (15m) に徒歩警官が居る状態で無人パトカーに乗ると手配度1を誘発
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBeNull();

    world.applyInput('p1', { seq: 4, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    world.npcManager.spawnPedestrian('cop', p1.x + 15, p1.y);
    world.applyInput('p1', { seq: 5, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(emptyCopCar.id);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });

  it('無人パトカーへの乗車時、1画面内に警官乗車中の別パトカーが居る場合も手配度1を誘発する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const emptyCopCar = world.spawnVehicle('police', p1.x + 1.5, p1.y, 0, false);
    // 1画面内 (20m) に警官乗車中のパトカー
    world.npcManager.spawnNpcVehicle('police', p1.x + 20, p1.y, 0, 'police');

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(emptyCopCar.id);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });

  it('ジャンプ中も方向変換が可能であり、着地点に車がある場合はジャンプが延長されて車のない場所でのみ着地する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.angle = 0;

    // 助走してジャンプ開始
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE | InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);
    expect(p1.z).toBeGreaterThan(0);

    // 空中（ジャンプ中）に右旋回で方向変換できること
    const angleAtTakeoff = p1.angle;
    for (let i = 0; i < 10; i++) {
      world.applyInput('p1', {
        seq: i + 2,
        moveX: 1,
        moveY: -1,
        aimAngle: 0,
        actions: InputAction.TANK_MODE,
      });
      world.step(1 / 60);
    }
    expect(p1.z).toBeGreaterThan(0);
    expect(p1.angle).toBeGreaterThan(angleAtTakeoff + 0.3);

    // 着地点に車を配置し、車上にいる間は着地せずジャンプが延長されること
    const car = world.spawnVehicle('sedan', p1.x, p1.y, 0);
    for (let i = 0; i < 60; i++) {
      // その場に留まる
      p1.x = car.x;
      p1.y = car.y;
      world.applyInput('p1', { seq: 100 + i, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.TANK_MODE });
      world.step(1 / 60);
      expect(p1.z).toBeGreaterThan(0);
    }

    // 車のない場所へ移動すると着地できること
    p1.x = car.x + 15;
    p1.y = car.y + 15;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: 200 + i, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.TANK_MODE });
      world.step(1 / 60);
    }
    expect(p1.z).toBeCloseTo(world.getGroundElevationAt(p1.x, p1.y), 3);
  });

  it('素手の場合でも殴る攻撃ができ、攻撃イベントが記録されてNPCにも攻撃できる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    expect(p1.weapons[p1.activeWeaponIndex].id).toBe('fist');
    const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 1.0, p1.y);
    const initialHp = ped.hp;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);

    expect(world.recentShots.some((s) => s.playerId === p1.id && s.weaponId === 'fist')).toBe(true);
    expect(ped.hp).toBeLessThan(initialHp);
  });

  it('アイテムは取得後、一定時間で復活し再取得できる', () => {
    const world = createTestWorld();
    world.vehicles.clear();
    for (const z of world.map.mapZones) {
      z.car_density = 0;
    }
    const p1 = world.addPlayer('p1', 'Alice', false);
    const weaponPk = world.pickups.find(
      (pk) => pk.kind === 'weapon' && pk.x >= 200 && pk.x <= 600 && pk.y >= 200 && pk.y <= 600,
    )!;
    expect(weaponPk).toBeDefined();

    p1.x = weaponPk.x;
    p1.y = weaponPk.y;
    p1.z = world.getGroundElevationAt(weaponPk.x, weaponPk.y);
    world.step(1 / 60);
    expect(weaponPk.respawnTimer).toBeGreaterThan(0);

    // 10秒経過ではまだ復活しない
    p1.x = weaponPk.x + 10;
    for (let i = 0; i < 40; i++) world.step(0.25);
    expect(weaponPk.respawnTimer).toBeGreaterThan(0);

    // 合計25秒以上経過で復活し、再取得可能になる
    for (let i = 0; i < 64; i++) world.step(0.25);
    expect(weaponPk.respawnTimer).toBe(0);

    const prevAmmo = p1.weapons.find((w) => w.id === weaponPk.weaponId)?.ammo ?? 0;
    p1.x = weaponPk.x;
    p1.y = weaponPk.y;
    p1.z = world.getGroundElevationAt(weaponPk.x, weaponPk.y);
    world.step(1 / 60);
    expect(weaponPk.respawnTimer).toBeGreaterThan(0);
    const nextAmmo = p1.weapons.find((w) => w.id === weaponPk.weaponId)?.ammo ?? 0;
    expect(nextAmmo).toBeGreaterThan(prevAmmo);
  });

  it('特殊車両タレット: 消防車乗車中に SPECIAL + moveX でタレット角が回転する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const truck = world.spawnVehicle('firetruck', p1.x, p1.y, 0);
    truck.driverId = p1.id;
    p1.vehicleId = truck.id;

    const initialTurret = truck.turretAngle;
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPECIAL,
    });
    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(truck.turretAngle).toBeGreaterThan(initialTurret);
  });

  it('一般車両乗車中に SPECIAL を押下するとクラクション (honking) が鳴り、離すか降車すると停止する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // SPECIAL 押下でクラクション鳴動
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPECIAL,
    });
    world.step(1 / 60);
    expect(car.honking).toBe(true);

    // SPECIAL を離すと停止
    world.applyInput('p1', {
      seq: 2,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.NONE,
    });
    world.step(1 / 60);
    expect(car.honking).toBe(false);

    // 鳴動中に降車しても停止する
    world.applyInput('p1', {
      seq: 3,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPECIAL,
    });
    world.step(1 / 60);
    expect(car.honking).toBe(true);

    world.applyInput('p1', {
      seq: 4,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.ENTER_EXIT,
    });
    world.step(1 / 60);
    expect(p1.vehicleId).toBeNull();
    expect(car.honking).toBe(false);
  });

  it('緊急車両 (police) では SPECIAL 単押しでサイレンが切替され、クラクション (honking) にはならない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const cop = world.spawnVehicle('police', p1.x, p1.y, 0);
    cop.driverId = p1.id;
    p1.vehicleId = cop.id;

    expect(cop.sirenActive).toBe(false);
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPECIAL,
    });
    world.step(1 / 60);
    expect(cop.sirenActive).toBe(true);
    expect(cop.honking).toBe(false);
  });

  it('プレイヤーのパンチが他プレイヤーやNPCにヒットしたとき、打撃音イベントとエフェクトが生成され、空振り時は生成されない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.x = p1.x + 10; // 空振り距離

    // 空振り時
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect((world as unknown as { recentMeleeHits: unknown[] }).recentMeleeHits?.length ?? 0).toBe(0);
    expect(world.recentSparks).toHaveLength(0);

    // ボタンを離してクールダウン経過後に p2 へパンチヒット
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    p2.x = p1.x + 1.0;
    p2.y = p1.y;
    p2.invulnTimer = 0;
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect((world as unknown as { recentMeleeHits: unknown[] }).recentMeleeHits?.length ?? 0).toBeGreaterThan(0);
    expect(world.recentSparks.length).toBeGreaterThan(0);

    // ボタンを離してクールダウン経過後に NPC へパンチヒット
    world.applyInput('p1', { seq: 4, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 1.0, p1.y);
    world.applyInput('p1', { seq: 5, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect((world as unknown as { recentMeleeHits: unknown[] }).recentMeleeHits?.length ?? 0).toBeGreaterThan(0);
    expect(world.recentSparks.length).toBeGreaterThan(0);
    expect(world.recentBloodSparks.length).toBeGreaterThan(0);
    expect(ped.hp).toBeLessThan(ped.maxHp);
  });

  it('素手NPC（警官など）のパンチがプレイヤーにヒットしたときも、打撃音イベントとエフェクトが生成される', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;
    p1.invulnTimer = 0;

    const npc = world.npcManager.spawnPedestrian('civilian', 101.0, 100, undefined, 'fist');
    npc.state = 'retaliate';
    npc.targetId = p1.id;

    world.step(1 / 60);
    expect(p1.hp).toBeLessThan(100);
    expect(npc.punchTimer).toBeGreaterThan(0.1);
    expect(world.recentShots.some((s) => s.playerId === npc.id && s.weaponId === 'fist')).toBe(true);
    expect((world as unknown as { recentMeleeHits: unknown[] }).recentMeleeHits?.length ?? 0).toBeGreaterThan(0);
    expect(world.recentSparks.length).toBeGreaterThan(0);
    expect(world.recentBloodSparks.length).toBeGreaterThan(0);
  });

  it('警察車両を含め、車両を奪われたプレイヤーは2秒間気絶状態になる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);

    // 一般車両を奪われた場合: 2秒間気絶 (stunTimer = 2.0)
    const sedan = world.spawnVehicle('sedan', 100, 100, 0, false);
    sedan.driverId = p2.id;
    p2.vehicleId = sedan.id;
    p2.x = sedan.x;
    p2.y = sedan.y;
    p1.x = sedan.x + 1.5;
    p1.y = sedan.y;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBe(sedan.id);
    expect(p2.vehicleId).toBeNull();
    expect(p2.stunTimer).toBeCloseTo(2.0, 1);

    // 気絶中は移動入力しても動けない
    const stunnedX = p2.x;
    world.applyInput('p2', { seq: 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1.0);
    expect(p2.x).toBeCloseTo(stunnedX, 3);
    expect(p2.stunTimer).toBeGreaterThan(0.8);

    // 2秒経過後に気絶解除
    world.step(1.1);
    expect(p2.stunTimer).toBe(0);

    // 警察車両 (police) を奪われた場合も同様に2秒間気絶する
    const copCar = world.spawnVehicle('police', 130, 100, 0, false);
    copCar.driverId = p1.id;
    p1.vehicleId = copCar.id;
    p1.x = copCar.x;
    p1.y = copCar.y;
    p2.stunCooldown = 0;
    p2.x = copCar.x + 1.5;
    p2.y = copCar.y;

    world.applyInput('p2', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p2.vehicleId).toBe(copCar.id);
    expect(p1.vehicleId).toBeNull();
    expect(p1.stunTimer).toBeCloseTo(2.0, 1);
  });

  it('警察車両を含め、車両を奪われたNPCは2秒間気絶(knockdown/downed)状態になる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npcCar = world.npcManager.spawnNpcVehicle('sedan', p1.x + 1.5, p1.y, 0, 'civilian');

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    const ejectedCiv = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === npcCar.id);
    expect(ejectedCiv).toBeDefined();
    expect(ejectedCiv!.state).toBe('knockdown');
    expect(ejectedCiv!.downed).toBe(true);
    expect(ejectedCiv!.timer).toBeCloseTo(2.0, 1);

    // 1.0秒後はまだ気絶中
    world.step(1.0);
    expect(ejectedCiv!.state).toBe('knockdown');
    expect(ejectedCiv!.downed).toBe(true);

    // 合計2.1秒経過後に復帰
    world.step(1.1);
    expect(ejectedCiv!.downed).toBe(false);
    expect(ejectedCiv!.state).not.toBe('knockdown');

    // 警察車両 (police) のNPCも強奪されると2秒間気絶する
    const world2 = createTestWorld();
    const p2 = world2.addPlayer('p2', 'Bob', false);
    const copCar = world2.npcManager.spawnNpcVehicle('police', p2.x + 1.5, p2.y, 0, 'police');
    world2.applyInput('p2', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world2.step(1 / 60);

    const ejectedCop = world2.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === copCar.id);
    expect(ejectedCop).toBeDefined();
    expect(ejectedCop!.state).toBe('knockdown');
    expect(ejectedCop!.downed).toBe(true);
    expect(ejectedCop!.timer).toBeCloseTo(2.0, 1);

    // 2.1秒経過後に復帰し、逮捕行動(arrest)へ移行する
    world2.step(2.1);
    expect(ejectedCop!.downed).toBe(false);
    expect(ejectedCop!.state).toBe('arrest');
  });

  it('車両の正面からでも車に乗車できる（車体OBB外周からの距離判定）', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 長い車両（bus: lengthMeters が大きい車両）を角度 0 で配置し、正面バンパー前方にプレイヤーを配置
    const bus = world.spawnVehicle('bus', p1.x + 10, p1.y, 0);
    // 車両中心から前方へ 4.5m（バス全長の半分以上）離れた正面位置
    p1.x = bus.x + 4.5;
    p1.y = bus.y;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBe(bus.id);
    expect(bus.driverId).toBe(p1.id);
  });

  it('素手パンチアクション: FIRE入力で punchTimer が設定され、時間経過で減衰し、angle付きでイベント記録される', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.angle = 0.75;
    expect(p1.punchTimer).toBe(0);

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0.75, actions: InputAction.FIRE });
    world.step(1 / 60);

    expect(p1.punchTimer).toBeGreaterThan(0.1);
    const fistShot = world.recentShots.find((s) => s.playerId === p1.id && s.weaponId === 'fist');
    expect(fistShot).toBeDefined();
    expect(fistShot!.angle).toBeCloseTo(0.75, 2);

    // 0.3秒経過するとパンチモーション終了
    world.step(0.3);
    expect(p1.punchTimer).toBe(0);
  });

  it('プレイヤーの車両ステアリングは押し始めが滑らかに立ち上がり(倍精度微調整)、長押しで最大旋回へ到達する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 18; // 十分な前進速度

    // 1フレーム目（押し始め）はフル旋回角 (2.8 / 60 = 0.0467 rad) の半分以下の細かい角度で微調整できること
    world.applyInput('p1', { seq: 1, moveX: 1, moveY: -1, aimAngle: 0, actions: InputAction.NONE });
    world.step(1 / 60);
    const firstFrameDelta = Math.abs(car.angle);
    expect(firstFrameDelta).toBeGreaterThan(0);
    expect(firstFrameDelta).toBeLessThanOrEqual((2.8 / 60) * 0.55);

    // 15フレーム（0.25秒）長押しするとフル旋回速度に達していること
    let prevAngle = car.angle;
    for (let i = 2; i <= 15; i++) {
      world.applyInput('p1', { seq: i, moveX: 1, moveY: -1, aimAngle: 0, actions: InputAction.NONE });
      world.step(1 / 60);
      prevAngle = i === 14 ? car.angle : prevAngle;
    }
    const steadyDelta = Math.abs(car.angle - prevAngle);
    expect(steadyDelta).toBeGreaterThan(firstFrameDelta * 1.8);
  });

  it('徒歩時の後進/前進トグル(180度回転): 即時に後ろを向かず数フレームかけて滑らかに180度回転する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.angle = 0;

    // 目標角を 180度反対 (Math.PI) にして1フレーム進める -> 即座に PI にならず途中角度になる
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: Math.PI,
      actions: InputAction.TOUCH_REVERSE,
    });
    world.step(1 / 60);
    expect(Math.abs(p1.angle)).toBeGreaterThan(0.05);
    expect(Math.abs(p1.angle)).toBeLessThan(Math.PI - 0.5);

    // 20フレーム (約0.33秒) 継続すると 180度回転が完了する
    for (let i = 2; i <= 20; i++) {
      world.applyInput('p1', {
        seq: i,
        moveX: 0,
        moveY: 0,
        aimAngle: Math.PI,
        actions: InputAction.TOUCH_REVERSE,
      });
      world.step(1 / 60);
    }
    expect(Math.abs(Math.abs(p1.angle) - Math.PI)).toBeLessThan(0.05);
  });
});
