import { describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { WorldState } from '../../../../../src/game-app/game/WorldState';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapData';
import { stepUntil } from '../../../../helpers/game/boarding';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';
import { createWorldWithStepAndRamp, paveArea } from '../../../../helpers/map/v3Terrain';
import { botParts } from '../../../../helpers/game/botParts';
import { testMatchConfig } from '../../../../helpers/world/testMatchConfig';

/**
 * 目的スタックを使わない Frag 戦のテストワールドを作る。
 * 乗車中の体当たり・降車判断（game_rules_and_master_data §5.2 1.）を確かめるため。
 * スコア戦では正面の徒歩の相手に轢き殺し（§5.2 4.）が優先され、降車判断に入らない。
 * @returns テストワールド
 */
function makeFragWorld() {
  const world = createMinimalTestWorld();
  (world.rules.config as { mode: GameMode }).mode = 'frag';
  return world;
}

/**
 * 平坦テストアリーナ構築
 *
 * 他テストへ影響しないようマップ配列を複製し、指定領域を平坦な通行可能タイルで初期化する。
 * 建物や車両障害物の迂回テストで決定的な検証環境を用意するため。
 * @param world 対象ワールド
 * @param centerTx 中心タイルX
 * @param centerTy 中心タイルY
 * @param halfSpan 領域の半径（タイル数）
 * @param tileType 敷き詰めるタイル種別
 */
function prepareFlatTestArena(
  world: WorldState,
  centerTx: number,
  centerTy: number,
  halfSpan: number,
  tileType: TileType,
) {
  const map = world.map;
  map.tiles = map.tiles.slice();
  const baseElev = map.baseElevations ? map.baseElevations.slice() : null;
  const slopes = map.slopeTiles ? map.slopeTiles.slice() : null;
  const medians = map.medianTiles ? map.medianTiles.slice() : null;
  if (baseElev) map.baseElevations = baseElev;
  if (slopes) map.slopeTiles = slopes;
  if (medians) map.medianTiles = medians;

  for (let dy = -halfSpan; dy <= halfSpan; dy++) {
    for (let dx = -halfSpan; dx <= halfSpan; dx++) {
      const idx = (centerTy + dy) * map.width + (centerTx + dx);
      map.tiles[idx] = tileType;
      baseElev?.fill(0, idx, idx + 1);
      slopes?.fill(0, idx, idx + 1);
      medians?.fill(0, idx, idx + 1);
    }
  }
  if (map.buildingBoxes) {
    const xMin = (centerTx - halfSpan) * map.tileSize;
    const xMax = (centerTx + halfSpan + 1) * map.tileSize;
    const yMin = (centerTy - halfSpan) * map.tileSize;
    const yMax = (centerTy + halfSpan + 1) * map.tileSize;
    map.buildingBoxes = map.buildingBoxes.filter(
      (b) => b.maxX <= xMin || b.minX >= xMax || b.maxY <= yMin || b.minY >= yMax,
    );
  }
}

describe('BOT プレイヤー AI 行動仕様', () => {
  it('素手のBOTは他のプレイヤーに向かわず、最寄りの武器ピックアップを探す事を優先する', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const enemy = world.addPlayer('p1', 'Alice', false);
    // 敵を東側 (+X, 距離 22m) に配置（逃走閾値より外）
    enemy.x = bot.x + 22;
    enemy.y = bot.y;

    // ピックアップをクリアし、西側 (-X, 距離 10m) に武器を配置
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_test_1',
      x: bot.x - 10,
      y: bot.y,
      kind: 'weapon',
      weaponId: 'smg',
      respawnTimer: 0,
    });

    const startX = bot.x;
    for (let i = 0; i < 60; i++) world.step(1 / 60);

    // 東の敵ではなく、西 (-X) の武器ピックアップへ向かって移動していること
    expect(bot.x).toBeLessThan(startX - 1.0);
  });

  it('素手のBOTは近くにプレイヤーがいると逃げる行動をとる', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const threat = world.addPlayer('p1', 'Alice', false);
    // 脅威をすぐ東 (+X, 距離 5m) に配置
    threat.x = bot.x + 5;
    threat.y = bot.y;
    // 武器も東側（脅威のさらに先）にあっても、まず近い脅威から逃げること
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_test_east',
      x: bot.x + 18,
      y: bot.y,
      kind: 'weapon',
      weaponId: 'pistol',
      respawnTimer: 0,
    });

    const startDist = Math.hypot(threat.x - bot.x, threat.y - bot.y);
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    const endDist = Math.hypot(threat.x - bot.x, threat.y - bot.y);
    expect(endDist).toBeGreaterThan(startDist + 1.0);
  });

  it('素手のBOTは近くにプレイヤーがいて逃げられる車が近くにある場合、車で逃げる事ができる', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const threat = world.addPlayer('p1', 'Alice', false);
    threat.x = bot.x + 7;
    threat.y = bot.y;
    world.pickups.length = 0;

    // BOT のすぐ西側 (-X, 2m) に空き車両を配置（逃走方向）
    const car = world.spawnVehicle('sports', bot.x - 2.0, bot.y, Math.PI);
    car.isNpc = false;

    for (let i = 0; i < 150; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(bot.vehicleId).toBe(car.id);
    expect(Math.hypot(threat.x - bot.x, threat.y - bot.y)).toBeGreaterThan(10);
  });

  it('武器所有BOTは一番近いプレイヤー(BOT含む)2名からランダム選定して向かい、3番目以降の遠いプレイヤーは選ばない', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'smg', ammo: 50 });
    bot.activeWeaponIndex = 1;

    const near1 = world.addPlayer('p1', 'Near1', false);
    const near2 = world.addPlayer('bot2', 'NearBot2', true);
    const far3 = world.addPlayer('p3', 'Far3', false);

    near1.x = bot.x + 10;
    near1.y = bot.y;
    near2.x = bot.x;
    near2.y = bot.y + 14;
    far3.x = bot.x - 50;
    far3.y = bot.y;

    const pickedIds = new Set<string>();
    for (let trial = 0; trial < 20; trial++) {
      bot.botTargetId = null;
      bot.botTargetTimer = 0;
      world.step(1 / 60);
      if (bot.botTargetId) pickedIds.add(bot.botTargetId);
    }

    expect(pickedIds.has(far3.id)).toBe(false);
    expect(pickedIds.has(near1.id) || pickedIds.has(near2.id)).toBe(true);
  });

  it('武器所有BOTはターゲットまで距離があるときは一番近い車に乗車して車で向かう', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;

    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + 55;
    target.y = bot.y;

    // すぐ近くに空き車両を配置
    const car = world.spawnVehicle('compact', bot.x + 2.2, bot.y, 0);
    car.isNpc = false;
    const startX = bot.x;

    for (let i = 0; i < 150; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBe(car.id);
    expect(bot.x).toBeGreaterThan(startX + 4.0);
  });

  it('車両に乗っているBOTは武器の有無にかかわらず、まず他のプレイヤーを轢き殺そうと向かう', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + 12;
    target.y = bot.y;

    const car = world.spawnVehicle('compact', bot.x, bot.y, 0);
    car.isNpc = false;
    car.driverId = bot.id;
    bot.vehicleId = car.id;

    // 1秒間は降車せず、ターゲット方向(+X)へ車で突っ込んで轢き殺そうとすること
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBe(car.id);
    expect(car.vx).toBeGreaterThan(2.0);
  });

  it.each([
    { scenario: '16mで乱数が0.5未満なら降車', distance: 16, armed: true, roll: 0.49, ticks: 1, exits: true, timer: 0 },
    { scenario: '乱数が0.5なら体当たりを継続', distance: 16, armed: true, roll: 0.5, ticks: 1, exits: false, timer: 3 },
    {
      scenario: '16mより遠ければ判断を保留',
      distance: 17,
      armed: true,
      roll: 0.49,
      ticks: 1,
      exits: false,
      timer: 1 / 60,
    },
    { scenario: '素手なら体当たりを継続', distance: 16, armed: false, roll: 0.49, ticks: 1, exits: false, timer: 3 },
    {
      scenario: '判断まで時間があれば体当たりを継続',
      distance: 16,
      armed: true,
      roll: 0.49,
      ticks: 2,
      exits: false,
      timer: 1 / 60,
    },
  ])('車両の体当たり直後は $scenario', ({ distance, armed, roll, ticks, exits, timer }) => {
    const world = makeFragWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    if (armed) {
      bot.weapons.push({ id: 'smg', ammo: 50 });
      bot.activeWeaponIndex = 1;
    }

    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + distance;
    target.y = bot.y;

    const car = world.spawnVehicle('compact', bot.x, bot.y, 0);
    car.isNpc = false;
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10.0;
    bot.botVehiclePhase = 'ram';
    bot.botVehicleDecisionTimer = ticks / 60;
    vi.spyOn(world.random, 'next').mockReturnValue(roll);

    world.step(1 / 60);

    expect(bot.botVehiclePhase).toBe(exits ? 'exit_attack' : 'ram');
    expect(bot.boarding?.kind).toBe(exits ? 'exit' : undefined);
    expect(bot.botVehicleDecisionTimer).toBe(timer);
    if (exits) stepUntil(world, () => bot.vehicleId === null);
    else expect(bot.vehicleId).toBe(car.id);
  });

  it('武装した乗車中のBOTは生存中の対戦相手がいなくても自律走行（ローミング）を行う', () => {
    const world = createMinimalTestWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    const car = world.spawnVehicle('compact', bot.x, bot.y, bot.angle);
    car.driverId = bot.id;
    bot.vehicleId = car.id;

    const input = world.botAi.computeBotInput(bot);
    expect(input.moveY).toBeLessThan(0);
    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
  });

  it.each([
    { scenario: '16mで降車した直後は再乗車を待つ', distance: 16, exits: true },
    { scenario: '17mでは降車を見送り、待機時間も開始しない', distance: 17, exits: false },
  ])('$scenario', ({ distance, exits }) => {
    const world = makeFragWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + distance;
    target.y = bot.y;
    const car = world.spawnVehicle('compact', bot.x + 2, bot.y, 0);
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    bot.botVehiclePhase = 'exit_attack';
    bot.botVehicleDecisionTimer = 1;

    const vehicleInput = world.botAi.computeBotInput(bot);
    expect(Boolean(vehicleInput.actions & InputAction.ENTER_EXIT)).toBe(exits);

    // 降車後に敵が離れた状態で、徒歩中のBOTが再乗車入力を出すか確認する。
    bot.vehicleId = null;
    car.driverId = null;
    target.x = bot.x + 30;
    const footInput = world.botAi.computeBotInput(bot, 3);
    expect(Boolean(footInput.actions & InputAction.ENTER_EXIT)).toBe(!exits);
    expect(world.botAi.computeBotInput(bot, 1).actions & InputAction.ENTER_EXIT).toBe(InputAction.ENTER_EXIT);
  });

  it('車両探索は爆発済み・乗車中の車両と探索半径の境界を除き、最寄りの空車を返す', () => {
    const world = createMinimalTestWorld();
    const far = world.spawnVehicle('compact', 104, 100, 0);
    const exploded = world.spawnVehicle('compact', 100, 101, 0);
    exploded.exploded = true;
    const occupied = world.spawnVehicle('compact', 99, 100, 0);
    occupied.driverId = 'driver';
    const nearest = world.spawnVehicle('compact', 100, 102, 0);

    expect(botParts(world.botAi).findNearestAvailableVehicle(100, 100, 5)).toBe(nearest);
    expect(botParts(world.botAi).findNearestAvailableVehicle(100, 100, 2)).toBeNull();
    expect(botParts(world.botAi).findNearestAvailableVehicle(104, 100, 2)).toBe(far);
  });

  it('武器所有BOTは60m以内のターゲットとの間に建物壁があってもA*で迂回して到達できる', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 70;
    const baseTy = 70;
    prepareFlatTestArena(world, baseTx, baseTy, 6, TileType.SIDEWALK);

    // BOTとターゲットの間に横幅12m(3タイル)の建物壁を設置
    for (let dy = -1; dy <= 1; dy++) {
      map.tiles[(baseTy + dy) * map.width + baseTx] = TileType.BUILDING;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = (baseTx - 3 + 0.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = (baseTx + 3 + 0.5) * map.tileSize; // 距離 24m (<= 60m)
    target.y = (baseTy + 0.5) * map.tileSize;

    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;

    // 建物壁を迂回してターゲット近くまで移動できること
    for (let i = 0; i < 600; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    const finalDist = Math.hypot(target.x - bot.x, target.y - bot.y);
    expect(finalDist).toBeLessThan(18.0);
  });

  it('武器所有BOTはターゲットとの間に車両障害物が並んでいてもA*で迂回して到達できる', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 70;
    const baseTy = 70;
    prepareFlatTestArena(world, baseTx, baseTy, 6, TileType.ROAD);

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = (baseTx - 2.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = (baseTx + 2.5) * map.tileSize; // 距離 20m (<= 60m)
    target.y = (baseTy + 0.5) * map.tileSize;

    // 間に大型車両を壁状に配置（乗れないよう exploded にしておく）
    for (const offsetY of [-4.0, 0.0, 4.0]) {
      const blocker = world.spawnVehicle(
        'truck',
        baseTx * map.tileSize,
        (baseTy + 0.5) * map.tileSize + offsetY,
        Math.PI / 2,
      );
      blocker.isNpc = false;
      blocker.exploded = true;
    }

    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;

    for (let i = 0; i < 600; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    const finalDist = Math.hypot(target.x - bot.x, target.y - bot.y);
    expect(finalDist).toBeLessThan(18.0);
  });

  it('車両に乗っているBOTも60m以内のターゲットとの間に建物壁がある場合に迂回して接近できる', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 25;
    const baseTy = 25;
    prepareFlatTestArena(world, baseTx, baseTy, 8, TileType.ROAD);

    for (let dy = -1; dy <= 1; dy++) {
      map.tiles[(baseTy + dy) * map.width + baseTx] = TileType.BUILDING;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.x = (baseTx - 4 + 0.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = (baseTx + 4 + 0.5) * map.tileSize; // 距離 32m (<= 60m)
    target.y = (baseTy + 0.5) * map.tileSize;

    const car = world.spawnVehicle('compact', bot.x, bot.y, 0);
    car.isNpc = false;
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;
    bot.botVehiclePhase = 'ram';
    bot.botVehicleDecisionTimer = 30.0;

    for (let i = 0; i < 420; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // 建物壁の反対側 (baseTx * tileSize より東側) まで回り込めていること
    expect(bot.x).toBeGreaterThan((baseTx + 0.5) * map.tileSize);
  });

  it('車両に乗りに行く際も間に建物壁があればA*で迂回して搭乗できる', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 70;
    const baseTy = 70;
    prepareFlatTestArena(world, baseTx, baseTy, 6, TileType.SIDEWALK);

    // BOTと空き車両の間に建物壁(長さ12m)を設置
    for (let dy = -1; dy <= 1; dy++) {
      map.tiles[(baseTy + dy) * map.width + baseTx] = TileType.BUILDING;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = (baseTx - 2 + 0.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    // ターゲットは45m東（> 26m なので車に乗ろうとする）
    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = bot.x + 45;
    target.y = bot.y;

    const car = world.spawnVehicle('compact', (baseTx + 2 + 0.5) * map.tileSize, bot.y, 0);
    car.isNpc = false;

    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;

    let mounted = false;
    for (let i = 0; i < 420; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      if (bot.vehicleId === car.id) {
        mounted = true;
        break;
      }
    }

    expect(mounted).toBe(true);
  });

  it('両側を建物に囲まれた幅4mの1タイル道路でも乗車BOTがA*で通過してターゲットに到達できる', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 72;
    const baseTy = 72;
    prepareFlatTestArena(world, baseTx, baseTy, 8, TileType.BUILDING);

    // 幅1タイル(4m)のL字道路を切り開く
    for (let dx = -4; dx <= 0; dx++) {
      map.tiles[baseTy * map.width + (baseTx + dx)] = TileType.ROAD;
    }
    for (let dy = 0; dy <= 4; dy++) {
      map.tiles[(baseTy + dy) * map.width + baseTx] = TileType.ROAD;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.x = (baseTx - 4 + 0.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = (baseTx + 0.5) * map.tileSize;
    target.y = (baseTy + 4 + 0.5) * map.tileSize;

    const car = world.spawnVehicle('taxi', bot.x, bot.y, 0);
    car.isNpc = false;
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;
    bot.botVehiclePhase = 'ram';
    bot.botVehicleDecisionTimer = 30.0;

    for (let i = 0; i < 600; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(Math.hypot(target.x - bot.x, target.y - bot.y)).toBeLessThan(8.0);
  });

  it('武器所有BOTは段差壁(1.5m)を避けて迂回路またはスロープ経由でターゲットに到達できる', () => {
    // v3 の段差は 25m 地形セルで決まるため、低台と高台の間を 1.5m の崖とし、北側の帯だけスロープで繋ぐ
    const { world, layout } = createWorldWithStepAndRamp(createMinimalTestWorld().rules.config);
    {
      const { stepX, lowZ, highZ } = layout;
      const cliffY = (layout.cliffY0 + layout.cliffY1) / 2;
      paveArea(world, 0, layout.rampY0, stepX + 20, layout.cliffY1, TileType.SIDEWALK);
      // スロープ帯の南縁は低台セルとの継ぎ目で段差になるため建物で塞ぎ、スロープへは西側の低台からのみ入れるようにする
      paveArea(world, layout.rampStartX, layout.rampY1 - 1, stepX - 0.5, layout.rampY1 + 1, TileType.BUILDING);
      for (const z of world.map.mapZones) {
        z.car_density = 0;
        z.ped_density = 0;
      }
      world.vehicles.clear();
      world.npcManager.pedestrians.length = 0;

      const bot = world.addPlayer('bot1', 'Bot-1', true);
      bot.weapons.push({ id: 'pistol', ammo: 30 });
      bot.activeWeaponIndex = 1;
      bot.x = stepX - 12;
      bot.y = cliffY;
      bot.z = lowZ;

      // ターゲットは崖の上の高台に置き、崖を直登できない BOT はスロープ帯を経由する必要がある
      const target = world.addPlayer('p1', 'Target', false);
      target.invulnTimer = 999;
      target.x = stepX + 6;
      target.y = cliffY;
      target.z = highZ;

      bot.botTargetId = target.id;
      bot.botTargetTimer = 30.0;

      // 到達後は戦闘挙動で動き回るため、6m 以内へ到達した時点で判定する
      for (let i = 0; i < 1200 && Math.hypot(target.x - bot.x, target.y - bot.y) >= 6.0; i++) {
        world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
        world.step(1 / 60);
      }

      const finalDist = Math.hypot(target.x - bot.x, target.y - bot.y);
      expect(finalDist).toBeLessThan(18.0);
      expect(bot.z).toBeGreaterThanOrEqual(highZ - 0.1);
    }
  });

  it('到達不能なターゲットに対してもキャッシュのクールダウンにより毎フレームA*を再実行しない', () => {
    const world = createMinimalTestWorld();
    const map = world.map;
    const baseTx = 70;
    const baseTy = 70;
    prepareFlatTestArena(world, baseTx, baseTy, 6, TileType.SIDEWALK);

    // ターゲットの周囲を完全に建物で囲い到達不能にする
    const targetTx = baseTx + 3;
    const targetTy = baseTy;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        map.tiles[(targetTy + dy) * map.width + (targetTx + dx)] = TileType.BUILDING;
      }
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = (baseTx - 2 + 0.5) * map.tileSize;
    bot.y = (baseTy + 0.5) * map.tileSize;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = (targetTx + 0.5) * map.tileSize;
    target.y = (targetTy + 0.5) * map.tileSize;

    bot.botTargetId = target.id;
    bot.botTargetTimer = 30.0;

    const pathfinder = (botParts<{ pathfinder: { findPath: (...args: unknown[]) => unknown[] } }>(world.botAi))
      .pathfinder;
    const spy = vi.spyOn(pathfinder, 'findPath');

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // 1秒間 (60フレーム) でクールダウンが効き、再探索は3回以下に抑えられること
    expect(spy.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it('Type1 操作モード時は Bot が方向転換時に旋回を行ってから前進する', () => {
    const world = createMinimalTestWorld();
    world.vehicles.clear();
    world.map.buildingBoxes = [];
    prepareFlatTestArena(world, 75, 75, 10, TileType.SIDEWALK);
    world.controlPreset = 'type1';

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = 300;
    bot.y = 300;
    bot.z = world.getGroundElevationAt(bot.x, bot.y);
    bot.angle = 0;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 300;
    target.y = 340;
    target.z = world.getGroundElevationAt(target.x, target.y);
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;
    world.pickups.length = 0;

    // 数ステップ進めても即座に 90 度反転せず、徐々に旋回すること
    const angles: number[] = [];
    for (let i = 0; i < 30; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      angles.push(Math.abs(bot.angle));
    }
    expect(angles[0]).toBeLessThan(0.5);
    expect(angles[angles.length - 1]).toBeGreaterThan(angles[0] + 0.5);
  });

  it('正面に建物がある場合、Bot と NPC 歩行者は衝突前に左右へ方向転換してスタックしない', () => {
    const world = new WorldState(testMatchConfig());
    world.vehicles.clear();
    paveArea(world, 240, 240, 300, 300, TileType.SIDEWALK);
    world.controlPreset = 'casual';

    // x=268..276, y=256..264 に建物壁を配置
    const ts = world.map.tileSize;
    for (let ty = Math.floor(256 / ts); ty <= Math.floor(264 / ts); ty++) {
      for (let tx = Math.floor(268 / ts); tx <= Math.floor(276 / ts); tx++) {
        world.map.tiles[ty * world.map.width + tx] = TileType.BUILDING;
      }
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.x = 266.0;
    bot.y = 260.0;
    bot.angle = 0;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 290.0;
    target.y = 260.0;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    const ped = world.npcManager.spawnPedestrian('civilian', 266.0, 260.0);
    ped.state = 'flee';
    ped.timer = 10;
    ped.fleeOriginX = 250;
    ped.fleeOriginY = 260;

    for (let i = 0; i < 45; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // 正面の建物を避けて Y 方向に大きく迂回していること
    expect(Math.abs(bot.y - 260)).toBeGreaterThan(1.5);
    expect(Math.abs(ped.y - 260)).toBeGreaterThan(1.0);
  });

  it('ビルの間の袋小路で移動が停滞した場合、スタック検知して脱出方向へ移動する', () => {
    const world = new WorldState(testMatchConfig());
    world.vehicles.clear();
    paveArea(world, 240, 240, 310, 310, TileType.SIDEWALK);
    world.controlPreset = 'casual';

    // コの字型のビル壁を作り、東側が行き止まりになるようにする
    const ts = world.map.tileSize;
    for (let ty = Math.floor(252 / ts); ty <= Math.floor(268 / ts); ty++) {
      for (let tx = Math.floor(268 / ts); tx <= Math.floor(276 / ts); tx++) {
        if (ty === Math.floor(260 / ts) && tx < Math.floor(272 / ts)) continue;
        world.map.tiles[ty * world.map.width + tx] = TileType.BUILDING;
      }
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.x = 267.0;
    bot.y = 260.0;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 290.0;
    target.y = 260.0;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    for (let i = 0; i < 150; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // 同じ位置 (267, 260) 付近に張り付いたままにならず、移動距離が確保されていること
    expect(Math.hypot(bot.x - 267.0, bot.y - 260.0)).toBeGreaterThan(1.8);
  });

  it('ターゲットが車両に乗っている場合、近距離でも近くの車両に乗って追跡する', () => {
    const world = createMinimalTestWorld();
    world.vehicles.clear();
    paveArea(world, 220, 220, 320, 320, TileType.ROAD);
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = 260;
    bot.y = 260;

    const target = world.addPlayer('p1', 'Driver', false);
    target.invulnTimer = 999;
    target.x = 276; // 16m 先（従来なら徒歩追跡距離だが、相手が乗車中）
    target.y = 260;
    const targetCar = world.spawnVehicle('compact', target.x, target.y, 0);
    targetCar.isNpc = false;
    targetCar.driverId = target.id;
    target.vehicleId = targetCar.id;
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    const botCar = world.spawnVehicle('sports', 260, 263, 0);
    botCar.isNpc = false;

    for (let i = 0; i < 180; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBe(botCar.id);
  });

  it('斜め壁（45度境界）に沿って移動する際、Botが壁に引っかかってスタックしない', () => {
    const world = createMinimalTestWorld();
    world.vehicles.clear();
    prepareFlatTestArena(world, 67, 65, 12, TileType.SIDEWALK);
    world.controlPreset = 'casual';

    // 階段状（45度斜め）の建物壁を配置（bot の進行方向を斜めに遮る）
    const ts = world.map.tileSize;
    for (let k = 0; k < 6; k++) {
      const tx = Math.floor((268 + k * 4) / ts);
      const ty = Math.floor((252 + k * 4) / ts);
      world.map.tiles[ty * world.map.width + tx] = TileType.BUILDING;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = 266.0;
    bot.y = 256.0;
    bot.z = world.getGroundElevationAt(bot.x, bot.y);

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 290.0;
    target.y = 276.0;
    target.z = world.getGroundElevationAt(target.x, target.y);
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    for (let i = 0; i < 120; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(Math.hypot(bot.x - 266.0, bot.y - 256.0)).toBeGreaterThan(5.0);
  });

  it('車両乗車中のBotは、狭い道で車両通過が困難な場合に降車して徒歩でターゲットへ向かう', () => {
    const world = createMinimalTestWorld();
    world.vehicles.clear();
    paveArea(world, 220, 220, 330, 330, TileType.ROAD);
    world.controlPreset = 'casual';

    // y=260 の狭い通路（幅約 2.2m）を残し、南北に長いビル壁を配置して迂回もできないようにする
    paveArea(world, 270, 180, 276, 258, TileType.BUILDING);
    paveArea(world, 270, 262, 276, 340, TileType.BUILDING);
    world.map.buildingBoxes = [
      { minX: 270, maxX: 276, minY: 180, maxY: 258.9 },
      { minX: 270, maxX: 276, minY: 261.1, maxY: 340 },
    ];

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = 267;
    bot.y = 260;
    bot.z = world.getGroundElevationAt(bot.x, bot.y);
    const car = world.spawnVehicle('compact', bot.x, bot.y, 0);
    car.driverId = bot.id;
    bot.vehicleId = car.id;

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 284;
    target.y = 260;
    target.z = world.getGroundElevationAt(target.x, target.y);
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    for (let i = 0; i < 180; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBeNull();
  });

  it('歩行中のBotは進行方向に車両があって進めない場合、ジャンプして乗り越えるかその車両に乗る', () => {
    const world = createMinimalTestWorld();
    world.vehicles.clear();
    prepareFlatTestArena(world, 67, 65, 12, TileType.ROAD);
    world.controlPreset = 'casual';

    // 左右を建物タイルで挟んだ通路に横向き車両を置いて道を塞ぐ（A*探索範囲外まで延長）
    const ts = world.map.tileSize;
    for (let tx = Math.floor(216 / ts); tx <= Math.floor(316 / ts); tx++) {
      world.map.tiles[Math.floor(256 / ts) * world.map.width + tx] = TileType.BUILDING;
      world.map.tiles[Math.floor(264 / ts) * world.map.width + tx] = TileType.BUILDING;
    }

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;
    bot.x = 260;
    bot.y = 262;
    bot.z = world.getGroundElevationAt(bot.x, bot.y);

    // すぐ東（1.8m 先、通路 y=260..264 の中央）に運転手付きの車両を配置して進路を完全に塞ぐ
    const blocker = world.spawnVehicle('compact', 261.8, 262.0, Math.PI / 2);
    blocker.driverId = 'npc_dummy';

    const target = world.addPlayer('p1', 'Target', false);
    target.invulnTimer = 999;
    target.x = 290;
    target.y = 262;
    target.z = world.getGroundElevationAt(target.x, target.y);
    bot.botTargetId = target.id;
    bot.botTargetTimer = 10;

    let jumped = false;
    for (let i = 0; i < 150; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      if (bot.vz > 0.5 || bot.vehicleId !== null) jumped = true;
    }
    expect(jumped).toBe(true);
  });
});
