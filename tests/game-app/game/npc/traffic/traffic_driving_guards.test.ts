import { beforeEach, describe, expect, it } from 'vitest';
import type { NpcDriverAI } from '../../../../../src/game-app/game/npc/NpcTypes';
import { getEffectiveMaxSpeed } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { addNpcVehicle, addPed, createDrivingHarness, type DrivingHarness } from '../../../../helpers/world/trafficStubWorld';

/** 車両の位置（全面歩道のマップ中央） */
const P = { x: 40, y: 40 };

/**
 * 通常走行まで進んだか（スタブ環境の通常走行は前方へ最高速度を出す）。
 * @param v 車両
 * @returns 前進速度を出していれば true
 */
function droveForward(v: VehicleActor): boolean {
  return v.throttleActive && Math.hypot(v.vx, v.vy) > 0;
}

describe('TrafficDriving.updateNpcVehicle: タイマーと前提', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  it('状態タイマーと停止線クールダウンを dt だけ減らし、0 で止める', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { stateTimer: 1, stopLineCooldown: 0.5 });
    h.driving.updateNpcVehicle(v, 0.25);
    expect(v.aiDriver?.stateTimer).toBe(0.75);
    expect(v.aiDriver?.stopLineCooldown).toBe(0.25);
    h.driving.updateNpcVehicle(v, 1);
    expect(v.aiDriver?.stateTimer).toBe(0);
    expect(v.aiDriver?.stopLineCooldown).toBe(0);
  });

  it('aiDriver の無い車両は何もしない', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, null);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.vx).toBe(0);
    expect(v.throttleActive).toBe(false);
  });

  it('通常の巡回車はこのスタブ環境では前へ走る', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.honking = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(droveForward(v)).toBe(true);
    expect(v.honking).toBe(false);
  });

  it('乗っ取り直後のドア待ちの間は止まって待つ', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { boardingDoorTimer: 0.5 });
    v.vx = 10;
    v.vy = 5;
    v.throttleActive = true;
    h.driving.updateNpcVehicle(v, 0.2);
    expect(v.aiDriver?.boardingDoorTimer).toBeCloseTo(0.3, 9);
    expect(v.throttleActive).toBe(false);
    expect(v.braking).toBe(true);
    expect(v.vx).toBeCloseTo(7, 9);
    expect(v.vy).toBeCloseTo(3.5, 9);
    h.driving.updateNpcVehicle(v, 0.5);
    expect(v.aiDriver?.boardingDoorTimer).toBe(0);
  });

  it('耐久度 0 で炎上した車両の運転手は逃げ出し、車は止まる', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.hp = 0;
    v.throttleActive = true;
    v.braking = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).toHaveBeenCalledWith(v, 'flee', null);
    expect(v.throttleActive).toBe(false);
    expect(v.braking).toBe(false);
    expect(v.vx).toBe(0);
  });

  it('車内に留まる運転手は炎上しても降りないが、車は止まる', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { stayInCar: true });
    v.hp = 0;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
    expect(v.vx).toBe(0);
  });

  it('爆発済みの車両は炎上停止の対象ではない', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.hp = 0;
    v.exploded = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
    expect(droveForward(v)).toBe(true);
  });

  it('燃えている車の運転手は逃げ出し、車内に留まる運転手ならそのまま走る', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.isBurning = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).toHaveBeenCalledWith(v, 'flee', null);
    expect(v.vx).toBe(0);

    const stay = addNpcVehicle(h.world, 's', 'taxi', P.x, P.y, 0, { stayInCar: true });
    stay.isBurning = true;
    h.driving.updateNpcVehicle(stay, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).toHaveBeenCalledTimes(1);
    expect(droveForward(stay)).toBe(true);
  });

  it('衝突の反動中は操作せず慣性で動く（バック回避中は除く）', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.collisionRecoilTimer = 0.2;
    v.vx = 3;
    v.throttleActive = true;
    v.braking = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.vx).toBe(3);
    expect(v.throttleActive).toBe(false);
    expect(v.braking).toBe(false);

    const rev = addNpcVehicle(h.world, 'r', 'taxi', P.x, P.y, 0, { avoidanceMode: 'reverse' });
    rev.collisionRecoilTimer = 0.2;
    h.driving.updateNpcVehicle(rev, 0.1);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenCalled();
  });

  it('追跡中のパトカーは通常走行をしない（警察 AI に任せる）', () => {
    const v = addNpcVehicle(h.world, 'c', 'police', P.x, P.y);
    v.isPoliceNpc = true;
    v.policeTargetId = 'p1';
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.vx).toBe(0);
    v.policeTargetId = null;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(droveForward(v)).toBe(true);
  });

  it('アクセルが固着した車両は向きのまま最高速度で走る', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0.5);
    v.jammedAccelerator = true;
    v.braking = true;
    h.driving.updateNpcVehicle(v, 0.1);
    const spd = getEffectiveMaxSpeed(v);
    expect(v.vx).toBeCloseTo(Math.cos(0.5) * spd, 9);
    expect(v.vy).toBeCloseTo(Math.sin(0.5) * spd, 9);
    expect(v.braking).toBe(false);
    expect(v.throttleActive).toBe(true);
    expect(v.angle).toBe(0.5);
  });
});

describe('TrafficDriving: 反社勢車両の降車交戦', () => {
  let h: DrivingHarness;
  const weapons = { basic: 'pistol', angry: 'smg', hate: 'shotgun' };

  beforeEach(() => {
    h = createDrivingHarness();
    h.world.map.hansyaZones.push({ id: 'g1', weapons });
  });

  /**
   * 反社勢車両を置き、降車した組員のスタブを返すようにする。
   * @param ai aiDriver の上書き
   * @returns 車両と組員
   */
  function hansyaCar(ai: Partial<NpcDriverAI> = {}) {
    const v = addNpcVehicle(h.world, 'h', 'hansya_car', P.x, P.y, 0, { role: 'hansya', hansyaId: 'g1', ...ai });
    v.vx = 5;
    v.vy = 2;
    const gm = addPed(h.manager, 'gm', P.x, P.y, 'hansya_member');
    h.manager.pedManager.ejectDriverAsPedestrian.mockReturnValue(gm);
    return { v, gm };
  }

  it.each([
    [-20.1, 'pistol'],
    [-44.9, 'pistol'],
    [-45, 'smg'],
    [-74.9, 'smg'],
    [-75, 'shotgun'],
  ])('友好度 %d のプレイヤーが 18m 未満にいれば止まって降り、%s で戦う', (respect, weapon) => {
    h.manager.respect = respect;
    const { v, gm } = hansyaCar();
    const p = h.world.addPlayer('p1', P.x + 17.9, P.y);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.getRespect).toHaveBeenCalledWith('p1', 'g1');
    expect(h.manager.pedManager.ejectDriverAsPedestrian).toHaveBeenCalledWith(v, 'combat', p.id);
    expect([v.vx, v.vy, v.braking]).toEqual([0, 0, true]);
    expect(gm.weaponId).toBe(weapon);
    expect(gm.hansyaId).toBe('g1');
  });

  it('友好度 -20 ちょうど、18m ちょうど、倒れたプレイヤーには反応しない', () => {
    h.manager.respect = -20;
    const { v } = hansyaCar();
    h.world.addPlayer('p1', P.x + 1, P.y);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
    expect(droveForward(v)).toBe(true);

    h.manager.respect = -90;
    h.world.players.clear();
    Object.assign(v, { x: P.x, y: P.y });
    h.world.addPlayer('far', P.x, P.y + 18);
    h.world.addPlayer('dead', P.x + 1, P.y).alive = false;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
  });

  it('降車できなかった場合も止まる', () => {
    h.manager.respect = -90;
    const { v, gm } = hansyaCar();
    h.manager.pedManager.ejectDriverAsPedestrian.mockReturnValue(null);
    h.world.addPlayer('p1', P.x + 1, P.y);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.vx).toBe(0);
    expect(gm.weaponId).toBe('fist');
  });

  it('勢力ゾーンが見つからない、または反社勢以外の運転手なら交戦しない', () => {
    h.manager.respect = -90;
    h.world.addPlayer('p1', P.x + 1, P.y);
    const unknown = addNpcVehicle(h.world, 'u', 'hansya_car', P.x, P.y, 0, { role: 'hansya', hansyaId: 'zz' });
    h.driving.updateNpcVehicle(unknown, 0.1);
    expect(droveForward(unknown)).toBe(true);
    const civ = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { hansyaId: 'g1' });
    h.driving.updateNpcVehicle(civ, 0.1);
    expect(droveForward(civ)).toBe(true);
    expect(h.manager.pedManager.ejectDriverAsPedestrian).not.toHaveBeenCalled();
  });
});

describe('TrafficDriving: 緊急停止 (braking_stop)', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  it('dt に応じて急減速し、0.3m/s 未満になったら止まる', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { state: 'braking_stop' });
    v.vx = 10;
    v.vy = -4;
    h.driving.updateNpcVehicle(v, 1 / 24);
    expect(v.braking).toBe(true);
    expect([v.vx, v.vy]).toEqual([5, -2]);
    v.vx = 0.5;
    v.vy = 0;
    h.driving.updateNpcVehicle(v, 1 / 24);
    expect(v.vx).toBe(0);
  });

  it('0.3m/s ちょうどでは止めきらない', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y, 0, { state: 'braking_stop' });
    v.vx = 0;
    v.vy = 0.6;
    h.driving.updateNpcVehicle(v, 1 / 24);
    expect(v.vy).toBe(0.3);
  });

  /**
   * 隊員を降ろしたパトカーを置く。
   * @returns パトカー
   */
  function deployedPatrol(): VehicleActor {
    const v = addNpcVehicle(h.world, 'pc', 'police', P.x, P.y, 0, {
      role: 'police',
      state: 'braking_stop',
      crewDeployed: true,
      targetEntityId: 'p1',
    });
    v.isPoliceNpc = true;
    v.sirenActive = true;
    return v;
  }

  it('隊員が全員いなくなったパトカーは巡回へ戻って走り出す', () => {
    const v = deployedPatrol();
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
    expect(v.aiDriver?.crewDeployed).toBe(false);
    expect(v.aiDriver?.targetEntityId).toBeNull();
    expect(v.sirenActive).toBe(false);
    expect(droveForward(v)).toBe(true);
  });

  it.each(['cop', 'swat_trooper', 'agent'] as const)('降車した %s が残っていれば止まったまま待つ', (role) => {
    const v = deployedPatrol();
    addPed(h.manager, 'other', P.x, P.y, 'civilian');
    addPed(h.manager, 'crew', P.x, P.y, role).sourceVehicleId = 'pc';
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('braking_stop');
    expect(v.braking).toBe(true);
  });

  it('倒れた隊員・他の車両の隊員・隊員以外は数えない', () => {
    const v = deployedPatrol();
    const dead = addPed(h.manager, 'dead', P.x, P.y, 'cop');
    dead.sourceVehicleId = 'pc';
    dead.alive = false;
    addPed(h.manager, 'other', P.x, P.y, 'cop').sourceVehicleId = 'zz';
    addPed(h.manager, 'civ', P.x, P.y, 'civilian').sourceVehicleId = 'pc';
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
  });

  it('ロードブロック・追跡中・未展開のパトカーは巡回へ戻らない', () => {
    const block = deployedPatrol();
    block.isRoadblock = true;
    h.driving.updateNpcVehicle(block, 0.1);
    expect(block.aiDriver?.state).toBe('braking_stop');

    const idle = addNpcVehicle(h.world, 'p2', 'police', P.x, P.y, 0, { state: 'braking_stop' });
    idle.isPoliceNpc = true;
    h.driving.updateNpcVehicle(idle, 0.1);
    expect(idle.aiDriver?.state).toBe('braking_stop');
  });
});

describe('TrafficDriving: サイレン車両に道を譲る', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  /**
   * サイレンを鳴らした救急車を (dx, dy) だけ離れた位置に置く。
   * @param dx X 方向の距離
   * @param dy Y 方向の距離
   * @param id 車両 ID
   * @returns 救急車
   */
  function siren(dx: number, dy: number, id = 'amb'): VehicleActor {
    const s = addNpcVehicle(h.world, id, 'ambulance', P.x + dx, P.y + dy, 0, { state: 'responding_emergency' });
    s.sirenActive = true;
    return s;
  }

  it.each([
    [17.9, 0],
    [0, -17.9],
    [12, 12],
  ])('サイレン車が (%d, %d) にいれば減速して待つ', (dx, dy) => {
    siren(dx, dy);
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.vx = 10;
    v.vy = 4;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('yielding_to_siren');
    expect(v.braking).toBe(true);
    expect(v.vx).toBeCloseTo(5, 9);
    expect(v.vy).toBeCloseTo(2, 9);
  });

  it.each([
    [18, 0],
    [0, 18],
    [12.8, 12.8],
  ])('サイレン車が (%d, %d) なら譲らない', (dx, dy) => {
    siren(dx, dy);
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
    expect(droveForward(v)).toBe(true);
  });

  it('サイレンが止んだ・爆発した車両には譲らず、譲り中なら巡回へ戻る', () => {
    const s = siren(5, 0);
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('yielding_to_siren');
    s.sirenActive = false;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
    s.sirenActive = true;
    s.exploded = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
  });

  it('自分自身のサイレンには譲らない', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    v.sirenActive = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
  });

  it('フレームキャッシュが有効ならサイレン車リストだけを見る', () => {
    siren(5, 0);
    const v = addNpcVehicle(h.world, 'c', 'taxi', P.x, P.y);
    h.caches.frameCachesReady = true;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
    h.caches.sirenVehiclesBuf.push(h.world.vehicles.get('amb')!);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('yielding_to_siren');
  });

  it('攻撃的な運転・救急車・消防車・パトカーは譲らない', () => {
    siren(5, 0);
    const aggressive = addNpcVehicle(h.world, 'a', 'taxi', P.x, P.y, 0, { aggression: true });
    const amb = addNpcVehicle(h.world, 'a2', 'ambulance', P.x, P.y);
    const fire = addNpcVehicle(h.world, 'f', 'firetruck', P.x, P.y);
    const police = addNpcVehicle(h.world, 'p', 'police', P.x, P.y);
    police.isPoliceNpc = true;
    for (const v of [aggressive, amb, fire, police]) {
      h.driving.updateNpcVehicle(v, 0.1);
      expect(v.aiDriver?.state).toBe('patrol');
    }
  });
});
