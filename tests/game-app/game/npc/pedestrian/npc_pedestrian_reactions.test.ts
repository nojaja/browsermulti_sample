import { describe, expect, it, vi } from 'vitest';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { PEDESTRIAN_CORPSE_DURATION_SEC } from '../../../../../src/game-app/game/config/npcConfig';
import { CRIME_SCORE_WEIGHTS } from '../../../../../src/game-app/game/constants';
import type { NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { createPeds, HALF_PI } from '../../../../helpers/game/pedestrianManagerFixture';
import { addNpcVehicle } from '../../../../helpers/world/trafficStubWorld';

describe('歩行者への攻撃', () => {
  it.each<[NpcPedRole, number]>([
    ['cop', CRIME_SCORE_WEIGHTS.copKill],
    ['swat_trooper', CRIME_SCORE_WEIGHTS.swatKill],
    ['agent', CRIME_SCORE_WEIGHTS.agentKill],
    ['soldier', CRIME_SCORE_WEIGHTS.militaryKill],
    ['civilian', CRIME_SCORE_WEIGHTS.civilianKill],
  ])('プレイヤーが %s を倒すと、犯罪点 %d が付く', (role, score) => {
    const { world, peds, add } = createPeds();
    world.addPlayer('hero', 0, 0);
    const ped = add(role, 0, { vx: 3, vy: 4 });
    peds.damagePedestrian(ped, 9999, 'hero');
    expect(ped).toMatchObject({ hp: 0, alive: false, downed: true, state: 'dead', vx: 0, vy: 0 });
    expect(ped.timer).toBe(PEDESTRIAN_CORPSE_DURATION_SEC);
    expect(world.addCrimeScore.mock.calls).toEqual([['hero', score]]);
  });

  it('プレイヤー以外の攻撃・警察なしのルールでは、犯罪点を付けない', () => {
    const { world, peds, add } = createPeds();
    peds.damagePedestrian(add(), 9999);
    peds.damagePedestrian(add(), 9999, 'npc_x');
    world.addPlayer('hero', 0, 0);
    world.rules.config.copsEnabled = false;
    peds.damagePedestrian(add(), 9999, 'hero');
    expect(peds.pedestrians.map((p) => p.state)).toEqual(['dead', 'dead', 'dead']);
    expect(world.addCrimeScore).not.toHaveBeenCalled();
  });

  it('死体・爆発で吹き飛んでいる最中の人には、ダメージを与えない', () => {
    const { peds, add } = createPeds();
    const flying = add('civilian', 0, { pendingExplosionKill: { attackerId: null } as never });
    const vanished = add('civilian', 0, { alive: false });
    const dead = add('civilian', 0, { state: 'dead' });
    const hp = flying.hp;
    for (const ped of [flying, vanished, dead]) peds.damagePedestrian(ped, 5);
    expect([flying.hp, vanished.hp, dead.hp]).toEqual([hp, hp, hp]);
    peds.killPedestrian(dead, 3);
    expect(dead.alive).toBe(true);
  });

  it.each<NpcPedRole>(['cop', 'swat_trooper', 'agent', 'soldier', 'hansya_member'])(
    '%s は攻撃者へ反撃するが、戦闘中や攻撃者不明なら状態を変えない',
    (role) => {
      const { peds, add } = createPeds();
      const ped = add(role);
      peds.damagePedestrian(ped, 1);
      expect(ped.state).toBe('walk');
      peds.damagePedestrian(ped, 1, 'enemy');
      expect([ped.state, ped.targetId]).toEqual(['retaliate', 'enemy']);
      Object.assign(ped, { state: 'combat', targetId: 'other' });
      peds.damagePedestrian(ped, 1, 'enemy');
      expect([ped.state, ped.targetId]).toEqual(['combat', 'other']);
    },
  );

  it('市民は攻撃者から遠ざかる向きへ逃げ、逃走中に撃たれたら逃げ直す', () => {
    const { world, peds, add } = createPeds();
    world.addPlayer('hero', 0, 5);
    const other = add('civilian', 9);
    const ped = add('civilian', 0);
    peds.damagePedestrian(ped, 1, 'hero');
    expect([ped.state, ped.angle]).toEqual(['flee', -HALF_PI]);
    peds.damagePedestrian(ped, 1, other.id);
    expect(ped.angle).toBeCloseTo(Math.PI, 9);
    expect(ped.fleeOriginX).toBe(0);
    for (const angle of [0.7, 2.5]) {
      for (const attacker of [null, 'nobody']) {
        Object.assign(ped, { state: 'walk', angle });
        peds.damagePedestrian(ped, 1, attacker);
        expect(ped.state).toBe('flee');
        expect(ped.angle).toBeCloseTo(angle, 9);
      }
    }
  });

  it('逃げない役割・状態の人は、撃たれても逃げ出さない', () => {
    const { peds, add } = createPeds();
    const thief = add('car_thief', 0, { state: 'flee', angle: 1 });
    const busy = add('civilian', 0, { state: 'reclaim_car' });
    for (const ped of [thief, busy]) peds.damagePedestrian(ped, 1);
    expect([thief.fleeOriginX, busy.state]).toEqual([undefined, 'reclaim_car']);
  });
});

describe('周囲の危険への反応', () => {
  it('危険には 20m ちょうどまで反応する', () => {
    const { peds, add } = createPeds();
    const [near, far] = [add('civilian', 20), add('civilian', 20.1)];
    peds.alertPedestriansToDanger(0, 0);
    expect([near.state, far.state]).toEqual(['flee', 'walk']);
  });

  it.each([
    [{ weaponId: 'pistol' }, true],
    [{ weaponId: 'pistol', isSilenced: true }, false],
    [{ weaponId: 'fist' }, false],
    [{ weaponId: 'grenade' }, false],
    [{ weaponId: 'silenced_smg' }, false],
    [{ weaponId: 'unknown' }, true],
  ])('発砲 %o の音に反応するか: %s', (shot, reacts) => {
    const { world, peds, add } = createPeds();
    const ped = add();
    world.recentShots.push({ x: 5, y: 0, ...shot });
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe(reacts ? 'flee' : 'walk');
  });

  it('爆発と、12m ちょうどまでの死体から逃げる', () => {
    const { world, peds, add } = createPeds();
    const [near, far] = [add('civilian', 12), add('civilian', 12.1)];
    world.playerCorpses.push({ x: 0, y: 0 });
    peds.updatePedestrians(0.1);
    expect([near.state, far.state]).toEqual(['flee', 'walk']);
    world.playerCorpses.length = 0;
    world.recentExplosions.push({ x: 13, y: 0 });
    peds.updatePedestrians(0.1);
    expect(far.state).toBe('flee');
  });

  it('斜めの死体は直線距離で判定し、消えた死体は次のフレームに残らない', () => {
    const { peds, add } = createPeds();
    const corpse = add('civilian', 9, { y: 9 });
    const ped = add();
    peds.killPedestrian(corpse);
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe('walk');
    corpse.y = 0;
    peds.updatePedestrians(0.1);
    expect([ped.state, ped.angle]).toEqual(['flee', Math.PI]);
    Object.assign(ped, { state: 'walk' });
    peds.pedestrians.splice(0, 1);
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe('walk');
  });
});

describe('動けなくなった歩行者', () => {
  it('1.5 秒間 0.5m も動けなければ、空いた向きへ変える', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(0.5);
    peds.updatePedestrians(1);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.5);
    expect(ped.angle).toBeCloseTo(HALF_PI, 9);
  });

  it('0.5m ちょうど動いたら、数え直す', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(1);
    peds.updatePedestrians(1);
    ped.x += 0.5;
    peds.updatePedestrians(1);
    peds.updatePedestrians(1);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.5);
    expect(ped.angle).not.toBe(0);
  });

  it('視界の外では 3 回目に消え、見えていれば消えずに向きを変え続ける', () => {
    const { world, peds, add } = createPeds();
    add('civilian', 10);
    peds.updatePedestrians(1);
    for (let i = 0; i < 2; i++) peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(1);
    world.outsideVisibilityAt = vi.fn(() => false);
    peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(1);
    world.outsideVisibilityAt = vi.fn(() => true);
    peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(0);
  });

  it('往復したまま進めない人は、視界の外では 6 秒ごとの 3 回目に消え、途中で進めば数え直す', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(1);
    /**
     * 6 秒間、1 秒ごとに 0.6m の往復をさせる
     * @returns 残っている歩行者の数
     */
    const pace = (): number => {
      for (let i = 0; i < 6; i++) {
        ped.x += i % 2 === 0 ? 0.6 : -0.6;
        peds.updatePedestrians(1);
      }
      return peds.pedestrians.length;
    };
    expect([pace(), pace()]).toEqual([1, 1]);
    ped.x += 10;
    expect([pace(), pace(), pace()]).toEqual([1, 1, 1]);
    expect(pace()).toBe(0);
  });

  it.each<[string, Partial<NpcPedestrian>]>([
    ['倒れている', { downed: true }],
    ['ミッションの対象', { missionOwnerId: 'hero' }],
    ['戦闘中', { state: 'combat' }],
  ])('%s間は停滞を数えず、終わったら最初から数える', (_label, change) => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(0.1);
    peds.updatePedestrians(1.4);
    const before = { downed: ped.downed, missionOwnerId: ped.missionOwnerId, state: ped.state };
    Object.assign(ped, change);
    peds.updatePedestrians(5);
    Object.assign(ped, before);
    peds.updatePedestrians(1);
    peds.updatePedestrians(1.4);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.1);
    expect(ped.angle).not.toBe(0);
  });

  it('逃走中・車へ戻る途中の人も、停滞を数える', () => {
    for (const state of ['flee', 'returning_to_vehicle'] as const) {
      const { world, peds, parts, add } = createPeds();
      vi.spyOn(parts.walkAndCarTheft, 'findUnblockedWalkAngle').mockReturnValue(0);
      world.moveActorOnFoot.mockImplementation(() => undefined);
      addNpcVehicle(world, 'car', 'ambulance', 40, 0);
      const ped = add('firefighter', 10, { state, sourceVehicleId: 'car' });
      peds.updatePedestrians(0.1);
      peds.updatePedestrians(1.5);
      expect(ped.angle).toBeCloseTo(HALF_PI, 9);
    }
  });

  /**
   * 指定の向きだけが塞がれている・車道であるときの脱出方向
   * @param blocked - 塞がれた向き（度）
   * @param road - 車道の向き（度）。省略時は車道の情報なし
   * @returns 向き（度）
   */
  function escape(blocked: readonly number[], road?: readonly number[]): number {
    const { world, peds, add } = createPeds();
    const ped = add('civilian', 10, { y: 10 });
    /**
     * 歩行者から見た向き
     * @param x - X
     * @param y - Y
     * @returns 向き（度、-180 は 180 に揃える）
     */
    const degrees = (x: number, y: number): number => {
      expect(Math.hypot(x - 10, y - 10)).toBeCloseTo(1.3, 9);
      const d = Math.round((Math.atan2(y - 10, x - 10) * 180) / Math.PI);
      return d === -180 ? 180 : d;
    };
    /**
     * 自分の位置か（自分の位置は塞がれていない。壁へのめり込みの確認）
     * @param x - X
     * @param y - Y
     * @returns 自分の位置なら true
     */
    const isSelf = (x: number, y: number): boolean => x === 10 && y === 10;
    world.blockedAt = vi.fn((x: number, y: number) => !isSelf(x, y) && blocked.includes(degrees(x, y)));
    if (road) world.roadSurfaces = { isRoad: vi.fn((x: number, y: number) => road.includes(degrees(x, y))) };
    peds.updatePedestrians(0.1);
    peds.updatePedestrians(1.5);
    return Math.round((ped.angle * 180) / Math.PI);
  }

  it('横・斜め後ろ・真後ろ・斜め前・前の順に、空いた向きを探す', () => {
    const order: readonly number[] = [90, -90, 135, -135, 180, 45, -45, 0];
    for (const [i, dir] of order.entries()) expect(escape(order.slice(0, i))).toBe(dir);
    expect(escape(order)).toBe(180);
  });

  it('車道でない向きを優先し、車道しか無ければ最初に空いていた向きへ進む', () => {
    expect(escape([90], [-90, 135])).toBe(-135);
    expect(escape([90], [-90, 135, -135, 180, 45, -45, 0])).toBe(-90);
  });
});

describe('反社同士の遭遇', () => {
  /**
   * 敵対する相手がいるときに戦闘を始めるか
   * @param enemy - 相手の上書き
   * @param self - 自分の上書き
   * @param x - 相手までの距離
   * @returns 戦闘を始めれば相手を狙っているか
   */
  function fights(enemy: Partial<NpcPedestrian> = {}, self: Partial<NpcPedestrian> = {}, x = 19.9): boolean {
    const { world, peds, add } = createPeds();
    world.map.hansyaZones.push(
      { id: 'other', hostileHansyaIds: [] } as never,
      { id: 'red', hostileHansyaIds: ['blue', 'red'] } as never,
    );
    const foe = add('hansya_member', x, { hansyaId: 'blue', state: 'arrest', ...enemy });
    const ped = add('hansya_member', 0, { hansyaId: 'red', ...self });
    peds.updatePedestrians(0.01);
    return ped.state === 'combat' && ped.targetId === foe.id;
  }

  it('20m 未満にいる、敵対する組の動ける相手とだけ戦う', () => {
    expect(fights()).toBe(true);
    expect(fights({}, {}, 20)).toBe(false);
    expect(fights({ alive: false })).toBe(false);
    expect(fights({ downed: true })).toBe(false);
    expect(fights({ hansyaId: undefined })).toBe(false);
    expect(fights({ hansyaId: 'green' })).toBe(false);
    expect(fights({ role: 'cop' })).toBe(false);
  });

  it('組に属する反社が歩いているときだけ、相手を探す', () => {
    expect(fights({}, { role: 'civilian' })).toBe(false);
    expect(fights({}, { hansyaId: undefined })).toBe(false);
    expect(fights({}, { hansyaId: 'unknown' })).toBe(false);
    expect(fights({}, { state: 'arrest' })).toBe(false);
  });

  it('自分自身は相手にしない', () => {
    const { world, peds, add } = createPeds();
    world.map.hansyaZones.push({ id: 'red', hostileHansyaIds: ['red'] } as never);
    const ped = add('hansya_member', 0, { hansyaId: 'red' });
    peds.updatePedestrians(0.01);
    expect(ped.state).toBe('walk');
  });
});

describe('気絶からの復帰', () => {
  /**
   * 気絶が明けた直後の歩行者
   * @param role - 役割
   * @param extra - 上書きする項目
   * @returns 歩行者とマネージャー
   */
  function wake(role: NpcPedRole, extra: Partial<NpcPedestrian> = {}) {
    const h = createPeds();
    h.world.moveActorOnFoot.mockImplementation(() => undefined);
    const ped = h.add(role, 0, { state: 'knockdown', downed: true, timer: 0.1, ...extra });
    h.peds.updatePedestrians(0.1);
    return { ped, peds: h.peds };
  }

  it.each<[NpcPedRole, Partial<NpcPedestrian>, string, number]>([
    ['civilian', {}, 'flee', 5],
    ['civilian', { targetId: 'foe' }, 'retaliate', 5],
    ['civilian', { sourceVehicleId: 'car' }, 'flee', 5],
    ['civilian', { targetId: 'foe', sourceVehicleId: 'car' }, 'reclaim_car', 10],
    ['hansya_member', { targetId: 'foe', sourceVehicleId: 'car', weaponId: 'pistol' }, 'retaliate', 8],
    ['cop', { targetId: 'foe', sourceVehicleId: 'car' }, 'arrest', 5],
    ['swat_trooper', { targetId: 'foe' }, 'combat', 5],
    ['cop', {}, 'walk', 5],
  ])('%s（%o）は %s へ移る（%d 秒）', (role, extra, state, timer) => {
    expect(wake(role, extra).ped).toMatchObject({ state, timer, downed: false });
  });

  it('時間が残っていれば倒れたままで、体力が無ければ気絶が明けた時に消える', () => {
    expect(wake('civilian', { timer: 0.2 }).ped).toMatchObject({ state: 'knockdown', downed: true });
    expect(wake('civilian', { hp: 0 }).peds.pedestrians).toHaveLength(0);
    const left = wake('civilian', { hp: 0, timer: 0 });
    expect(left.peds.pedestrians).toHaveLength(1);
    expect(left.ped.state).toBe('knockdown');
  });
});

describe('逃走中の歩行者', () => {
  it('障害物を避けながら、今の向きの 3m 先へ秒速 6.5m で走る', () => {
    const { world, peds, steer, add } = createPeds();
    const ped = add('civilian', 10, { y: 20, angle: 0.5, state: 'flee' });
    peds.updatePedestrians(0.1);
    const [who, gx, gy] = steer.mock.calls[0];
    expect(who).toBe(ped);
    expect(gx).toBeCloseTo(10 + Math.cos(0.5) * 3, 9);
    expect(gy).toBeCloseTo(20 + Math.sin(0.5) * 3, 9);
    const [, dx, dy, last] = world.moveActorOnFoot.mock.calls[0] as unknown as [object, number, number, boolean];
    expect([dx, dy, last]).toEqual([
      expect.closeTo(Math.cos(0.5) * 0.65, 9),
      expect.closeTo(Math.sin(0.5) * 0.65, 9),
      false,
    ]);
    expect(ped.angle).toBe(0.5);
  });

  it('30m ちょうど離れたら、止まって通常の歩行へ戻る', () => {
    const { peds, add } = createPeds();
    const near = add('civilian', 29.9, { state: 'flee', fleeOriginX: 0, fleeOriginY: 0, vx: 1 });
    const far = add('civilian', 30, { state: 'flee', fleeOriginX: 0, fleeOriginY: 0, vx: 1, vy: 1 });
    peds.updatePedestrians(0);
    expect(near.state).toBe('flee');
    expect(far).toMatchObject({ state: 'walk', vx: 0, vy: 0 });
    expect([far.fleeOriginX, far.fleeOriginY]).toEqual([undefined, undefined]);
  });

  it('少しも進めなければ、空いた向きへ変える', () => {
    const { world, peds, parts, add } = createPeds();
    const find = vi.spyOn(parts.walkAndCarTheft, 'findUnblockedWalkAngle').mockReturnValue(2);
    const ped = add('civilian', 10, { state: 'flee' });
    for (const [dx, dy, angle] of [
      [0.1, 0, 0],
      [0, 0.1, 0],
      [0, 0, 2],
    ]) {
      world.moveActorOnFoot.mockImplementation((a) => {
        a.x += dx;
        a.y += dy;
      });
      peds.updatePedestrians(0.1);
      expect(ped.angle).toBe(angle);
    }
    expect(find.mock.calls).toEqual([[ped, 1.1]]);
  });
});
