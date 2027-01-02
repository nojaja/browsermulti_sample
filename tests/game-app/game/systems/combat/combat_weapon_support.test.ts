import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG, WEAPONS } from '../../../../../src/game-app/game/constants';
import type { IWorldState } from '../../../../../src/game-app/game/WorldTypes';
import { type CombatStubWorld, createCombatFixture } from '../../../../helpers/world/combatStubWorld';

type Pickup = IWorldState['pickups'][number];
type Hazard = IWorldState['hazards'][number];

/**
 * ピックアップを追加する。
 * @param world スタブ world
 * @param init 上書きする値
 * @returns 追加したピックアップ
 */
function addPickup(world: CombatStubWorld, init: Partial<Pickup> & Pick<Pickup, 'kind'>): Pickup {
  const pk: Pickup = { id: `pk_${world.pickups.length}`, x: 0, y: 0, respawnTimer: 0, ...init };
  world.pickups.push(pk);
  return pk;
}

/**
 * 設置型ハザードを追加する。
 * @param world スタブ world
 * @param init 上書きする値
 * @returns 追加したハザード
 */
function addHazard(world: CombatStubWorld, init: Partial<Hazard> & Pick<Hazard, 'kind'>): Hazard {
  const h: Hazard = { id: `hz_${world.hazards.length}`, ownerId: 'p1', x: 0, y: 0, armTimer: 0, ttl: 10, ...init };
  world.hazards.push(h);
  return h;
}

describe('WeaponAndPickupSystem: 反社勢支援の召喚', () => {
  it('オーナーの周囲 1.8m に 90 度間隔で 4 体を配置する', () => {
    const { world, weapon } = createCombatFixture();
    world.addPlayer('p1', 10, 20);
    weapon.summonHansya('p1');
    expect(world.guards).toHaveLength(4);
    const expected = [
      [11.8, 20],
      [10, 21.8],
      [8.2, 20],
      [10, 18.2],
    ];
    world.guards.forEach((g, i) => {
      expect(g.x).toBeCloseTo(expected[i][0], 9);
      expect(g.y).toBeCloseTo(expected[i][1], 9);
      expect(g).toMatchObject({ id: `grd_${i + 1}`, ownerId: 'p1', hp: 60, fireCooldown: 0 });
    });
  });

  it('自分の既存ガードの不足分だけ補充し、他人のガードは数えない', () => {
    const { world, weapon } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    world.guards.push({ id: 'g_mine', ownerId: 'p1', x: 0, y: 0, hp: 60, fireCooldown: 0 });
    world.guards.push({ id: 'g_other', ownerId: 'p2', x: 0, y: 0, hp: 60, fireCooldown: 0 });
    weapon.summonHansya('p1');
    expect(world.guards.filter((g) => g.ownerId === 'p1')).toHaveLength(4);
  });

  it('死亡中・不在のオーナーには召喚しない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.alive = false;
    weapon.summonHansya('p1');
    weapon.summonHansya('ghost');
    expect(world.guards).toHaveLength(0);
  });
});

describe('WeaponAndPickupSystem: ガードの更新', () => {
  /**
   * オーナー p1 とガード 1 体を用意する。
   * @param gx ガード X
   * @param gy ガード Y
   * @returns fixture とガード
   */
  function guardFixture(gx: number, gy: number) {
    const fx = createCombatFixture();
    const owner = fx.world.addPlayer('p1', 0, 0);
    const g = { id: 'g1', ownerId: 'p1', x: gx, y: gy, hp: 60, fireCooldown: 0 };
    fx.world.guards.push(g);
    return { ...fx, owner, g };
  }

  it('オーナーから 3.5m を超えると 5m/s で近づき、車両押し出し判定を呼ぶ', () => {
    const { world, weapon, g } = guardFixture(6, 8);
    weapon.updateGuards(0.1);
    expect(g.x).toBeCloseTo(6 - 0.6 * 0.5, 12);
    expect(g.y).toBeCloseTo(8 - 0.8 * 0.5, 12);
    expect(world.resolveActorVehicleBlocking).toHaveBeenCalledWith(g, 0.4, 0);
  });

  it('ちょうど 3.5m なら動かない', () => {
    const { weapon, g } = guardFixture(0, 3.5);
    weapon.updateGuards(0.1);
    expect([g.x, g.y]).toEqual([0, 3.5]);
  });

  it('クールダウン中は減らすだけで撃たない', () => {
    const { world, weapon, g } = guardFixture(1, 0);
    world.addPlayer('enemy', 5, 0);
    g.fireCooldown = 0.3;
    weapon.updateGuards(0.1);
    expect(g.fireCooldown).toBeCloseTo(0.2, 12);
    expect(world.projectiles).toHaveLength(0);
  });

  it('クールダウンは 0 未満にならず、尽きた tick に撃つ', () => {
    const { world, weapon, g } = guardFixture(1, 0);
    world.addPlayer('enemy', 5, 0);
    g.fireCooldown = 0.05;
    weapon.updateGuards(0.1);
    expect(g.fireCooldown).toBe(0.45);
    expect(world.projectiles).toHaveLength(1);
  });

  it('18m 未満で最も近い生存中の敵プレイヤーへ拳銃弾を撃つ', () => {
    const { world, weapon, g } = guardFixture(1, 1);
    world.addPlayer('far', 1, 19);
    world.addPlayer('near', 4, 5);
    world.addPlayer('mid', 1, 9);
    const dead = world.addPlayer('dead', 1, 2);
    dead.alive = false;
    weapon.updateGuards(0.1);
    expect(g.fireCooldown).toBe(0.45);
    expect(world.projectiles).toHaveLength(1);
    const b = world.projectiles[0];
    expect(b.id).toBe('prj_1');
    expect(b.ownerId).toBe('p1');
    expect(b.weaponId).toBe('pistol');
    expect(b.x).toBeCloseTo(1 + 0.6 * 0.6, 12);
    expect(b.y).toBeCloseTo(1 + 0.8 * 0.6, 12);
    expect(b.vx).toBeCloseTo(0.6 * 42, 12);
    expect(b.vy).toBeCloseTo(0.8 * 42, 12);
    expect([b.ttl, b.damage, b.explosionRadius]).toEqual([0.6, 20, 0]);
  });

  it('同じ距離なら先の相手、ちょうど 18m の相手は狙わない', () => {
    const { world, weapon, g } = guardFixture(0, 1);
    world.addPlayer('edge', 0, 19);
    weapon.updateGuards(0.1);
    expect(world.projectiles).toHaveLength(0);
    expect(g.fireCooldown).toBe(0);

    const tie = guardFixture(0, 1);
    tie.world.addPlayer('a', 5, 1);
    tie.world.addPlayer('b', -5, 1);
    tie.weapon.updateGuards(0.1);
    expect(tie.world.projectiles[0].vx).toBeGreaterThan(0);
  });

  it('オーナーは狙わない', () => {
    const { world, weapon } = guardFixture(1, 0);
    weapon.updateGuards(0.1);
    expect(world.projectiles).toHaveLength(0);
  });

  it('HP 0 のガード、オーナー不在・死亡のガードを取り除く', () => {
    const { world, weapon, owner } = guardFixture(1, 0);
    world.guards.push({ id: 'g0', ownerId: 'p1', x: 0, y: 0, hp: 0, fireCooldown: 0 });
    world.guards.push({ id: 'gx', ownerId: 'ghost', x: 0, y: 0, hp: 60, fireCooldown: 0 });
    weapon.updateGuards(0.1);
    expect(world.guards.map((g) => g.id)).toEqual(['g1']);
    owner.alive = false;
    weapon.updateGuards(0.1);
    expect(world.guards).toHaveLength(0);
  });
});

describe('WeaponAndPickupSystem: 設置型ハザード', () => {
  it('寿命と起爆準備タイマーを減らし（0 未満にしない）、寿命ちょうどで消える', () => {
    const { world, weapon } = createCombatFixture();
    const a = addHazard(world, { kind: 'oil', ttl: 2, armTimer: 0.3 });
    const b = addHazard(world, { kind: 'mine', ttl: 0.1, x: 50 });
    const c = addHazard(world, { kind: 'mine', ttl: 3, armTimer: 0.05, x: 80 });
    weapon.updateHazards(0.1);
    expect(a.ttl).toBeCloseTo(1.9, 12);
    expect(a.armTimer).toBeCloseTo(0.2, 12);
    expect(c.armTimer).toBe(0);
    expect(world.hazards).toEqual([a, c]);
    expect(b.ttl).toBeLessThanOrEqual(0);
  });

  it('起爆準備中は車両が乗っても発動しない', () => {
    const { world, weapon } = createCombatFixture();
    world.addVehicle('v', 'taxi', 0, 0);
    addHazard(world, { kind: 'mine', armTimer: 0.5 });
    weapon.updateHazards(0.1);
    expect(world.hazards).toHaveLength(1);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('準備がちょうど終わった tick に発動する', () => {
    const { world, weapon } = createCombatFixture();
    world.addVehicle('v', 'taxi', 0, 0);
    addHazard(world, { kind: 'mine', armTimer: 0.1 });
    weapon.updateHazards(0.1);
    expect(world.hazards).toHaveLength(0);
  });

  it('地雷は 2m 未満の車両で小爆発（半径 5.5・威力 110）して消える', () => {
    const { world, weapon } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 1.9, 3);
    addHazard(world, { kind: 'mine', x: 0, y: 3, ownerId: 'p7' });
    weapon.updateHazards(0.1);
    expect(world.hazards).toHaveLength(0);
    expect(world.recentExplosions).toEqual([
      {
        eventId: 1,
        x: 0,
        y: 3,
        z: 0,
        radius: 5.5,
        explosionClass: 'EXPLODE_SMALL',
        attackerId: 'p7',
        detail: 'mine',
      },
    ]);
    expect(v.hp).toBeCloseTo(260 - 110 * (1 - 1.9 / 6), 9);
  });

  it('ちょうど 2m の車両・爆発済み車両では発動せず残る', () => {
    const { world, weapon } = createCombatFixture();
    world.addVehicle('v', 'taxi', 2, 0);
    const wreck = world.addVehicle('w', 'taxi', 0, 0);
    wreck.exploded = true;
    addHazard(world, { kind: 'mine' });
    weapon.updateHazards(0.1);
    expect(world.hazards).toHaveLength(1);
    expect(world.recentExplosions).toHaveLength(0);
  });

  it('オイルはアクセル中の車両を 0.45rad スピンさせて消える', () => {
    const { world, weapon } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 0, 0, 1);
    v.throttleActive = true;
    addHazard(world, { kind: 'oil' });
    weapon.updateHazards(0.1);
    expect(v.angle).toBeCloseTo(1.45, 12);
    expect(world.hazards).toHaveLength(0);
  });

  it('惰性で通過する車両はスピンしないがオイルは消える', () => {
    const { world, weapon } = createCombatFixture();
    const v = world.addVehicle('v', 'taxi', 0, 0, 1);
    addHazard(world, { kind: 'oil' });
    weapon.updateHazards(0.1);
    expect(v.angle).toBe(1);
    expect(world.hazards).toHaveLength(0);
    expect(world.recentExplosions).toHaveLength(0);
  });
});

describe('WeaponAndPickupSystem: ピックアップ', () => {
  it('再出現待ちはタイマーを減らすだけ（0 未満にしない）', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.hp = 10;
    const a = addPickup(world, { kind: 'health', respawnTimer: 1 });
    const b = addPickup(world, { kind: 'health', respawnTimer: 0.05, x: 50 });
    weapon.updatePickups(0.1);
    expect(a.respawnTimer).toBeCloseTo(0.9, 12);
    expect(b.respawnTimer).toBe(0);
    expect(p.hp).toBe(10);
  });

  it('回復は 1.8m 未満の生存プレイヤーが取得し、通知・取得記録・再出現 25 秒', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 1.7, 0);
    p.hp = 10;
    const pk = addPickup(world, { kind: 'health' });
    weapon.updatePickups(0.1);
    expect(p.hp).toBe(PLAYER_CONFIG.maxHp);
    expect(pk.respawnTimer).toBe(25);
    expect(world.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text: 'Health' }]);
    expect(world.recentPickups).toEqual([{ playerId: 'p1', x: 1.7, y: 0 }]);
  });

  it('ちょうど 1.8m・死亡中のプレイヤーは取得できず、取得は 1 人だけ', () => {
    const { world, weapon } = createCombatFixture();
    world.addPlayer('edge', 1.8, 0);
    const dead = world.addPlayer('dead', 0, 0);
    dead.alive = false;
    const pk = addPickup(world, { kind: 'armor' });
    weapon.updatePickups(0.1);
    expect(pk.respawnTimer).toBe(0);
    const a = world.addPlayer('a', 0, 0);
    const b = world.addPlayer('b', 0, 0);
    weapon.updatePickups(0.1);
    expect(a.armor).toBe(PLAYER_CONFIG.maxArmor);
    expect(b.armor).toBe(0);
    expect(world.recentHudNotices).toEqual([{ playerId: 'a', kind: 'pickup', text: 'Armor' }]);
    expect(pk.respawnTimer).toBe(25);
  });

  it('賄賂は手配度を解除し、再出現 45 秒', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.wantedLevel = 3;
    p.crimeScore = 700;
    const pk = addPickup(world, { kind: 'bribe' });
    weapon.updatePickups(0.1);
    expect([p.wantedLevel, p.crimeScore]).toEqual([0, 0]);
    expect(pk.respawnTimer).toBe(45);
    expect(world.recentHudNotices[0].text).toBe('Police Bribe');
  });

  const powerups = [
    ['invuln', 'Invulnerability', 'invulnTimer', 15],
    ['invis', 'Invisibility', 'invisTimer', 20],
    ['electro', 'ElectroFingers', 'electroTimer', 15],
    ['double_damage', 'Double Damage', 'doubleDamageTimer', 15],
    ['fast_reload', 'Fast Reload', 'fastReloadTimer', 15],
  ] as const;
  for (const [type, text, field, value] of powerups) {
    it(`パワーアップ ${type} は ${field}=${value} と「${text}」通知、再出現 45 秒`, () => {
      const { world, weapon } = createCombatFixture();
      const p = world.addPlayer('p1', 0, 0);
      const pk = addPickup(world, { kind: 'powerup', powerupType: type });
      weapon.updatePickups(0.1);
      expect(p[field]).toBe(value);
      expect(world.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text }]);
      expect(pk.respawnTimer).toBe(45);
      expect(world.recentPickups).toHaveLength(1);
    });
  }

  it('パワーアップ hansya はガード 4 体を召喚する', () => {
    const { world, weapon } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    addPickup(world, { kind: 'powerup', powerupType: 'hansya' });
    weapon.updatePickups(0.1);
    expect(world.guards).toHaveLength(4);
    expect(world.recentHudNotices[0].text).toBe('Hansya Support');
  });

  it('種別不明のパワーアップは通知しないが再出現待ちになる', () => {
    const { world, weapon } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    const pk = addPickup(world, { kind: 'powerup' });
    weapon.updatePickups(0.1);
    expect(world.recentHudNotices).toHaveLength(0);
    expect(pk.respawnTimer).toBe(45);
  });

  it('車両武装は乗車中の車両に付き、マシンガンは 50 発', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v', 'taxi', 0, 0);
    world.board(p, v);
    const pk = addPickup(world, { kind: 'vehicle_weapon', vehicleWeapon: 'machine_gun' });
    weapon.updatePickups(0.1);
    expect([v.vehicleWeapon, v.vehicleWeaponAmmo]).toEqual(['machine_gun', 50]);
    expect(pk.respawnTimer).toBe(25);
    expect(world.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text: 'Vehicle Machine Guns' }]);
    expect(world.recentPickups).toHaveLength(1);
  });

  it('マシンガン以外の車両武装は 10 発で、通知は武装名', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v', 'taxi', 0, 0);
    world.board(p, v);
    addPickup(world, { kind: 'vehicle_weapon', vehicleWeapon: 'mine' });
    weapon.updatePickups(0.1);
    expect([v.vehicleWeapon, v.vehicleWeaponAmmo]).toEqual(['mine', 10]);
    expect(world.recentHudNotices[0].text).toBe('mine');
  });

  it('徒歩・車両不在では車両武装を取れず、取得記録も残らない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const pk = addPickup(world, { kind: 'vehicle_weapon', vehicleWeapon: 'mine' });
    weapon.updatePickups(0.1);
    p.vehicleId = 'missing';
    weapon.updatePickups(0.1);
    expect(pk.respawnTimer).toBe(0);
    expect(world.recentPickups).toHaveLength(0);
    expect(world.recentHudNotices).toHaveLength(0);
  });

  it('未所持の武器は追加して持ち替え、所持済みなら上限まで補充する', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const pk = addPickup(world, { kind: 'weapon', weaponId: 'pistol' });
    weapon.updatePickups(0.1);
    expect(p.weapons).toEqual([
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: WEAPONS.pistol.pickupAmmo },
    ]);
    expect(p.activeWeaponIndex).toBe(1);
    expect(pk.respawnTimer).toBe(25);
    expect(world.recentHudNotices[0].text).toBe(WEAPONS.pistol.name);

    p.activeWeaponIndex = 0;
    pk.respawnTimer = 0;
    weapon.updatePickups(0.1);
    expect(p.weapons[1].ammo).toBe(WEAPONS.pistol.pickupAmmo * 2);
    expect(p.activeWeaponIndex).toBe(0);
    p.weapons[1].ammo = WEAPONS.pistol.maxAmmo - 1;
    pk.respawnTimer = 0;
    weapon.updatePickups(0.1);
    expect(p.weapons[1].ammo).toBe(WEAPONS.pistol.maxAmmo);
  });

  it('武器 ID のない武器ピックアップは何もしない', () => {
    const { world, weapon } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const pk = addPickup(world, { kind: 'weapon' });
    weapon.updatePickups(0.1);
    expect(p.weapons).toHaveLength(1);
    expect(pk.respawnTimer).toBe(0);
  });
});
