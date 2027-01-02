import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { findOpenBarrierNodes } from '../../../../../src/domain/road/barrierZones';
import type { MapProject } from '../../../../../src/domain/schema/mapSchema';
import type { TutorialConfig } from '../../../../../src/domain/schema/tutorialSchema';
import { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import { TutorialSystem, type TutorialWorldPort } from '../../../../../src/game-app/game/systems/tutorial/TutorialSystem';
import { WorldState } from '../../../../../src/game-app/game/WorldState';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { testMatchConfig } from '../../../../helpers/world/testMatchConfig';

const TUTORIAL_MAP_PATH = 'assets/map/v3/tutorial.json';

/**
 * テスト用のチュートリアルワールドポートを生成する
 * @returns モックポートと状態参照
 */
function createMockPort() {
  let score = 0;
  const aliveNpcs = new Set<string>();
  const popups: Array<{ amount: number }> = [];
  const port: TutorialWorldPort = {
    /**
     * 地面高さを返す
     * @returns 0
     */
    getGroundElevationAt: () => 0,
    /**
     * ポイントを加算する
     * @param _pid プレイヤーID
     * @param pts ポイント
     */
    addPoints: (_pid, pts) => {
      score += pts;
    },
    /**
     * スコアポップアップを記録する
     * @param ev イベント
     */
    pushScorePopup: (ev) => {
      popups.push({ amount: ev.amount });
    },
    /**
     * テスト用敵 NPC を生成する
     * @param spawn スポーン設定
     * @returns 生成ID一覧
     */
    spawnMeleeEnemyNpc: (spawn) => {
      const ids = Array.from({ length: spawn.count ?? 1 }, (_, i) => `tut_npc_${i}`);
      for (const id of ids) aliveNpcs.add(id);
      return ids;
    },
    /**
     * NPC 生存判定を返す
     * @param id NPC ID
     * @returns 生存していれば true
     */
    isNpcAlive: (id) => aliveNpcs.has(id),
    /**
     * プレイヤーの現在スコアを返す
     * @returns スコア
     */
    getPlayerScore: () => score,
  };
  return {
    port,
    aliveNpcs,
    popups,
    /**
     * 現在スコアを返す
     * @returns スコア
     */
    getScore: () => score,
  };
}

/**
 * 全 10 ステップ構成のテスト用チュートリアル設定を生成する
 * @returns TutorialConfig
 */
function createFullTutorialConfig(): TutorialConfig {
  return {
    enabled: true,
    startX: 80,
    startY: 200,
    nextMapId: 'shibuya',
    steps: [
      {
        id: 's1',
        title: '移動',
        description: '{glyph:move}',
        glyphActions: ['move'],
        objective: 'reach_zone',
        targetZone: { x: 120, y: 200, radius: 6 },
      },
      {
        id: 's2',
        title: 'ジャンプ',
        description: '{glyph:jump}',
        glyphActions: ['jump'],
        objective: 'jump',
      },
      {
        id: 's3',
        title: '乗車',
        description: '{glyph:enter_exit}',
        glyphActions: ['enter_exit'],
        objective: 'enter_vehicle',
      },
      {
        id: 's4',
        title: '運転',
        description: '{glyph:drive}',
        glyphActions: ['drive', 'minimap'],
        objective: 'drive_to_zone',
        targetZone: { x: 250, y: 200, radius: 8 },
        highlightMinimap: true,
      },
      {
        id: 's5',
        title: '降車',
        description: '{glyph:enter_exit}',
        glyphActions: ['enter_exit'],
        objective: 'exit_vehicle_at_zone',
        targetZone: { x: 350, y: 200, radius: 8 },
      },
      {
        id: 's6',
        title: 'ポイント',
        description: 'ポイント獲得',
        glyphActions: ['move'],
        objective: 'earn_points',
        targetZone: { x: 380, y: 200, radius: 6 },
        rewardPoints: 1000,
      },
      {
        id: 's7',
        title: '武器取得',
        description: '武器を取る',
        glyphActions: ['move'],
        objective: 'pickup_weapon',
      },
      {
        id: 's8',
        title: '敵撃破',
        description: '{glyph:attack}',
        glyphActions: ['attack'],
        objective: 'defeat_npc',
        enemyNpc: { x: 420, y: 200, count: 1, hp: 30 },
      },
      {
        id: 's9',
        title: '回復',
        description: '回復する',
        glyphActions: ['move'],
        objective: 'pickup_health',
        capPlayerHpOnStart: 50,
      },
      {
        id: 's10',
        title: 'ラップアップ',
        description: '完了！',
        glyphActions: ['confirm'],
        objective: 'confirm',
        successEffect: 'confetti',
      },
    ],
  };
}

describe('TutorialSystem', () => {
  it('全10ステップを順に達成してラップアップまで進行できる', () => {
    const { port, aliveNpcs, popups, getScore } = createMockPort();
    const sys = new TutorialSystem(createFullTutorialConfig(), port);
    const p = new PlayerActor({ id: 'p1', name: 'P1', isBot: false, colorIndex: 0, x: 80, y: 200, z: 0 });

    // 1. 移動
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(0);
    expect(sys.getActiveMarker()?.frame.x).toBe(120);
    p.x = 120;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(1);
    expect(sys.recentStepClears).toHaveLength(1);

    // 2. ジャンプ
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(1);
    p.vz = 8;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(2);
    p.vz = 0;

    // 3. 乗車
    sys.step(0.016, p);
    p.vehicleId = 'veh_1';
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(3);

    // 4. 運転
    p.x = 250;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(4);

    // 5. 目的地マーカーまで移動して降りる
    p.x = 350;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(4);
    p.vehicleId = null;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(5);

    // 6. ポイント獲得
    p.x = 380;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(6);
    expect(getScore()).toBe(1000);
    expect(popups).toHaveLength(1);

    // 7. 武器取得
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(6);
    p.weapons.push({ id: 'pistol', ammo: 30 });
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(7);

    // 8. 殴ってくる NPC を倒す
    sys.step(0.016, p);
    expect(aliveNpcs.size).toBe(1);
    expect(sys.getStepIndex()).toBe(7);
    aliveNpcs.clear();
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(8);

    // 9. 回復の仕方（開始時に HP 上限 50 に調整され、回復すると次へ）
    sys.step(0.016, p);
    expect(p.hp).toBe(50);
    expect(sys.getStepIndex()).toBe(8);
    p.hp = 100;
    sys.step(0.016, p);
    expect(sys.getStepIndex()).toBe(9);

    // 10. ラップアップ（手動確定で完了）
    sys.step(0.016, p);
    expect(sys.isCompleted()).toBe(false);
    expect(sys.confirmCurrentStep(p)).toBe(true);
    expect(sys.isCompleted()).toBe(true);
    expect(sys.getCurrentStep()).toBeNull();
  });

  it('無効または空のチュートリアル設定では即完了扱いになる', () => {
    const { port } = createMockPort();
    const sys = new TutorialSystem({ enabled: false, startX: 0, startY: 0, steps: [] }, port);
    expect(sys.isEnabled()).toBe(false);
    expect(sys.isCompleted()).toBe(true);
    expect(sys.getActiveMarker()).toBeNull();
    const spy = vi.fn();
    expect(sys.confirmCurrentStep()).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it('実マップ(tutorial.json)で乗車しても通常車両ミッションが発生せず、ステップ5の黄色枠で降車するとステップ6へ進む', () => {
    const raw = fs.readFileSync(path.resolve(TUTORIAL_MAP_PATH), 'utf8');
    const project = JSON.parse(raw) as MapProject;
    const world = new WorldState(
      testMatchConfig({ mapId: 'tutorial', targetValue: 0, timeLimitSec: 0, maxWantedLevel: 0 }),
      { project },
    );
    const p = world.addPlayer('p1', 'Tester', false, 0);
    expect(world.tutorial?.isEnabled()).toBe(true);

    // ステップ 1 (移動: x=140) → 2 (ジャンプ: x=175 の段差を越えて x=188 へ)
    p.x = 140;
    p.y = 200;
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(1);

    // ステップ 2 ではその場でジャンプしただけでは進まず、段差の先 (x=188) に着いて初めて進む
    p.vz = 8;
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(1);
    p.x = 188;
    p.y = 200;
    p.z = 0;
    p.vz = 0;
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(2);

    // ステップ 3 (乗車): 車両へ乗車しても通常車両ミッションは生成されない
    const car = Array.from(world.vehicles.values())[0];
    expect(car).toBeDefined();
    p.x = car.x;
    p.y = car.y;
    world.vehiclePhysics.tryEnterNearestVehicle(p);
    expect(p.vehicleId).toBe(car.id);
    expect(world.vehicleMissions.getMission(p.id)).toBeNull();
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(3);

    // ステップ 4 (車で x=400 へ移動)
    car.x = 400;
    car.y = 200;
    p.x = 400;
    p.y = 200;
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(4);
    const marker5 = world.tutorial?.getActiveMarker();
    expect(marker5?.kind).toBe('sell');
    expect(marker5?.frame.x).toBe(564);

    // ステップ 5 (黄色枠 x=564 で車から降りる → 降りた車は消滅し、段差上の x=592 に新しい車がスポーン)
    car.x = 564;
    car.y = 200;
    p.x = 564;
    p.y = 200;
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(4);
    const firstCarId = car.id;
    world.vehiclePhysics.exitVehicle(p);
    expect(p.vehicleId).toBeNull();
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(5);
    expect(world.vehicles.has(firstCarId)).toBe(false);

    // ステップ 6: 車に乗らずに徒歩で x=646 より東へ進もうとしても blockEastOfX で押し戻される
    p.x = 660;
    p.y = 200;
    p.z = 0;
    world.applyInput(p.id, { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(0.016);
    expect(p.x).toBeLessThanOrEqual(646);
    expect(world.tutorial?.getStepIndex()).toBe(5);

    // ステップ 6: ガードレール先 (x=592) にスポーンした新しい車に乗り、x=639 で降りるとポイント獲得＋車消滅
    const spawnedCar = Array.from(world.vehicles.values()).find((v) => Math.hypot(v.x - 592, v.y - 200) < 5);
    expect(spawnedCar).toBeDefined();
    p.x = spawnedCar!.x;
    p.y = spawnedCar!.y;
    p.z = 0;
    world.vehiclePhysics.tryEnterNearestVehicle(p);
    expect(p.vehicleId).toBe(spawnedCar!.id);
    world.step(0.016);
    spawnedCar!.x = 639;
    spawnedCar!.y = 200;
    p.x = 639;
    p.y = 200;
    world.step(0.016);
    world.vehiclePhysics.exitVehicle(p);
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(6);
    expect(p.score).toBe(1000);
    expect(world.vehicles.has(spawnedCar!.id)).toBe(false);

    // ステップ 7 (武器取得) → ステップ 8 (敵撃破) で死亡した場合、1つ前のステップ7からリスタートする
    p.weapons.push({ id: 'smg', ammo: 60 });
    world.step(0.016);
    expect(world.tutorial?.getStepIndex()).toBe(7);
    world.step(0.016);
    expect(world.npcManager.pedestrians.length).toBeGreaterThan(0);

    // プレイヤー死亡 → リスポーンタイマー満了でステップ 7 へ復帰し、敵 NPC は除去され武器も素手へ戻る
    p.alive = false;
    p.hp = 0;
    p.respawnTimer = 0.01;
    world.step(0.02);
    expect(p.alive).toBe(true);
    expect(world.tutorial?.getStepIndex()).toBe(6);
    expect(world.npcManager.pedestrians).toHaveLength(0);
    expect(p.weapons.map((w) => w.id)).toEqual(['fist']);
  });

  it('tutorial.json は道路以外が閉じた立入禁止柵で囲まれ、3箇所の白いガードレールは地上から通れずジャンプ高度で通過できる', () => {
    const raw = fs.readFileSync(path.resolve(TUTORIAL_MAP_PATH), 'utf8');
    const project = JSON.parse(raw) as MapProject;
    expect(findOpenBarrierNodes(project.nodes, project.edges)).toHaveLength(0);
    expect(project.edges.filter((e) => e.kind === 'guardrail').length).toBeGreaterThanOrEqual(3);

    const world = new WorldState(
      testMatchConfig({ mapId: 'tutorial', targetValue: 0, timeLimitSec: 0, maxWantedLevel: 0 }),
      { project },
    );

    // 道路内は通行可、道路外の四方は立入禁止柵でブロック
    expect(world.isPointBlocked(100, 200, 0.5, 0)).toBe(false);
    expect(world.isPointBlocked(100, 180, 0.5, 0)).toBe(true);
    expect(world.isPointBlocked(100, 220, 0.5, 0)).toBe(true);
    expect(world.isPointBlocked(40, 200, 0.5, 0)).toBe(true);
    expect(world.isPointBlocked(930, 200, 0.5, 0)).toBe(true);

    // 全区間フラット (路面 z ≈ 0.05) で、3箇所のガードレール (x=175, 575, 650) は地上から通れずジャンプ高度で越えられる
    expect(world.getGroundElevationAt(140, 200)).toBeCloseTo(0.05, 1);
    expect(world.getGroundElevationAt(220, 200)).toBeCloseTo(0.05, 1);
    expect(world.getGroundElevationAt(600, 200)).toBeCloseTo(0.05, 1);
    expect(world.getGroundElevationAt(700, 200)).toBeCloseTo(0.05, 1);

    expect(world.isPointBlocked(175, 200, 0.5, 0)).toBe(true);
    expect(world.isPointBlocked(175, 200, 0.5, 1.2)).toBe(false);
    expect(world.isPointBlocked(575, 200, 1.0, 0)).toBe(true);
    expect(world.isPointBlocked(575, 200, 0.5, 1.2)).toBe(false);
    expect(world.isPointBlocked(650, 200, 1.0, 0)).toBe(true);
    expect(world.isPointBlocked(650, 200, 0.5, 1.2)).toBe(false);
  });

  it('矢印タンクの後退速度は前進と同一であり、敵NPCはガードレールをジャンプで飛び越えて追跡できる', () => {
    const raw = fs.readFileSync(path.resolve(TUTORIAL_MAP_PATH), 'utf8');
    const project = JSON.parse(raw) as MapProject;
    const world = new WorldState(
      testMatchConfig({ mapId: 'tutorial', targetValue: 0, timeLimitSec: 0, maxWantedLevel: 0 }),
      { project },
    );
    const p = world.addPlayer('p1', 'Tester', false, 0);
    p.x = 100;
    p.y = 200;
    p.angle = 0;

    // 矢印タンク: 前進と後退で速さが同じであること
    world.applyInput(p.id, {
      seq: 1,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE | InputAction.SPRINT,
    });
    world.step(1 / 60);
    const forwardSpeed = Math.hypot(p.vx, p.vy);

    world.applyInput(p.id, {
      seq: 2,
      moveX: 0,
      moveY: 1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE | InputAction.SPRINT,
    });
    world.step(1 / 60);
    const backwardSpeed = Math.hypot(p.vx, p.vy);
    expect(backwardSpeed).toBeCloseTo(forwardSpeed, 5);

    // ガードレール (x=650) の西側 (x=642) にいるプレイヤーを、東側 (x=654) の敵NPCがジャンプで飛び越えて追跡する
    p.x = 642;
    p.y = 200;
    world.applyInput(p.id, { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    const npc = world.npcManager.spawnPedestrian('hansya_member', 654, 200, undefined, 'fist');
    npc.state = 'retaliate';
    npc.targetId = p.id;

    let jumped = false;
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60);
      if (npc.vz > 0) jumped = true;
      if (npc.x < 648) break;
    }
    expect(jumped).toBe(true);
    expect(npc.x).toBeLessThan(648);
  });
});
