import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAYER_CONFIG } from '../../../src/game-app/game/config/gameConfig';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { TileType } from '../../../src/map/MapData';
import { createEmptyFlatWorld, setupPlayerWorld, TEST_DT, tickPlayer } from '../../helpers/world/worldStateTestKit';

const BACK_SPEED = PLAYER_CONFIG.walkSpeed * 0.65;

afterEach(() => vi.restoreAllMocks());

/**
 * プレイヤーを乗り降りの途中にし、動作の進行だけを差し替える
 * @param world ワールド
 * @param p プレイヤー
 * @param phase 乗り降りの段階
 * @param active 動作がまだ続くか
 * @returns 差し替えた進行処理
 */
function startBoarding(world: WorldState, p: PlayerEntity, phase: string, active: boolean) {
  p.boarding = { phase, pose: { hidden: false } } as unknown as PlayerEntity['boarding'];
  return vi.spyOn(world.vehiclePhysics, 'stepPlayerBoarding').mockReturnValue(active);
}

/**
 * プレイヤーのいるタイルを水にする
 * @param world ワールド
 * @param p プレイヤー
 */
function floodTile(world: WorldState, p: PlayerEntity): void {
  const { tileSize, width } = world.map;
  world.map.tiles = world.map.tiles.slice();
  world.map.tiles[Math.floor(p.y / tileSize) * width + Math.floor(p.x / tileSize)] = TileType.WATER;
}

describe('乗り降りの動作中の操作', () => {
  it('立ち直る段階は、移動操作が 0.1 を超えたときだけ切り上げ、そのフレームから歩ける', () => {
    const { world, p } = setupPlayerWorld();
    const step = startBoarding(world, p, 'settle', true);
    const x = p.x;
    tickPlayer(world, { moveX: 0.1 });
    expect(p.boarding).not.toBeNull();
    expect(p.x).toBe(x);
    expect(step).toHaveBeenCalledTimes(1);
    tickPlayer(world, { moveX: 1 });
    expect(p.boarding).toBeNull();
    expect(step).toHaveBeenCalledTimes(1);
    expect(p.x).toBeGreaterThan(x);
  });

  it('ほかの段階では、移動操作をしても動作を続け、歩かず、手配の減衰と乗降ボタンの記録は進める', () => {
    const { world, p } = setupPlayerWorld();
    startBoarding(world, p, 'openDoor', true);
    const cooldown = vi.spyOn(world as unknown as { updateWantedCooldown: () => void }, 'updateWantedCooldown');
    const driving = vi.spyOn(world as unknown as { processVehicleDriving: () => boolean }, 'processVehicleDriving');
    const x = p.x;
    tickPlayer(world, { moveX: 1, actions: InputAction.ENTER_EXIT });
    expect(p.boarding).not.toBeNull();
    expect(p.x).toBe(x);
    expect(p.lastEnterExitPressed).toBe(true);
    expect([cooldown.mock.calls.length, driving.mock.calls.length]).toEqual([1, 1]);
    tickPlayer(world);
    expect(p.lastEnterExitPressed).toBe(false);
  });

  it('動作が終わったフレームから、普段どおり歩ける', () => {
    const { world, p } = setupPlayerWorld();
    startBoarding(world, p, 'openDoor', false).mockImplementation(() => {
      p.boarding = null;
      return false;
    });
    const x = p.x;
    tickPlayer(world, { moveX: 1 });
    expect(p.x).toBeGreaterThan(x);
  });

  it('乗る動作を始めたフレームは歩かない', () => {
    const { world, p } = setupPlayerWorld();
    vi.spyOn(
      world as unknown as { processVehicleEnterExitInput: () => void },
      'processVehicleEnterExitInput',
    ).mockImplementation(() => {
      p.boarding = { phase: 'moveToDoor', pose: { hidden: false } } as unknown as PlayerEntity['boarding'];
    });
    const x = p.x;
    tickPlayer(world, { moveX: 1 });
    expect(p.x).toBe(x);
  });

  it('死亡中に引きずり出されている間は、吹き飛びの物理を動かさない', () => {
    const { world, p } = setupPlayerWorld();
    startBoarding(world, p, 'dragged', true);
    p.alive = false;
    p.respawnTimer = 5;
    const airborne = vi.spyOn(
      world as unknown as { stepActorAirborneCorpse: () => boolean },
      'stepActorAirborneCorpse',
    );
    tickPlayer(world);
    expect(airborne).not.toHaveBeenCalled();
    p.boarding = null;
    tickPlayer(world);
    expect(airborne).toHaveBeenCalledTimes(1);
  });
});

describe('後進ボタンの徒歩移動', () => {
  it('移動操作が無ければ向いている方向の反対へ、遅い速度で下がる', () => {
    const { world, p } = setupPlayerWorld();
    tickPlayer(world, { actions: InputAction.BACK_PEDAL });
    expect(p.vx).toBeCloseTo(-BACK_SPEED, 6);
    expect(p.vy).toBeCloseTo(0, 6);
  });

  it.each([
    [1, 0],
    [0, 1],
  ])('移動操作 (%s, %s) があればその方向へ、遅い速度で動く', (moveX, moveY) => {
    const { world, p } = setupPlayerWorld();
    tickPlayer(world, { moveX, moveY, actions: InputAction.BACK_PEDAL });
    expect(p.vx).toBeCloseTo(moveX * BACK_SPEED, 6);
    expect(p.vy).toBeCloseTo(moveY * BACK_SPEED, 6);
  });

  it('タンク操作では、左右の操作で向きを変えながら後ろへ下がる', () => {
    const { world, p } = setupPlayerWorld();
    p.angle = 0;
    tickPlayer(world, { moveX: 1, actions: InputAction.BACK_PEDAL | InputAction.TANK_MODE });
    const angle = 4.2 * TEST_DT;
    expect(p.angle).toBeCloseTo(angle, 6);
    expect(p.vx).toBeCloseTo(-Math.cos(angle) * PLAYER_CONFIG.walkSpeed, 6);
    expect(p.vy).toBeCloseTo(-Math.sin(angle) * PLAYER_CONFIG.walkSpeed, 6);
  });

  it('落下中のタンク操作は、前後の入力が無ければ水平の速さを保つ', () => {
    const { world, p } = setupPlayerWorld();
    p.z += 5;
    p.vz = -1;
    p.vx = 3;
    p.angle = 0;
    tickPlayer(world, { actions: InputAction.TANK_MODE });
    expect(p.vx).toBeCloseTo(3, 6);
  });
});

describe('水に落ちたときと、爆発で飛ばされたとき', () => {
  it('水没の死因は water として伝える', () => {
    const { world, p } = setupPlayerWorld();
    floodTile(world, p);
    const damage = vi.spyOn(world, 'damagePlayer');
    tickPlayer(world);
    expect(damage.mock.calls[0]?.[4]).toBe('water');
  });

  it.each([
    ['空中では確定させない', 5, 1, 0],
    ['地面に着いて止まったら確定させる', 0, 0, 1],
    ['上向きに飛び始めた瞬間は確定させない', 0, 6, 0],
  ])('爆発で飛ばされた人の死亡は、%s', (_label, height, vz, count) => {
    const { world, p } = setupPlayerWorld();
    p.pendingExplosionKill = { attackerId: null, cause: 0 } as unknown as PlayerEntity['pendingExplosionKill'];
    p.z += height;
    p.vz = vz;
    const finalize = vi.spyOn(world.combat, 'finalizePendingExplosionKill').mockImplementation(() => {});
    tickPlayer(world);
    expect(finalize).toHaveBeenCalledTimes(count);
  });
});

describe('配置車両と炎', () => {
  it('運転者付きで置く二輪車は NPC が運転し、トラクタは荷台を連結せず、警察の車でもなく置く', () => {
    const world = createEmptyFlatWorld();
    const spawn = vi.spyOn(world, 'spawnVehicle');
    const at = { x: 20, y: 30, angle: 0 };
    world.map.vehicleSpawns = [
      { ...at, category: 'proto_bike' },
      { ...at, x: 60, category: 'truck' },
    ] as unknown as typeof world.map.vehicleSpawns;
    (world as unknown as { initPlacedVehicles: () => void }).initPlacedVehicles();
    const placed = Array.from(world.vehicles.values());
    expect(placed.map((v) => v.category)).toEqual(['proto_bike', 'truck']);
    expect(placed[0].aiDriver).toBeDefined();
    expect(placed[1].aiDriver).toBeUndefined();
    expect(spawn.mock.lastCall?.slice(4, 6)).toEqual([false, false]);
  });

  it('炎は、指定しなければ壁の炎として扱わない', () => {
    const world = createEmptyFlatWorld();
    expect(world.spawnFireZone(10, 10, 1, 1, null).isWallFire).toBe(false);
    expect(world.spawnFireZone(10, 10, 1, 1, null, true).isWallFire).toBe(true);
  });
});
