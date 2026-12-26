import { describe, expect, it } from 'vitest';
import { isPlayerBlownAirborne } from '../src/game-app/engine/audio/AudioEngine';
import { PLAYER_COLORS } from '../src/game-app/game/constants';
import { KillCause } from '../src/game-app/game/rules/KillMessageFormatter';
import type { WorldState } from '../src/game-app/game/WorldState';
import { decodeSnapshotPacket, encodeSnapshotPacket } from '../src/game-app/net/BinaryProtocol';
import {
  applyInterpolatedSnapshot,
  applyMatchEndPayload,
  applyWorldSyncPayload,
  buildHostSnapshotEntities,
  buildMatchEndPayload,
  buildWorldSyncPayload,
  getPlayerColorHex,
  SnapshotInterpolator,
} from '../src/game-app/net/PeerSync';
import { computeRadarIndicators } from '../src/game-app/ui/RadarIndicator';
import { stepUntilSeated } from './helpers/boarding';
import { createMinimalTestWorld } from './helpers/testMapProject';

describe('PeerSync (ホストスナップショット構築 & ゲスト補間)', () => {
  it('WorldState からプレイヤーと車両の SnapshotEntity 一覧を構築できる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Alice', false);
    world.spawnVehicle('compact', 60, 60, 0);
    const entities = buildHostSnapshotEntities(world);

    // プレイヤー1名 + スポーン済み車両
    expect(entities.some((e) => e.kind === 0)).toBe(true);
    expect(entities.some((e) => e.kind === 1)).toBe(true);
  });

  it('SnapshotInterpolator は2つのスナップショット間を線形補間・最短角補間する', () => {
    const interp = new SnapshotInterpolator(80); // 80ms 遅延

    interp.pushSnapshot(1000, [{ numericId: 1, kind: 0, x: 10, y: 20, z: 0, angle: 0.1, vx: 0, vy: 0, flags: 1 }]);
    interp.pushSnapshot(1100, [
      { numericId: 1, kind: 0, x: 20, y: 40, z: 2, angle: Math.PI * 2 - 0.1, vx: 0, vy: 0, flags: 1 },
    ]);

    // renderTime = 1130 - 80 = 1050 (ちょうど中間 alpha = 0.5)
    const result = interp.sample(1130);
    expect(result).toHaveLength(1);
    expect(result[0].x).toBeCloseTo(15, 2);
    expect(result[0].y).toBeCloseTo(30, 2);
    expect(result[0].z).toBeCloseTo(1, 2);
    // 0.1 と 2π-0.1 の最短角中間は 0 (または 2π) 付近
    const sinA = Math.sin(result[0].angle);
    expect(Math.abs(sinA)).toBeLessThan(0.01);
  });

  it('Bot を含むホスト・ゲスト構成でスナップショットが正しいゲストプレイヤーに適用される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    hostWorld.addPlayer('bot_1', 'Bot-1', true);
    hostWorld.addPlayer('bot_2', 'Bot-2', true);
    const hostGuest = hostWorld.addPlayer('guest_1', 'Guest-guest_1', false);

    // ゲスト側も同じプレイヤー順で初期化
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    for (const p of hostWorld.players.values()) {
      guestWorld.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
    }

    // ホスト側でゲストを移動・気絶させる
    hostGuest.x = 123.4;
    hostGuest.y = 56.7;
    hostGuest.angle = 1.25;
    hostGuest.stunTimer = 1.5;

    const entities = buildHostSnapshotEntities(hostWorld);
    applyInterpolatedSnapshot(guestWorld, entities);

    const syncedGuest = guestWorld.players.get('guest_1')!;
    expect(syncedGuest.x).toBeCloseTo(123.4, 1);
    expect(syncedGuest.y).toBeCloseTo(56.7, 1);
    expect(syncedGuest.angle).toBeCloseTo(1.25, 1);
    expect(syncedGuest.stunTimer).toBeGreaterThan(0);

    // 気絶解除も同期される
    hostGuest.stunTimer = 0;
    applyInterpolatedSnapshot(guestWorld, buildHostSnapshotEntities(hostWorld));
    expect(syncedGuest.stunTimer).toBe(0);
  });

  it('ホスト側で車両が削除・追加されても車両の位置と車種がズレずに同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });

    hostWorld.spawnVehicle('compact', 40, 40, 0);
    hostWorld.spawnVehicle('taxi', 60, 60, 0);
    guestWorld.spawnVehicle('compact', 40, 40, 0);
    guestWorld.spawnVehicle('taxi', 60, 60, 0);

    // ホスト側で最初の車両を削除し、新しい車両(sports)を動的スポーンする
    const firstVehId = Array.from(hostWorld.vehicles.keys())[0];
    hostWorld.vehicles.delete(firstVehId);
    const secondVeh = Array.from(hostWorld.vehicles.values())[0];
    secondVeh.x = 210.5;
    secondVeh.y = 88.2;

    const spawned = hostWorld.spawnVehicle('sports', 155.5, 99.5, 1.0, false);

    const entities = buildHostSnapshotEntities(hostWorld);
    applyInterpolatedSnapshot(guestWorld, entities);

    // 2番目の車両が1番目の枠にズレて上書きされていないこと
    const guestSecondVeh = guestWorld.vehicles.get(secondVeh.id)!;
    expect(guestSecondVeh.x).toBeCloseTo(210.5, 1);
    expect(guestSecondVeh.y).toBeCloseTo(88.2, 1);

    // 動的スポーンされた車両もゲスト側に生成・同期されていること
    const guestSpawned = guestWorld.vehicles.get(spawned.id);
    expect(guestSpawned).toBeDefined();
    expect(guestSpawned?.category).toBe('sports');
    expect(guestSpawned?.x).toBeCloseTo(155.5, 1);
    expect(guestSpawned?.y).toBeCloseTo(99.5, 1);
  });

  it('プレイヤー固有の colorIndex に基づいてランキング表示色が解決される', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Host', false, 0);
    world.addPlayer('guest_1', 'Guest', false, 4);

    expect(getPlayerColorHex(world, 'guest_1', 0)).toBe(PLAYER_COLORS[4]);
    expect(getPlayerColorHex(world, 'p1', 1)).toBe(PLAYER_COLORS[0]);
  });

  it('ホストの試合終了ペイロードをゲストへ適用すると勝者・スコア・終了状態が同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    hostWorld.addPlayer('guest_1', 'Guest', false, 1);

    hostWorld.rules.addActionPoints('guest_1', 12000);
    hostWorld.rules.forceFinish();

    const payload = buildMatchEndPayload(hostWorld);

    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    guestWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('guest_1', 'Guest', false, 1);

    applyMatchEndPayload(guestWorld, payload);

    expect(guestWorld.rules.isFinished()).toBe(true);
    expect(guestWorld.rules.getWinner()?.id).toBe('guest_1');
    expect(guestWorld.players.get('guest_1')?.score).toBe(12000);
  });

  it('8種類を超える全車種(taxi, tank, hansya_car 等)が正しく同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });

    const taxi = hostWorld.spawnVehicle('taxi', 40, 50, 0);
    const tank = hostWorld.spawnVehicle('tank', 60, 70, 0);
    const hansyaCar = hostWorld.spawnVehicle('hansya_car', 80, 90, 0);

    const entities = buildHostSnapshotEntities(hostWorld);
    applyInterpolatedSnapshot(guestWorld, entities);

    expect(guestWorld.vehicles.get(taxi.id)?.category).toBe('taxi');
    expect(guestWorld.vehicles.get(tank.id)?.category).toBe('tank');
    expect(guestWorld.vehicles.get(hansyaCar.id)?.category).toBe('hansya_car');
  });

  it('他プレイヤーが乗車中の車両に乗り込むと元のプレイヤーを降ろして乗車できる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    const car = world.spawnVehicle('taxi', 100, 100, 0);

    // p1 が先に乗車
    p1.x = 100;
    p1.y = 100;
    p1.vehicleId = car.id;
    car.driverId = p1.id;

    // p2 が近くで乗降アクション (ENTER_EXIT = 2) を実行
    p2.x = 101;
    p2.y = 100;
    world.applyInput('p2', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 1 << 1 });
    stepUntilSeated(world, p2, car);

    expect(p1.vehicleId).toBeNull();
    expect(car.driverId).toBe(p2.id);
  });

  it('複数プレイヤーが同じ colorIndex(0) を指定してもプレイヤー毎に重複しない色が割り当てられる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'Host', false, 0);
    const g1 = world.addPlayer('guest_1', 'Guest1', false, 0);
    const g2 = world.addPlayer('guest_2', 'Guest2', false, 0);
    const b1 = world.addPlayer('bot_1', 'Bot1', true, 0);

    const indices = [p1.colorIndex, g1.colorIndex, g2.colorIndex, b1.colorIndex];
    expect(new Set(indices).size).toBe(4);

    // レーダー矢印の色も全て異なり、p1自身の色とも重複しないこと
    const indicators = computeRadarIndicators(p1, Array.from(world.players.values()));
    const indicatorColors = indicators.map((i) => i.colorHex);
    expect(new Set(indicatorColors).size).toBe(3);
    expect(indicatorColors).not.toContain(PLAYER_COLORS[p1.colorIndex % PLAYER_COLORS.length]);
  });

  it('ホスト側で削除・AOI外になった車両がゲスト側の WorldState からも削除される（空スナップショット時は維持）', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('p1', 'Host', false, 0);
    hostWorld.spawnVehicle('taxi', 60, 60, 0);

    // 初期スナップショットで車両を同期
    applyInterpolatedSnapshot(guestWorld, buildHostSnapshotEntities(hostWorld));
    const targetVehId = Array.from(hostWorld.vehicles.keys())[0];
    expect(guestWorld.vehicles.has(targetVehId)).toBe(true);

    // 空のスナップショット（未受信等）では既存車両を誤削除しない
    applyInterpolatedSnapshot(guestWorld, []);
    expect(guestWorld.vehicles.has(targetVehId)).toBe(true);

    // ホスト側で車両を削除してスナップショットを再適用するとゲスト側からも削除される
    hostWorld.vehicles.delete(targetVehId);
    applyInterpolatedSnapshot(guestWorld, buildHostSnapshotEntities(hostWorld));
    expect(guestWorld.vehicles.has(targetVehId)).toBe(false);
  });

  it('ホスト側でゲストが武器ピックアップを取得・装備すると、ゲスト側の武器一覧・装備インデックス・ピックアップ状態が同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    const hostGuest = hostWorld.addPlayer('guest_1', 'Guest1', false, 1);
    guestWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('guest_1', 'Guest1', false, 1);

    // ホスト側で武器ピックアップ位置にゲストを移動してステップ実行し武器取得
    const weaponPk = {
      id: 'pk_sync_test',
      x: 80,
      y: 80,
      kind: 'weapon' as const,
      weaponId: 'smg' as const,
      respawnTimer: 0,
    };
    hostWorld.pickups.push(weaponPk);
    guestWorld.pickups.push({ ...weaponPk });
    hostGuest.x = weaponPk.x;
    hostGuest.y = weaponPk.y;
    hostWorld.step(1 / 60);

    expect(hostGuest.weapons.some((w) => w.id === weaponPk.weaponId)).toBe(true);
    expect(hostGuest.weapons[hostGuest.activeWeaponIndex].id).toBe(weaponPk.weaponId);
    expect(weaponPk.respawnTimer).toBeGreaterThan(0);

    // JSON 往復を模擬して同期ペイロードをゲストに適用
    const payload = JSON.parse(JSON.stringify(buildWorldSyncPayload(hostWorld)));
    applyWorldSyncPayload(guestWorld, payload);

    const syncedGuest = guestWorld.players.get('guest_1')!;
    expect(syncedGuest.weapons.some((w) => w.id === weaponPk.weaponId)).toBe(true);
    expect(syncedGuest.weapons[syncedGuest.activeWeaponIndex].id).toBe(weaponPk.weaponId);
    // fist の Infinity 弾薬も JSON 経由で破損せず維持されること
    const fistSlot = syncedGuest.weapons.find((w) => w.id === 'fist');
    expect(fistSlot?.ammo).toBe(Infinity);

    // ピックアップが取得済み状態としてゲスト側でも非表示(respawnTimer > 0)になること
    const guestPk = guestWorld.pickups.find((pk) => pk.id === weaponPk.id)!;
    expect(guestPk.respawnTimer).toBeGreaterThan(0);
  });

  it('高架の上の弾は、街の地面からの高さに直して送る', () => {
    const host = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const ground = host.getGroundElevationAt(100, 100);
    host.projectiles.push({
      id: 'prj_1',
      ownerId: 'p1',
      weaponId: 'rocket',
      x: 100,
      y: 100,
      z: 1,
      deckZ: ground + 20,
      vx: 1,
      vy: 0,
      ttl: 1,
      damage: 1,
      explosionRadius: 1,
    });
    expect(buildHostSnapshotEntities(host).find((e) => e.kind === 2)?.z).toBeCloseTo(21);
  });

  it('ホスト側の各種弾丸（銃弾・ロケット・火炎放射等）がスナップショット経由でゲスト側の world.projectiles に同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('p1', 'Host', false, 0);

    hostWorld.projectiles.push(
      {
        id: 'prj_1',
        ownerId: 'p1',
        weaponId: 'pistol',
        x: 120.5,
        y: 80.2,
        z: 0.9,
        vx: 40,
        vy: 0,
        ttl: 0.5,
        damage: 25,
        explosionRadius: 0,
      },
      {
        id: 'prj_2',
        ownerId: 'p1',
        weaponId: 'rocket',
        x: 135.0,
        y: 92.4,
        z: 1.0,
        vx: 0,
        vy: 28,
        ttl: 1.2,
        damage: 120,
        explosionRadius: 6,
      },
      {
        id: 'prj_3',
        ownerId: 'p1',
        weaponId: 'flamethrower',
        x: 112.0,
        y: 75.5,
        z: 0.9,
        vx: 15,
        vy: 15,
        ttl: 0.4,
        damage: 15,
        explosionRadius: 0,
      },
    );

    const entities = buildHostSnapshotEntities(hostWorld);
    const pkt = encodeSnapshotPacket(1, entities);
    const decoded = decodeSnapshotPacket(pkt);
    applyInterpolatedSnapshot(guestWorld, decoded.entities);

    expect(guestWorld.projectiles).toHaveLength(3);
    const pistolPrj = guestWorld.projectiles.find((p) => p.weaponId === 'pistol');
    const rocketPrj = guestWorld.projectiles.find((p) => p.weaponId === 'rocket');
    const flamePrj = guestWorld.projectiles.find((p) => p.weaponId === 'flamethrower');

    expect(pistolPrj).toBeDefined();
    expect(pistolPrj!.x).toBeCloseTo(120.5, 1);
    expect(pistolPrj!.y).toBeCloseTo(80.2, 1);
    expect(pistolPrj!.explosionRadius).toBe(0);

    expect(rocketPrj).toBeDefined();
    expect(rocketPrj!.x).toBeCloseTo(135.0, 1);
    expect(rocketPrj!.y).toBeCloseTo(92.4, 1);
    expect(rocketPrj!.explosionRadius).toBeGreaterThan(0);

    expect(flamePrj).toBeDefined();

    // ホスト側で弾が消滅したらゲスト側からも消えること
    hostWorld.projectiles.length = 0;
    const entitiesAfter = buildHostSnapshotEntities(hostWorld);
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(encodeSnapshotPacket(2, entitiesAfter)).entities);
    expect(guestWorld.projectiles).toHaveLength(0);
  });

  it('歩行者NPCの位置・役割・生死・削除がバイナリスナップショット経由でゲストへ同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('p1', 'Host', false, 0);

    const civ = hostWorld.npcManager.spawnPedestrian('civilian', 85.4, 92.6);
    civ.vx = 2.0;
    civ.vy = 0;
    hostWorld.npcManager.spawnPedestrian('cop', 104.2, 110.8, undefined, 'pistol');

    const pkt1 = encodeSnapshotPacket(1, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pkt1).entities);

    expect(guestWorld.npcManager.pedestrians).toHaveLength(2);
    const gCiv = guestWorld.npcManager.pedestrians.find((p) => p.role === 'civilian');
    const gCop = guestWorld.npcManager.pedestrians.find((p) => p.role === 'cop');
    expect(gCiv).toBeDefined();
    expect(gCiv!.x).toBeCloseTo(85.4, 1);
    expect(gCiv!.y).toBeCloseTo(92.6, 1);
    expect(gCiv!.vx).toBeCloseTo(2.0, 1);
    expect(gCop).toBeDefined();
    expect(gCop!.weaponId).toBe('pistol');

    // ホスト側で歩行者が削除されたらゲスト側からも削除される
    hostWorld.npcManager.pedestrians.length = 0;
    const pkt2 = encodeSnapshotPacket(2, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pkt2).entities);
    expect(guestWorld.npcManager.pedestrians).toHaveLength(0);
  });

  it('車両のクラクション状態 (honking) がバイナリスナップショット経由でゲストへ同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const hostVeh = hostWorld.spawnVehicle('taxi', 40, 40, 0);
    hostVeh.honking = true;

    const pkt1 = encodeSnapshotPacket(1, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pkt1).entities);

    const synced = Array.from(guestWorld.vehicles.values()).find((v) => v.numericId === hostVeh.numericId);
    expect(synced).toBeDefined();
    expect(synced!.honking).toBe(true);

    hostVeh.honking = false;
    const pkt2 = encodeSnapshotPacket(2, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pkt2).entities);
    expect(synced!.honking).toBe(false);
  });

  it('車両の乗車中（ヘッドライトの点灯に使う。visual_update_daytime_tokyo_spec §10.4）がフラグ 64 でゲストへ同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const hostVeh = hostWorld.spawnVehicle('taxi', 40, 40, 0);
    hostVeh.driverId = 'npc_x';
    const entities = buildHostSnapshotEntities(hostWorld);
    expect((entities.find((e) => e.numericId === hostVeh.numericId)?.flags ?? 0) & 64).toBe(64);
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(encodeSnapshotPacket(1, entities)).entities);
    const synced = Array.from(guestWorld.vehicles.values()).find((v) => v.numericId === hostVeh.numericId);
    expect(synced?.lightsOccupied).toBe(true);
    hostVeh.driverId = null;
    applyInterpolatedSnapshot(
      guestWorld,
      decodeSnapshotPacket(encodeSnapshotPacket(2, buildHostSnapshotEntities(hostWorld))).entities,
    );
    expect(synced?.lightsOccupied).toBe(false);
  });

  it('プレイヤーの死亡状態 (alive=false & respawnTimer>0)・気絶 (stunTimer)・死体 (playerCorpses) がゲストへ同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const pHost = hostWorld.addPlayer('p1', 'Host', false, 0);
    hostWorld.addPlayer('guest_1', 'Guest', false, 1);
    guestWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('guest_1', 'Guest', false, 1);
    pHost.invulnTimer = 0;

    // 1. 死亡時: バイナリスナップショット経由で alive=false かつ respawnTimer>0 が同期されること
    hostWorld.damagePlayer('p1', 200, null);
    expect(pHost.alive).toBe(false);
    expect(pHost.respawnTimer).toBeGreaterThan(0);

    const pktDead = encodeSnapshotPacket(1, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pktDead).entities);
    const syncedHost = guestWorld.players.get('p1')!;
    expect(syncedHost.alive).toBe(false);
    expect(syncedHost.respawnTimer).toBeGreaterThan(0);

    // 2. WorldSyncPayload 経由で死体 (playerCorpses) および stunTimer / respawnTimer が同期されること
    const pGuestHost = hostWorld.players.get('guest_1')!;
    pGuestHost.stunTimer = 2.0;
    const syncPayload = buildWorldSyncPayload(hostWorld);
    applyWorldSyncPayload(guestWorld, syncPayload);

    expect(guestWorld.players.get('guest_1')!.stunTimer).toBeGreaterThan(0);
    expect(guestWorld.playerCorpses.length).toBeGreaterThan(0);

    // 3. ホスト側で死体が消滅したらゲスト側からも消えること
    hostWorld.playerCorpses.length = 0;
    applyWorldSyncPayload(guestWorld, buildWorldSyncPayload(hostWorld));
    expect(guestWorld.playerCorpses).toHaveLength(0);
  });

  it('グレネード投擲の高度 (0.25m 精度)・isThrowable・爆破等VFXイベント・fireZones・hazards が同期される', async () => {
    const peerSync = await import('../src/game-app/net/PeerSync');
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });

    // 1. グレネード投擲 (z=1.25m) が 0.25m 精度・isThrowable=true でスナップショット同期される
    hostWorld.projectiles.push({
      id: 'prj_9',
      ownerId: 'p1',
      weaponId: 'grenade',
      x: 100,
      y: 120,
      z: 1.25,
      vx: 8,
      vy: 0,
      ttl: 1.8,
      damage: 120,
      explosionRadius: 11,
      isThrowable: true,
    });
    const pkt = encodeSnapshotPacket(1, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pkt).entities);
    expect(guestWorld.projectiles).toHaveLength(1);
    expect(guestWorld.projectiles[0].weaponId).toBe('grenade');
    expect(guestWorld.projectiles[0].z).toBeCloseTo(1.25, 2);
    expect(guestWorld.projectiles[0].isThrowable).toBe(true);

    // 2. 爆発・火炎瓶着弾・銃撃・出血・火花・放水等の VFX イベント同期
    hostWorld.recentExplosions.push({
      eventId: 1,
      x: 105,
      y: 120,
      z: 0,
      radius: 11,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: 'p1',
      detail: 'grenade',
    });
    hostWorld.recentMolotovImpacts.push({ x: 110, y: 125 });
    hostWorld.recentShots.push({ playerId: 'p1', weaponId: 'pistol', x: 95, y: 115 });
    hostWorld.recentBloodSparks.push({
      x: 106,
      y: 121,
      dirX: 1,
      dirY: 0,
      isFatal: true,
      isCharred: false,
    });
    hostWorld.recentSparks.push({ x: 107, y: 122, vx: 2, vy: 1 });
    hostWorld.recentMeleeHits.push({ attackerId: 'p1', x: 98, y: 118 });
    hostWorld.recentWaterJets.push({ x: 90, y: 110, angle: 0, rangeMeters: 12 });

    const vfxPayload = (
      peerSync as unknown as {
        buildVfxEventsPayload: (w: WorldState) => unknown;
      }
    ).buildVfxEventsPayload(hostWorld);
    expect(vfxPayload).not.toBeNull();
    (
      peerSync as unknown as {
        applyVfxEventsPayload: (w: WorldState, p: unknown) => void;
      }
    ).applyVfxEventsPayload(guestWorld, vfxPayload);

    expect(guestWorld.recentExplosions).toHaveLength(1);
    expect(guestWorld.recentExplosions[0].detail).toBe('grenade');
    expect(guestWorld.recentMolotovImpacts).toHaveLength(1);
    expect(guestWorld.recentShots).toHaveLength(1);
    expect(guestWorld.recentBloodSparks).toHaveLength(1);
    expect(guestWorld.recentSparks).toHaveLength(1);
    expect(guestWorld.recentMeleeHits).toHaveLength(1);
    expect(guestWorld.recentWaterJets).toHaveLength(1);

    // 3. fireZones と hazards が WorldSyncPayload で同期される
    hostWorld.fireZones.push({
      id: 'fz_1',
      x: 110,
      y: 125,
      z: 0,
      radius: 4.5,
      ttl: 4.2,
      maxTtl: 5.0,
      ownerId: 'p1',
      isWallFire: false,
      source: 'molotov',
    });
    hostWorld.hazards.push({ id: 'hz_1', kind: 'mine', x: 80, y: 90, ownerId: 'p1', armTimer: 0, ttl: 30 });
    applyWorldSyncPayload(guestWorld, buildWorldSyncPayload(hostWorld));
    expect(guestWorld.fireZones).toHaveLength(1);
    expect(guestWorld.fireZones[0].source).toBe('molotov');
    expect(guestWorld.hazards).toHaveLength(1);
    expect(guestWorld.hazards[0].kind).toBe('mine');
  });
  it('車両の損傷状態（耐久度・凹み・炎上・導火線）がゲストへ同期され、直った車両は無傷に戻る (§8.4)', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.vehicles.clear();
    guestWorld.vehicles.clear();
    hostWorld.spawnVehicle('taxi', 60, 60, 0);
    hostWorld.spawnVehicle('compact', 70, 60, 0);
    applyInterpolatedSnapshot(guestWorld, buildHostSnapshotEntities(hostWorld));
    const [hostCar, hostOther] = [...hostWorld.vehicles.values()];
    hostCar.hp = hostCar.maxHp * 0.2;
    hostCar.damageMask = 1 | 8;
    hostCar.onFire = true;
    hostCar.burnGraceTimer = 3.5;

    const payload = buildWorldSyncPayload(hostWorld);
    expect(payload.vehicleDamage?.map((d) => d.id)).toEqual([hostCar.id]);
    applyWorldSyncPayload(guestWorld, JSON.parse(JSON.stringify(payload)));
    const guestCar = guestWorld.vehicles.get(hostCar.id);
    const guestOther = guestWorld.vehicles.get(hostOther.id);
    expect(guestCar?.hp).toBeCloseTo(hostCar.hp);
    expect(guestCar?.damageMask).toBe(1 | 8);
    expect(guestCar?.onFire).toBe(true);
    expect(guestCar?.isBurning).toBe(true);
    expect(guestCar?.isSmoking).toBe(true);
    expect(guestCar?.burnGraceTimer).toBeCloseTo(3.5);
    expect(guestOther?.hp).toBe(guestOther?.maxHp);

    // 消火・修理されたらゲスト側も無傷に戻る
    hostCar.hp = hostCar.maxHp;
    hostCar.damageMask = 0;
    hostCar.onFire = false;
    hostCar.burnGraceTimer = 0;
    applyWorldSyncPayload(guestWorld, buildWorldSyncPayload(hostWorld));
    expect(guestCar?.hp).toBe(guestCar?.maxHp);
    expect(guestCar?.damageMask).toBe(0);
    expect(guestCar?.onFire).toBe(false);
    expect(guestCar?.isSmoking).toBe(false);
  });

  it('爆心吹き飛び状態（downed / pendingExplosionKill）がスナップショットでゲストへ同期され、悲鳴判定も成立する', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const hostP = hostWorld.addPlayer('p1', 'Host', false, 0);
    const guestP = guestWorld.addPlayer('p1', 'Host', false, 0);
    const groundZ = guestWorld.getGroundElevationAt(hostP.x, hostP.y);

    // 爆心ヒット直後（downed=true, 高度上昇中）
    hostP.downed = true;
    hostP.pendingExplosionKill = { attackerId: 'p2', cause: KillCause.WEAPON, detail: 'rocket' };
    hostP.z = groundZ + 3;
    const pktDowned = encodeSnapshotPacket(1, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pktDowned).entities);
    expect(guestP.downed).toBe(true);
    expect(isPlayerBlownAirborne(guestP, groundZ)).toBe(true);

    // downed のみ false でも pendingExplosionKill 中は吹き飛びフラグを立てる
    hostP.downed = false;
    const pktPending = encodeSnapshotPacket(2, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pktPending).entities);
    expect(guestP.downed).toBe(true);

    // 復帰・着地後は解除される
    hostP.downed = false;
    hostP.pendingExplosionKill = null;
    hostP.z = groundZ;
    const pktRecovered = encodeSnapshotPacket(3, buildHostSnapshotEntities(hostWorld));
    applyInterpolatedSnapshot(guestWorld, decodeSnapshotPacket(pktRecovered).entities);
    expect(guestP.downed).toBe(false);
    expect(isPlayerBlownAirborne(guestP, groundZ)).toBe(false);
  });

  it('目的地が確定した車両ミッションが world_sync でゲストへ同期され、終了時は消去される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const hostP = hostWorld.addPlayer('p1', 'Host', false, 0);
    const guestP = guestWorld.addPlayer('p1', 'Host', false, 0);
    hostP.vehicleId = 'veh_1';
    guestP.vehicleId = 'veh_1';

    // hasDestination=false は同期対象外
    hostWorld.vehicleMissions.activeMissions.set('veh_wait', {
      id: 'm_wait',
      mode: 'taxi',
      vehicleId: 'veh_wait',
      vehicleCategory: 'taxi',
      activePlayerId: 'p1',
      rewardPlayerId: 'p1',
      ownerId: 'p1',
      startX: 0,
      startY: 0,
      destX: 10,
      destY: 20,
      destZ: 0,
      destYaw: 0,
      destKind: 'sidewalk',
      distanceMeters: 10,
      npcId: null,
      phase: 'waiting_passenger',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: false,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    });
    // hasDestination=true は同期対象
    hostWorld.vehicleMissions.activeMissions.set('veh_1', {
      id: 'm_1',
      mode: 'delivery',
      vehicleId: 'veh_1',
      vehicleCategory: 'taxi',
      activePlayerId: 'p1',
      rewardPlayerId: 'p1',
      ownerId: 'p1',
      startX: 0,
      startY: 0,
      destX: 120,
      destY: 85,
      destZ: 1.5,
      destYaw: 0.75,
      destKind: 'parking',
      marker: { x: 121, y: 86, yaw: 0.75, size: 14 },
      distanceMeters: 100,
      npcId: null,
      phase: 'driving',
      onboardPassengerCount: 3,
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    });

    const payload = buildWorldSyncPayload(hostWorld);
    expect(payload.activeMissions).toHaveLength(1);
    expect(payload.activeMissions?.[0]).toMatchObject({ id: 'm_1', vehicleId: 'veh_1', destX: 120, destY: 85 });

    applyWorldSyncPayload(guestWorld, JSON.parse(JSON.stringify(payload)));
    const synced = guestWorld.vehicleMissions.getMission('p1');
    expect(synced).toMatchObject({
      id: 'm_1',
      mode: 'delivery',
      vehicleId: 'veh_1',
      destX: 120,
      destY: 85,
      destZ: 1.5,
      destYaw: 0.75,
      marker: { x: 121, y: 86, yaw: 0.75, size: 14 },
      onboardPassengerCount: 3,
      hasDestination: true,
    });

    // 降車地点の無いバスでも、乗車マーカーの停留所と定員を同期する
    const bus = hostWorld.vehicleMissions.activeMissions.get('veh_1');
    const pickupStop = { key: 's', x: 5, y: 6, z: 0, yaw: 0, marker: { x: 5, y: 7, yaw: 0, size: 13 } };
    Object.assign(bus ?? {}, { mode: 'bus', hasDestination: false, passengerCapacity: 12, pickupStop });
    applyWorldSyncPayload(guestWorld, JSON.parse(JSON.stringify(buildWorldSyncPayload(hostWorld))));
    expect(guestWorld.vehicleMissions.getMission('p1')).toMatchObject({
      hasDestination: false,
      passengerCapacity: 12,
      pickupStop,
    });

    // ホストでミッションが終了したらゲスト側からも消える
    hostWorld.vehicleMissions.activeMissions.clear();
    applyWorldSyncPayload(guestWorld, buildWorldSyncPayload(hostWorld));
    expect(guestWorld.vehicleMissions.getMission('p1')).toBeNull();
  });
});
