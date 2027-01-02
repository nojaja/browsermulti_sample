import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import { formatKillMessage } from '../../../../../src/game-app/game/rules/KillMessageFormatter';
import { PLAYER_CORPSE_DURATION_SEC } from '../../../../../src/game-app/game/systems/combat/DamageAndCrimeResolver';
import { createCombatFixture } from '../../../../helpers/world/combatStubWorld';

/**
 * 撃破時のキルメッセージ期待値を作る。
 * @param attackerName 攻撃者表示名
 * @param victimName 被害者名
 * @param cause キル要因
 * @param detail キル詳細キー
 * @returns 期待されるメッセージ
 */
function expectedKillText(attackerName: string | null, victimName: string, cause: KillCause, detail?: string): string {
  return formatKillMessage({ attackerName, victimName, cause, detail });
}

describe('DamageAndCrimeResolver: 乗車中ダメージの車両肩代わり', () => {
  it('乗車中は車両 HP が減り、攻撃者が記録され、プレイヤー HP は減らない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 5, 0);
    const v = world.addVehicle('v1', 'taxi', 0, 0);
    world.board(p, v);
    damage.damagePlayer('p1', 30, 'p2');
    expect(v.hp).toBe(260 - 30);
    expect(v.lastDamageBy).toBe('p2');
    expect(p.hp).toBe(100);
  });

  it('攻撃者なしでは車両の lastDamageBy を変えない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v1', 'taxi', 0, 0);
    world.board(p, v);
    damage.damagePlayer('p1', 30, null);
    expect(v.hp).toBe(230);
    expect(v.lastDamageBy).toBeNull();
    v.lastDamageBy = 'p2';
    damage.damagePlayer('p1', 30, null);
    expect(v.lastDamageBy).toBe('p2');
  });

  it('乗車中のパトカー（警官乗車扱い）へのダメージ転送で手配度が Lv.1 に上がる', () => {
    const { world, damage } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const victim = world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 5, 0);
    const v = world.addVehicle('v1', 'police', 0, 0);
    world.board(victim, v);
    v.isPoliceNpc = true;
    damage.damagePlayer('p1', 10, 'p2');
    expect(world.players.get('p2')!.wantedLevel).toBe(1);
  });

  it('列車は肩代わりするが HP は減らず、爆発済み車両は肩代わりしない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const train = world.addVehicle('t1', 'train', 0, 0);
    train.hp = 1000;
    world.board(p, train);
    damage.damagePlayer('p1', 30, null);
    expect(train.hp).toBe(1000);
    expect(p.hp).toBe(100);

    const v = world.addVehicle('v2', 'taxi', 0, 0);
    v.exploded = true;
    p.vehicleId = v.id;
    damage.damagePlayer('p1', 30, null);
    expect(p.hp).toBe(70);
  });

  it('乗車中車両が存在しなければ本人が被弾する', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.vehicleId = 'missing';
    damage.damagePlayer('p1', 25, null);
    expect(p.hp).toBe(75);
  });
});

describe('DamageAndCrimeResolver: 被弾記録とダメージ無効条件', () => {
  it('他プレイヤーからの攻撃は lastAttackedBy と attackedSeq を進める', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 5, 0);
    damage.damagePlayer('p1', 5, 'p2');
    damage.damagePlayer('p1', 5, 'p2');
    expect(p.lastAttackedBy).toBe('p2');
    expect(p.attackedSeq).toBe(2);
  });

  it('自分自身・存在しない攻撃者・null からの攻撃は記録しない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    damage.damagePlayer('p1', 5, 'p1');
    damage.damagePlayer('p1', 5, 'npc_1');
    damage.damagePlayer('p1', 5, null);
    expect(p.lastAttackedBy).toBeUndefined();
    expect(p.attackedSeq).toBeUndefined();
    expect(p.hp).toBe(85);
  });

  it('無敵中・読み込み中・爆心吹っ飛び中・死亡中はダメージも被弾記録も無い', () => {
    const { world, damage } = createCombatFixture();
    world.addPlayer('p2', 5, 0);
    const inv = world.addPlayer('inv', 0, 0, { invulnTimer: 1 });
    const loading = world.addPlayer('ld', 0, 0);
    loading.loading = true;
    const pending = world.addPlayer('pd', 0, 0);
    pending.pendingExplosionKill = { attackerId: null, cause: KillCause.WEAPON };
    const dead = world.addPlayer('dd', 0, 0);
    dead.alive = false;
    for (const id of ['inv', 'ld', 'pd', 'dd']) damage.damagePlayer(id, 50, 'p2');
    damage.damagePlayer('nobody', 50, 'p2');
    for (const p of [inv, loading, pending, dead]) {
      expect(p.hp).toBe(100);
      expect(p.attackedSeq).toBeUndefined();
    }
  });

  it('ダメージ 0 は撃破処理に進まず、HP 0 以下で撃破される', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.hp = 0.5;
    damage.damagePlayer('p1', 0, null);
    expect(p.alive).toBe(true);
    damage.damagePlayer('p1', 0.5, null);
    expect(p.alive).toBe(false);
    expect(world.recentKills).toHaveLength(1);
  });

  it('HP が残る被弾では撃破されない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    damage.damagePlayer('p1', 99, null);
    expect(p.alive).toBe(true);
    expect(world.recentKills).toHaveLength(0);
  });
});

describe('DamageAndCrimeResolver: 撃破処理', () => {
  it('撃破で死体・リスポーン待ち・降車・記録・通知が揃う', () => {
    const { world, damage } = createCombatFixture();
    const victim = world.addPlayer('p1', 3, 4, { name: 'Bob', angle: 1.25, z: 2 });
    world.addPlayer('p2', 5, 0, { name: 'Alice' });
    victim.colorIndex = 3;
    victim.isCharred = true;
    victim.pendingExit = true;
    victim.throwChargeSec = 1.5;
    victim.wantedLevel = 2;
    victim.crimeScore = 300;
    world.rules.recordKill.mockReturnValue(0);
    damage.damagePlayer('p1', 200, 'p2', KillCause.WEAPON, 'pistol');

    expect(victim.alive).toBe(false);
    expect(victim.respawnTimer).toBe(PLAYER_CONFIG.respawnWaitSec);
    expect(victim.pendingExit).toBe(false);
    expect(victim.throwChargeSec).toBe(0);
    expect(victim.lastKilledBy).toBe('p2');
    expect(victim.wantedLevel).toBe(0);
    expect(victim.crimeScore).toBe(0);
    expect(world.playerCorpses).toEqual([
      {
        id: 'pcorpse_1',
        playerId: 'p1',
        x: 3,
        y: 4,
        z: 2,
        angle: 1.25,
        colorIndex: 3,
        isCharred: true,
        timer: PLAYER_CORPSE_DURATION_SEC,
      },
    ]);
    expect(world.rules.recordKill).toHaveBeenCalledWith('p2', 'p1', KillCause.WEAPON, 'pistol', 2);
    expect(world.recentKills).toEqual([{ attackerId: 'p2', victimId: 'p1', x: 3, y: 4 }]);
    expect(world.recentHudNotices).toEqual([
      { playerId: 'p1', kind: 'kill', text: expectedKillText('Alice', 'Bob', KillCause.WEAPON, 'pistol') },
    ]);
  });

  it('焼死でない死体は isCharred=false になる', () => {
    const { world, damage } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    damage.damagePlayer('p1', 200, null);
    expect(world.playerCorpses[0].isCharred).toBe(false);
  });

  it('乗車中の撃破（肩代わり不可の車両）では運転席を空ける', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v1', 'taxi', 0, 0);
    world.board(p, v);
    v.exploded = true;
    damage.damagePlayer('p1', 200, null);
    expect(p.vehicleId).toBeNull();
    expect(v.driverId).toBeNull();
  });

  it('自滅・NPC による撃破では lastKilledBy を設定しない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.armor = 0;
    p.hp = 1;
    p.pendingExplosionKill = { attackerId: 'p1', cause: KillCause.WEAPON };
    damage.finalizePendingExplosionKill(p);
    expect(p.lastKilledBy).toBeUndefined();

    const q = world.addPlayer('q1', 0, 0);
    damage.damagePlayer('q1', 200, 'npc_9');
    expect(q.lastKilledBy).toBeUndefined();
  });
});

describe('DamageAndCrimeResolver: 攻撃者名の解決', () => {
  const roles = [
    ['cop', '警察'],
    ['swat_trooper', 'SWAT'],
    ['agent', '特殊エージェント'],
    ['soldier', '軍隊'],
    ['hansya_member', '反社勢'],
    ['civilian', '市民'],
  ] as const;
  for (const [role, label] of roles) {
    it(`NPC（${role}）による撃破は「${label}」と表示される`, () => {
      const { world, damage } = createCombatFixture();
      world.addPlayer('p1', 0, 0, { name: 'Bob' });
      world.addPed('npc_1', 3, 0, role);
      damage.damagePlayer('p1', 200, 'npc_1', KillCause.WEAPON, 'pistol');
      expect(world.recentHudNotices[0].text).toBe(expectedKillText(label, 'Bob', KillCause.WEAPON, 'pistol'));
    });
  }

  it('不明な攻撃者 ID は名前なし（環境死扱い）', () => {
    const { world, damage } = createCombatFixture();
    world.addPlayer('p1', 0, 0, { name: 'Bob' });
    world.addPed('npc_1', 3, 0, 'cop');
    damage.damagePlayer('p1', 200, 'npc_x', KillCause.WEAPON, 'pistol');
    expect(world.recentHudNotices[0].text).toBe(expectedKillText(null, 'Bob', KillCause.WEAPON, 'pistol'));
  });

  it('SUICIDE_OR_COP の他者撃破は「警察」、水死・自殺・自分自身は警察にしない', () => {
    const cases: Array<{ attacker: string | null; detail?: string; name: string | null }> = [
      { attacker: null, detail: 'cop', name: '警察' },
      { attacker: null, detail: 'water', name: null },
      { attacker: null, detail: 'suicide', name: null },
      { attacker: 'p1', detail: 'cop', name: 'Bob' },
    ];
    for (const c of cases) {
      const { world, damage } = createCombatFixture();
      const p = world.addPlayer('p1', 0, 0, { name: 'Bob' });
      p.pendingExplosionKill = { attackerId: c.attacker, cause: KillCause.SUICIDE_OR_COP, detail: c.detail };
      damage.finalizePendingExplosionKill(p);
      const expected = expectedKillText(c.name, 'Bob', KillCause.SUICIDE_OR_COP, c.detail);
      expect(world.recentHudNotices[0].text, JSON.stringify(c)).toBe(expected);
    }
  });

  it('WEAPON 要因で攻撃者なしなら警察表示にならない（null 名）', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0, { name: 'Bob' });
    p.pendingExplosionKill = { attackerId: null, cause: KillCause.WEAPON, detail: 'mine' };
    damage.finalizePendingExplosionKill(p);
    expect(world.recentHudNotices[0].text).toBe(expectedKillText(null, 'Bob', KillCause.WEAPON, 'mine'));
  });
});

describe('DamageAndCrimeResolver: 撃破ポップアップと犯罪スコア', () => {
  it('報酬ポイントが正なら要因別カテゴリのポップアップを出す', () => {
    const cases: Array<[KillCause, string]> = [
      [KillCause.VEHICLE_RAM, 'kill_ram'],
      [KillCause.CAR_BOMB, 'kill_bomb'],
      [KillCause.WEAPON, 'kill_weapon'],
    ];
    for (const [cause, category] of cases) {
      const { world, damage } = createCombatFixture();
      world.addPlayer('p1', 2, 3, { z: 1 });
      world.addPlayer('p2', 5, 0);
      world.rules.recordKill.mockReturnValue(40);
      damage.damagePlayer('p1', 200, 'p2', cause);
      expect(world.recentScorePopups).toEqual([{ x: 2, y: 3, z: 2, amount: 40, category }]);
    }
  });

  it('報酬 0 ではポップアップを出さない', () => {
    const { world, damage } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 5, 0);
    damage.damagePlayer('p1', 200, 'p2');
    expect(world.recentScorePopups).toHaveLength(0);
  });

  it('警察有効時は撃破者に犯罪スコア 50、無効時は加算しない', () => {
    const on = createCombatFixture();
    on.world.rules.config.copsEnabled = true;
    on.world.addPlayer('p1', 0, 0);
    const k = on.world.addPlayer('p2', 5, 0);
    on.damage.damagePlayer('p1', 200, 'p2');
    expect(k.crimeScore).toBe(50);

    const off = createCombatFixture();
    off.world.addPlayer('p1', 0, 0);
    const k2 = off.world.addPlayer('p2', 5, 0);
    off.damage.damagePlayer('p1', 200, 'p2');
    expect(k2.crimeScore).toBe(0);
  });

  it('自滅・SUICIDE_OR_COP・攻撃者なしはポップアップも犯罪スコアも無い', () => {
    const { world, damage } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    world.rules.recordKill.mockReturnValue(40);
    const self = world.addPlayer('p1', 0, 0);
    self.pendingExplosionKill = { attackerId: 'p1', cause: KillCause.WEAPON };
    damage.finalizePendingExplosionKill(self);
    const k = world.addPlayer('p2', 5, 0);
    const v = world.addPlayer('p3', 0, 0);
    v.pendingExplosionKill = { attackerId: 'p2', cause: KillCause.SUICIDE_OR_COP };
    damage.finalizePendingExplosionKill(v);
    world.addPlayer('p4', 0, 0);
    damage.damagePlayer('p4', 200, null);
    expect(world.recentScorePopups).toHaveLength(0);
    expect(self.crimeScore).toBe(0);
    expect(k.crimeScore).toBe(0);
  });
});

describe('DamageAndCrimeResolver: 死体・吹っ飛び即死・リスポーン', () => {
  it('死体タイマーを減らし、0 以下で取り除く', () => {
    const { world, damage } = createCombatFixture();
    world.addPlayer('p1', 0, 0);
    world.addPlayer('p2', 0, 0);
    damage.damagePlayer('p1', 200, null);
    damage.damagePlayer('p2', 200, null);
    world.playerCorpses[0].timer = 1;
    world.playerCorpses[1].timer = 0.5;
    damage.updatePlayerCorpses(0.5);
    expect(world.playerCorpses.map((c) => c.playerId)).toEqual(['p1']);
    expect(world.playerCorpses[0].timer).toBe(0.5);
  });

  it('吹っ飛び即死の確定は保留が無い・既に死亡なら何もしない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    damage.finalizePendingExplosionKill(p);
    expect(p.alive).toBe(true);
    p.pendingExplosionKill = { attackerId: null, cause: KillCause.WEAPON };
    p.alive = false;
    damage.finalizePendingExplosionKill(p);
    expect(world.recentKills).toHaveLength(0);
  });

  it('吹っ飛び即死を確定するとアーマー・HP が 0 になり保留が消える', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    p.armor = 50;
    p.pendingExplosionKill = { attackerId: null, cause: KillCause.WEAPON };
    damage.finalizePendingExplosionKill(p);
    expect(p.pendingExplosionKill).toBeNull();
    expect(p.armor).toBe(0);
    expect(p.hp).toBe(0);
    expect(p.alive).toBe(false);
  });

  it('リスポーンで状態をすべて初期化する', () => {
    const { world, damage } = createCombatFixture();
    world.groundZ = 1.5;
    const p = world.addPlayer('p1', 0, 0);
    Object.assign(p, {
      vz: 3,
      vx: 2,
      vy: 1,
      downed: true,
      stunTimer: 2,
      stunCooldown: 2,
      onFire: true,
      fireTimer: 3,
      hp: 0,
      armor: 30,
      alive: false,
      invisTimer: 3,
      electroTimer: 3,
      electroCooldown: 3,
      doubleDamageTimer: 3,
      fastReloadTimer: 3,
      activeWeaponIndex: 1,
      botTargetId: 'x',
      botTargetTimer: 4,
      wantedLevel: 3,
      crimeScore: 700,
    });
    p.pendingExplosionKill = { attackerId: null, cause: KillCause.WEAPON };
    p.weapons.push({ id: 'pistol', ammo: 10 });
    damage.respawnPlayer(p);
    expect(world.mapQuery.selectSafeSpawnPoint).toHaveBeenCalledWith('p1');
    expect({ x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz }).toEqual({
      x: 50,
      y: 60,
      z: 1.5,
      vx: 0,
      vy: 0,
      vz: 0,
    });
    expect(p.downed).toBe(false);
    expect(p.pendingExplosionKill).toBeNull();
    expect([p.stunTimer, p.stunCooldown, p.fireTimer, p.armor]).toEqual([0, 0, 0, 0]);
    expect(p.onFire).toBe(false);
    expect(p.hp).toBe(PLAYER_CONFIG.maxHp);
    expect(p.alive).toBe(true);
    expect(p.invulnTimer).toBe(PLAYER_CONFIG.respawnInvulnSec);
    expect([p.invisTimer, p.electroTimer, p.electroCooldown, p.doubleDamageTimer, p.fastReloadTimer]).toEqual([
      0, 0, 0, 0, 0,
    ]);
    expect(p.weapons).toEqual([{ id: 'fist', ammo: Infinity }]);
    expect(p.activeWeaponIndex).toBe(0);
    expect(p.botTargetId).toBeNull();
    expect(p.botTargetTimer).toBe(0);
    expect(p.wantedLevel).toBe(0);
    expect(p.crimeScore).toBe(0);
  });
});

describe('DamageAndCrimeResolver: 法執行車両への攻撃', () => {
  /**
   * 警察有効・攻撃者 p2 とパトカーを用意する。
   * @returns fixture と車両
   */
  function lawFixture() {
    const fx = createCombatFixture();
    fx.world.rules.config.copsEnabled = true;
    const attacker = fx.world.addPlayer('p2', 0, 0);
    const v = fx.world.addVehicle('v1', 'police', 7, 8);
    v.driverId = 'cop_driver';
    return { ...fx, attacker, v };
  }

  for (const role of ['police', 'swat', 'agent', 'military'] as const) {
    it(`AI 運転手（${role}）の法執行車両を撃つと Lv.1 になり、犯行地点は車両位置`, () => {
      const { damage, attacker, v, world } = lawFixture();
      v.aiDriver = { role } as never;
      damage.reportLawEnforcementVehicleAttack(v, 'p2');
      expect(attacker.wantedLevel).toBe(1);
      expect(attacker.crimeScore).toBe(100);
      expect([attacker.lastCrimeX, attacker.lastCrimeY]).toEqual([7, 8]);
      expect(world.recentWantedIncreases).toEqual(['p2']);
    });
  }

  it('警官 NPC フラグの車両も対象', () => {
    const { damage, attacker, v } = lawFixture();
    v.isPoliceNpc = true;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    expect(attacker.wantedLevel).toBe(1);
  });

  it('民間車でも isPoliceNpc なら法執行扱い', () => {
    const { damage, attacker, world } = lawFixture();
    const v = world.addVehicle('v2', 'taxi', 0, 0);
    v.driverId = 'cop';
    v.isPoliceNpc = true;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    expect(attacker.wantedLevel).toBe(1);
  });

  it('無人・民間ロール運転手・自分が運転・既に手配中・警察無効・攻撃者なしでは上げない', () => {
    const { damage, attacker, v, world } = lawFixture();
    v.aiDriver = { role: 'civilian' } as never;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    v.aiDriver = { role: 'police' } as never;
    v.driverId = null;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    v.driverId = 'p2';
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    damage.reportLawEnforcementVehicleAttack(v, null);
    v.driverId = 'cop_driver';
    damage.reportLawEnforcementVehicleAttack(v, 'ghost');
    expect(attacker.crimeScore).toBe(0);
    const civ = world.addVehicle('v3', 'taxi', 0, 0);
    civ.driverId = 'x';
    civ.aiDriver = { role: 'police' } as never;
    damage.reportLawEnforcementVehicleAttack(civ, 'p2');
    expect(attacker.crimeScore).toBe(0);

    attacker.wantedLevel = 2;
    attacker.crimeScore = 300;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    expect(attacker.crimeScore).toBe(300);

    world.rules.config.copsEnabled = false;
    attacker.wantedLevel = 0;
    damage.reportLawEnforcementVehicleAttack(v, 'p2');
    expect(attacker.crimeScore).toBe(300);
  });
});

describe('DamageAndCrimeResolver: 犯罪スコアと手配度', () => {
  it('閾値ちょうどで手配度が上がり、上昇時のみ通知する', () => {
    const { world, damage } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const p = world.addPlayer('p1', 4, 5);
    p.wantedCooldownTimer = 9;
    damage.addCrimeScore('p1', 99);
    expect(p.wantedLevel).toBe(0);
    expect(world.recentWantedIncreases).toEqual([]);
    expect(p.wantedCooldownTimer).toBe(0);
    expect([p.lastCrimeX, p.lastCrimeY]).toEqual([4, 5]);
    damage.addCrimeScore('p1', 1, 10, 11);
    expect(p.wantedLevel).toBe(1);
    expect([p.lastCrimeX, p.lastCrimeY]).toEqual([10, 11]);
    expect(world.recentWantedIncreases).toEqual(['p1']);
    damage.addCrimeScore('p1', 10);
    expect(p.wantedLevel).toBe(1);
    expect(world.recentWantedIncreases).toEqual(['p1']);
    damage.addCrimeScore('p1', 190);
    expect(p.wantedLevel).toBe(2);
    expect(world.recentWantedIncreases).toEqual(['p1', 'p1']);
  });

  it('上限手配度ちょうどまでは上がり、それ以上は上がらない', () => {
    const { world, damage } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    world.rules.config.maxWantedLevel = 2;
    const p = world.addPlayer('p1', 0, 0);
    damage.addCrimeScore('p1', 5000);
    expect(p.wantedLevel).toBe(2);
  });

  it('手配度が下がる場合も新しい値を反映し、通知はしない', () => {
    const { world, damage } = createCombatFixture();
    world.rules.config.copsEnabled = true;
    const p = world.addPlayer('p1', 0, 0);
    p.wantedLevel = 3;
    damage.addCrimeScore('p1', 100);
    expect(p.wantedLevel).toBe(1);
    expect(world.recentWantedIncreases).toEqual([]);
  });

  it('警察無効・存在しないプレイヤーでは何もしない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    damage.addCrimeScore('p1', 500);
    damage.addCrimeScore('ghost', 500);
    damage.clearWantedLevel('ghost');
    expect(p.crimeScore).toBe(0);
  });

  it('手配解除で全項目を初期化する', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    Object.assign(p, { wantedLevel: 3, crimeScore: 700, wantedCooldownTimer: 4, lastCrimeX: 1, lastCrimeY: 2 });
    damage.clearWantedLevel('p1');
    expect([p.wantedLevel, p.crimeScore, p.wantedCooldownTimer, p.lastCrimeX, p.lastCrimeY]).toEqual([
      0,
      0,
      0,
      null,
      null,
    ]);
  });
});

describe('DamageAndCrimeResolver: 近接ヒット・NPC 弾・逮捕', () => {
  it('近接ヒットは火花（方向×4.5）と、出血指定時のみ血しぶきを記録する', () => {
    const { world, damage } = createCombatFixture();
    damage.recordMeleeHit('p1', 1, 2, 0.6, -0.8, false, false, false);
    expect(world.recentMeleeHits).toEqual([{ attackerId: 'p1', x: 1, y: 2 }]);
    expect(world.recentSparks).toEqual([
      { x: 1, y: 2, vx: 0.6 * 4.5, vy: -0.8 * 4.5, paintHex: 0xfef08a, kind: 'bullet_spark' },
    ]);
    expect(world.recentBloodSparks).toEqual([]);
    damage.recordMeleeHit('p1', 3, 4, 1, 0, true, true, true);
    expect(world.recentBloodSparks).toEqual([{ x: 3, y: 4, dirX: 1, dirY: 0, isFatal: true, isCharred: true }]);
  });

  it('NPC 弾は指定値で生成され、キル要因の既定は WEAPON', () => {
    const { world, damage } = createCombatFixture();
    damage.pushNpcProjectile({ ownerId: 'npc', weaponId: 'pistol', x: 1, y: 2, vx: 3, vy: 4, ttl: 0.5, damage: 9 });
    damage.pushNpcProjectile({
      ownerId: 'npc',
      weaponId: 'pistol',
      x: 1,
      y: 2,
      vx: 3,
      vy: 4,
      ttl: 0.5,
      damage: 9,
      killCause: KillCause.SUICIDE_OR_COP,
    });
    expect(world.projectiles[0]).toEqual({
      id: 'prj_1',
      ownerId: 'npc',
      weaponId: 'pistol',
      x: 1,
      y: 2,
      vx: 3,
      vy: 4,
      ttl: 0.5,
      damage: 9,
      explosionRadius: 0,
      killCause: KillCause.WEAPON,
    });
    expect(world.projectiles[1].killCause).toBe(KillCause.SUICIDE_OR_COP);
  });

  it('逮捕で降車・停止・手配解除・BUSTED 通知', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    const v = world.addVehicle('v1', 'taxi', 0, 0);
    world.board(p, v);
    Object.assign(p, { vx: 3, vy: 4, pendingExit: true, throwChargeSec: 1, wantedLevel: 2, crimeScore: 300 });
    damage.bustPlayer('p1');
    expect(world.vehiclePhysics.exitVehicle).toHaveBeenCalledWith(p);
    expect(p.alive).toBe(false);
    expect(p.respawnTimer).toBe(PLAYER_CONFIG.respawnWaitSec);
    expect(p.pendingExit).toBe(false);
    expect(p.throwChargeSec).toBe(0);
    expect([p.vx, p.vy]).toEqual([0, 0]);
    expect(p.wantedLevel).toBe(0);
    expect(world.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'busted', text: 'BUSTED!' }]);
  });

  it('徒歩の逮捕では降車処理を呼ばず、死亡中・不在なら何もしない', () => {
    const { world, damage } = createCombatFixture();
    const p = world.addPlayer('p1', 0, 0);
    damage.bustPlayer('p1');
    expect(world.vehiclePhysics.exitVehicle).not.toHaveBeenCalled();
    damage.bustPlayer('p1');
    damage.bustPlayer('ghost');
    expect(world.recentHudNotices).toHaveLength(1);
    expect(p.alive).toBe(false);
  });
});
