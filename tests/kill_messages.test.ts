import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WorldState } from '../src/game/WorldState';
import { KillCause, MatchRulesEngine } from '../src/game/rules/GameRules';
import { formatKillMessage } from '../src/game/rules/KillMessageFormatter';

const EXPECTED_PISTOL_KILL_MSG = 'bot1がピストルでbot2を打ち抜いた';

describe('死亡メッセージの外部マスタ化と「誰が何で何をどうしたか」表示', () => {
  it('外部マスタファイル src/game/data/killMessages.json が存在し有効なJSONである', () => {
    const filePath = resolve(process.cwd(), 'src/game/data/killMessages.json');
    expect(existsSync(filePath)).toBe(true);
    const raw = JSON.parse(readFileSync(filePath, 'utf-8'));
    expect(raw).toHaveProperty('entries');
    expect(raw.entries).toHaveProperty('pistol');
    expect(raw.entries.pistol.tool).toBe('ピストル');
  });

  it('formatKillMessage は外部マスタに従って誰が何で何をどうしたかを生成する', () => {
    expect(
      formatKillMessage({
        attackerName: 'bot1',
        victimName: 'bot2',
        cause: KillCause.WEAPON,
        detail: 'pistol',
      })
    ).toBe(EXPECTED_PISTOL_KILL_MSG);

    const rocketMsg = formatKillMessage({
      attackerName: 'Alice',
      victimName: 'Bob',
      cause: KillCause.WEAPON,
      detail: 'rocket',
    });
    expect(rocketMsg).toContain('Alice');
    expect(rocketMsg).toContain('ロケットランチャー');
    expect(rocketMsg).toContain('Bob');

    const ramMsg = formatKillMessage({
      attackerName: 'bot1',
      victimName: 'bot2',
      cause: KillCause.VEHICLE_RAM,
    });
    expect(ramMsg).toContain('bot1');
    expect(ramMsg).toContain('bot2');
    expect(ramMsg).not.toContain('wasted');

    const bombMsg = formatKillMessage({
      attackerName: 'bot1',
      victimName: 'bot2',
      cause: KillCause.CAR_BOMB,
    });
    expect(bombMsg).toContain('bot1');
    expect(bombMsg).toContain('車載爆弾');
    expect(bombMsg).toContain('bot2');

    const waterMsg = formatKillMessage({
      attackerName: null,
      victimName: 'bot2',
      cause: KillCause.SUICIDE_OR_COP,
      detail: 'water',
    });
    expect(waterMsg).toContain('bot2');
    expect(waterMsg).not.toContain('committed suicide');
  });

  it('WorldState でピストルによりプレイヤーが死亡したとき recentHudNotices に「誰が何で何をどうしたか」が発行される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();

    const p1 = world.addPlayer('p1', 'bot1', true);
    const p2 = world.addPlayer('p2', 'bot2', true);
    p1.invulnTimer = 0;
    p2.invulnTimer = 0;
    p2.hp = 20;

    world.projectiles.push({
      id: 'prj_kill_test',
      ownerId: p1.id,
      weaponId: 'pistol',
      x: p2.x - 0.5,
      y: p2.y,
      vx: 45,
      vy: 0,
      ttl: 1.0,
      damage: 25,
      explosionRadius: 0,
    });

    for (let i = 0; i < 5; i++) {
      world.step(1 / 60);
      if (!p2.alive) break;
    }

    expect(p2.alive).toBe(false);
    const killNotice = world.recentHudNotices.find((n) => n.kind === 'kill');
    expect(killNotice).toBeDefined();
    expect(killNotice!.text).toBe(EXPECTED_PISTOL_KILL_MSG);
    expect(killNotice!.text).not.toContain('You wasted');
  });

  it('MatchRulesEngine のフィードにも外部マスタ形式のキルメッセージが記録される', () => {
    const engine = new MatchRulesEngine(
      {
        mode: 'frag',
        mapId: 'shibuya',
        targetValue: 5,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      [
        { id: 'p1', name: 'bot1', isBot: true, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false },
        { id: 'p2', name: 'bot2', isBot: true, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false },
      ]
    );

    engine.recordKill('p1', 'p2', KillCause.WEAPON, 'pistol');
    expect(engine.killFeed[0].message).toBe(EXPECTED_PISTOL_KILL_MSG);
  });

  it('警察がピストルや近接攻撃でプレイヤーを倒したとき、attacker（警察）が欠落せず表示される', () => {
    const copPistolMsg = formatKillMessage({
      attackerName: null,
      victimName: 'Alice',
      cause: KillCause.SUICIDE_OR_COP,
      detail: 'pistol',
    });
    expect(copPistolMsg).toBe('警察がピストルでAliceを打ち抜いた');

    const copDirectMsg = formatKillMessage({
      attackerName: '警察',
      victimName: 'Alice',
      cause: KillCause.SUICIDE_OR_COP,
    });
    expect(copDirectMsg).toContain('警察');
    expect(copDirectMsg).toContain('Alice');
    expect(copDirectMsg).not.toContain('自滅');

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
    p1.invulnTimer = 0;
    p1.hp = 10;

    const cop = world.npcManager.spawnPedestrian('cop', p1.x - 1, p1.y, undefined, 'pistol');
    world.spawnNpcProjectile(
      cop.id,
      'pistol',
      p1.x - 0.5,
      p1.y,
      45,
      0,
      1.0,
      25,
      KillCause.SUICIDE_OR_COP
    );

    for (let i = 0; i < 5; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }

    expect(p1.alive).toBe(false);
    const killNotice = world.recentHudNotices.find((n) => n.kind === 'kill');
    expect(killNotice).toBeDefined();
    expect(killNotice!.text).toBe('警察がピストルでAliceを打ち抜いた');
  });
});
