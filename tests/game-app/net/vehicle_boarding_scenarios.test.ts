import { describe, expect, it } from 'vitest';
import { boardingWorldToLocal, DOOR_CLOSE_SEC } from '../../../src/domain/vfx/vehicleBoardingMotion';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity, VehicleActor } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { applyInterpolatedSnapshot } from '../../../src/game-app/net/GuestSnapshot';
import { buildHostSnapshotEntities } from '../../../src/game-app/net/HostSnapshot';
import { stepUntil, stepUntilAlighted, stepUntilSeated } from '../../helpers/game/boarding';
import { createEmptyFlatWorld, setupPlayerWorld, tickPlayer } from '../../helpers/world/worldStateTestKit';

/** 乗り始める位置（車両ローカル）と、車の運転者の有無 */
const APPROACHES = [
  ['運転席側から無人の車へ', 0, 1.8, false],
  ['助手席側から無人の車へ', 0, -1.8, false],
  ['後ろから無人の車へ', -3, 0, false],
  ['運転席側から NPC の車へ', 0, 1.8, true],
  ['助手席側から NPC の車へ', 0, -1.8, true],
] as const;

describe('プレイヤーの乗り降り (player_controls §5.5)', () => {
  /**
   * プレイヤーの近くに車を置く
   * @param dx プレイヤーから見た車の X
   * @param dy プレイヤーから見た車の Y
   * @param npc NPC が運転しているか
   * @returns ワールド・プレイヤー・車
   */
  function setup(dx: number, dy: number, npc = false): { world: WorldState; p: PlayerEntity; car: VehicleActor } {
    const { world, p } = setupPlayerWorld();
    const car = npc
      ? world.npcManager.spawnNpcVehicle('compact', p.x + dx, p.y + dy, 0)
      : world.spawnVehicle('compact', p.x + dx, p.y + dy, 0, false);
    car.z = p.z;
    car.vx = 0;
    return { world, p, car };
  }

  it.each(APPROACHES)('%s: 位置が飛ばずに乗り込み、扉が閉まる', (_label, lx, ly, npc) => {
    const { world, p, car } = setup(-lx, -ly, npc);
    tickPlayer(world, { actions: InputAction.ENTER_EXIT });
    expect(p.boarding?.kind).toBe('enter');
    let maxStep = 0;
    let sec = 0;
    while (p.boarding && sec < 3) {
      const { x, y } = p;
      world.step(1 / 60);
      sec += 1 / 60;
      if (p.boarding) maxStep = Math.max(maxStep, Math.hypot(p.x - x, p.y - y));
    }
    expect(p.vehicleId).toBe(car.id);
    expect(car.driverId).toBe('p1');
    // 1 ステップの移動は、いちばん速い動きでも 0.35m 未満
    expect(maxStep).toBeLessThan(0.35);
    expect(sec).toBeLessThan(2.7);
    // 着座と同時に閉まり始める
    expect(car.doorTimer).toBeLessThanOrEqual(DOOR_CLOSE_SEC);
    stepUntil(world, () => car.doorTimer === 0, 0.5);
    const ejected = world.npcManager.pedestrians.filter((ped) => ped.sourceVehicleId === car.id);
    expect(ejected.map((ped) => ped.state)).toEqual(npc ? ['knockdown'] : []);
  });

  it('動作中は移動の操作を受け付けず、離れる段階だけ移動で切り上げられる', () => {
    const { world, p, car } = setup(0, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    tickPlayer(world, { actions: InputAction.ENTER_EXIT });
    stepUntil(world, () => p.boarding?.phase === 'closeDoor');
    const { x } = p;
    tickPlayer(world, { moveX: 1 });
    expect(Math.abs(p.x - x)).toBeLessThan(0.05);
    stepUntil(world, () => p.boarding?.phase === 'settle');
    tickPlayer(world, { moveX: 1 });
    expect(p.boarding).toBeNull();
  });

  it('動作中に押したままのボタンで、降りた直後に乗り直さない', () => {
    const { world, p, car } = setup(0, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    for (let i = 0; i < 120; i++) tickPlayer(world, { actions: InputAction.ENTER_EXIT });
    expect(p.vehicleId).toBeNull();
    expect(p.boarding).toBeNull();
  });

  it('乗ろうとしている車にははねられない', () => {
    const { world, p, car } = setup(0, -1.8);
    tickPlayer(world, { actions: InputAction.ENTER_EXIT });
    stepUntilSeated(world, p, car);
    expect(p.hp).toBe(p.maxHp);
    stepUntil(world, () => car.doorTimer === 0);
    tickPlayer(world, { actions: 0 });
    tickPlayer(world, { actions: InputAction.ENTER_EXIT });
    stepUntilAlighted(world, p);
    expect(p.hp).toBe(p.maxHp);
    expect(Math.abs(boardingWorldToLocal(car, 1, p.x, p.y).ly)).toBeGreaterThan(1.2);
  });

  it.each([
    ['cop', 'arrest', false],
    ['swat_trooper', 'arrest', true],
    ['agent', 'combat', true],
  ] as const)('%s は扉を開けてプレイヤーを引きずり下ろし、車には乗らない', (role, state, alive) => {
    const { world, p, car } = setup(0, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    p.armor = 1000;
    p.wantedLevel = 1;
    const ped = world.npcManager.spawnPedestrian(role, p.x - 0.5, p.y + 3);
    ped.state = state;
    ped.targetId = p.id;
    const phases: string[] = [];
    stepUntil(world, () => {
      const phase = ped.boarding?.phase;
      if (phase && phases.at(-1) !== phase) phases.push(phase);
      return p.vehicleId === null;
    });
    expect(phases).toEqual(['moveToDoor', 'openDoor', 'pullNpc']);
    expect(p.alive).toBe(alive);
    expect(p.boarding?.kind).toBe('ejected');
    stepUntil(world, () => ped.boarding === null, 1);
    expect(ped.vehicleId).toBeNull();
    expect(car.driverId).toBeNull();
    expect(world.npcManager.pedestrians).toContain(ped);
  });

  it('警官が扉を開ける前に走り去れば、引きずり下ろされない', () => {
    const { world, p, car } = setup(0, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    p.wantedLevel = 1;
    const cop = world.npcManager.spawnPedestrian('cop', p.x - 0.5, p.y + 3);
    cop.state = 'arrest';
    cop.targetId = p.id;
    stepUntil(world, () => cop.boarding !== null);
    car.vx = 25;
    stepUntil(world, () => cop.boarding === null, 1.5);
    expect(p.vehicleId).toBe(car.id);
    expect(p.alive).toBe(true);
  });

  it('逮捕されると、死亡扱いのまま車外へ引きずり出される', () => {
    const { world, p, car } = setup(0, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    world.addCrimeScore(p.id, 200);
    world.bustPlayer(p.id);
    expect(p.alive).toBe(false);
    expect(p.boarding?.kind).toBe('ejected');
    stepUntil(world, () => p.boarding === null, 1);
    expect(boardingWorldToLocal(car, 1, p.x, p.y).ly).toBeGreaterThan(1.5);
  });
});

describe('乗り降りの同期', () => {
  it('扉が開いている間だけゲストの扉も開き、車内にいる NPC は送らない', () => {
    const host = createEmptyFlatWorld();
    const guest = createEmptyFlatWorld();
    const car = host.npcManager.spawnNpcVehicle('compact', 40, 40, 0);
    host.npcManager.pedManager.ejectDriverAsPedestrian(car, 'flee', null);
    const [ped] = host.npcManager.pedestrians;
    expect(ped.boarding?.pose.hidden).toBe(true);
    applyInterpolatedSnapshot(guest, buildHostSnapshotEntities(host));
    const mirrored = guest.vehicles.get(car.id);
    expect(mirrored?.doorTimer).toBeGreaterThan(DOOR_CLOSE_SEC);
    expect(guest.npcManager.pedestrians).toHaveLength(0);

    ped.boarding = null;
    car.doorTimer = DOOR_CLOSE_SEC;
    applyInterpolatedSnapshot(guest, buildHostSnapshotEntities(host));
    expect(mirrored?.doorTimer).toBe(0);
    expect(guest.npcManager.pedestrians).toHaveLength(1);
  });

  it('引きずり出された NPC は、地面に着くまで倒れた姿で送らない', () => {
    const host = createEmptyFlatWorld();
    const car = host.npcManager.spawnNpcVehicle('compact', 40, 40, 0);
    host.npcManager.pedManager.ejectDriverForCarjack(car, 'thief', null);
    const [ped] = host.npcManager.pedestrians;
    /** @returns 送る NPC の倒れているフラグ（送らなければ undefined） */
    const lying = () => {
      const flags = buildHostSnapshotEntities(host).find((e) => e.numericId === ped.numericId)?.flags;
      return flags === undefined ? undefined : (flags & 2) !== 0;
    };
    stepUntil(host, () => ped.boarding?.pose.hidden === false, 0.3);
    expect(lying()).toBe(false);
    stepUntil(host, () => ped.boarding === null, 1);
    expect(lying()).toBe(true);
  });
});
