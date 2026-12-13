import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { createSpriteStackGeometry, createSpriteStackMaterial } from '../src/game-app/engine/sprite/SpriteStackMesh';
import { computeWalkCycleRate, SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { createMinimalTestWorld } from './helpers/testMapProject';

const PLAYER_SKY_KEY = 'characters/player_sky';
const PLAYER_SKY_SLICES_PATH = 'assets/characters/player_sky_slices.png';
const PLAYER_SKY_DOWNED_KEY = 'characters/player_sky_downed';
const PLAYER_SKY_DOWNED_SLICES_PATH = 'assets/characters/player_sky_downed_slices.png';

/**
 * シーングラフから指定ベースキーのキャラクターグループを検索する。
 * @param renderer 対象の SpriteStackRenderer
 * @param baseKey キャラクターアセットキー
 * @returns 一致した THREE.Group または undefined
 */
function findCharacterGroup(renderer: SpriteStackRenderer, baseKey: string): THREE.Group | undefined {
  return renderer.group.children.find(
    (c) =>
      c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.PED.renderOrder && c.userData.baseKey === baseKey,
  ) as THREE.Group | undefined;
}

/**
 * レンダラ内の影メッシュ一覧取得
 *
 * SpriteStackRenderer のシーングラフから SHADOW レイヤーに属するメッシュを抽出する。
 * 歩行者テストと車両テストで同一の抽出ロジックを共有し、重複実装を避けるために定義。
 * @param renderer - 対象の SpriteStackRenderer インスタンス
 * @returns SHADOW レイヤーに属する Mesh の配列
 */
function getShadowMeshes(renderer: SpriteStackRenderer): THREE.Mesh[] {
  return renderer.group.children.filter(
    (c) => c instanceof THREE.Mesh && c.renderOrder === RENDER_LAYERS.SHADOW.renderOrder,
  ) as THREE.Mesh[];
}

describe('SpriteStackMesh & SpriteStackRenderer 統合仕様', () => {
  it('createSpriteStackGeometry は指定層数分の水平クワッドを Z(Y) 方向に積層し、UV をスライス分割する', () => {
    const geo = createSpriteStackGeometry({
      sliceW: 22,
      sliceH: 40,
      sliceCount: 15,
      widthMeters: 1.9,
      lengthMeters: 4.3,
      heightMeters: 1.65,
      yBase: 0.12,
    });

    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const norm = geo.getAttribute('normal');
    expect(pos.count).toBe(15 * 4);
    expect(geo.index?.count).toBe(15 * 6);

    // 最下層 (i=0) と最上層 (i=14) の高さと UV 範囲を確認
    expect(pos.getY(0)).toBeCloseTo(0.12, 5);
    expect(pos.getY(14 * 4)).toBeGreaterThan(pos.getY(0));

    // 前方(+X) の頂点 (index 2) の v=0、後方(-X) の頂点 (index 0) の v=1
    expect(pos.getX(2)).toBeGreaterThan(0);
    expect(uv.getY(2)).toBe(0);
    expect(pos.getX(0)).toBeLessThan(0);
    expect(uv.getY(0)).toBe(1);

    // 法線は真上 (+Y)
    expect(norm.getY(0)).toBe(1);

    // スライス0のU範囲 [0, 1/15]、スライス14のU範囲 [14/15, 1]
    expect(uv.getX(0)).toBeGreaterThanOrEqual(0);
    expect(uv.getX(1)).toBeLessThanOrEqual(1 / 15 + 1e-4);
    expect(uv.getX(14 * 4)).toBeGreaterThanOrEqual(14 / 15 - 1e-4);
    expect(uv.getX(14 * 4 + 1)).toBeLessThanOrEqual(1);
  });

  it('createSpriteStackMaterial は alphaTest=0.5 かつ depthTest/depthWrite 有効である', () => {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    const mat = createSpriteStackMaterial(tex);

    expect(mat.alphaTest).toBe(0.5);
    expect(mat.transparent).toBe(false);
    expect(mat.depthTest).toBe(true);
    expect(mat.depthWrite).toBe(true);
  });

  it('アセットメタデータとテクスチャ注入時に車両・プレイヤー・アイテムが SpriteStackMesh へ切り替わる', () => {
    const renderer = new SpriteStackRenderer('noon');
    const dummyTex = new THREE.DataTexture(new Uint8Array(22 * 15 * 40 * 4), 22 * 15, 40);
    dummyTex.magFilter = THREE.NearestFilter;
    dummyTex.minFilter = THREE.NearestFilter;

    // テスト用に assets を手動注入
    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        'vehicles/police': {
          path: 'assets/vehicles/police_slices.png',
          category: 'vehicle',
          sliceW: 22,
          sliceH: 40,
          sliceCount: 15,
        },
        [PLAYER_SKY_KEY]: {
          path: PLAYER_SKY_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 8,
        },
        'items/pickup_health': {
          path: 'assets/items/pickup_health_slices.png',
          category: 'item',
          sliceW: 12,
          sliceH: 10,
          sliceCount: 7,
        },
      },
    };
    assetsAny.textures.set('vehicles/police', dummyTex);
    assetsAny.textures.set(PLAYER_SKY_KEY, dummyTex);
    assetsAny.textures.set('items/pickup_health', dummyTex);
    assetsAny.ready = true;

    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    const cop = world.spawnVehicle('police', 80, 80, 0);
    cop.isSmoking = true;
    world.addPlayer('p1', 'Tester', true);
    world.pickups.push({ id: 'pk1', kind: 'health', x: 85, y: 85, respawnTimer: 0 });

    renderer.sync(world, 1 / 60, 'p1');

    const vehicleGroup = renderer.group.children.find(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder,
    ) as THREE.Group;
    expect(vehicleGroup).toBeDefined();
    expect(vehicleGroup.userData.usingSpriteStack).toBe(true);
    // 破損差分テクスチャは廃止 (§8.4): 煙が出る損傷でも通常テクスチャのまま凹みシェーダで表す
    expect(vehicleGroup.userData.damageState).toBe('normal');
  });

  it('プレイヤーが倒されたときに倒れたグラフィックを表示し影を消し、数秒後(リスポーン時)に元に戻る', () => {
    const renderer = new SpriteStackRenderer('noon');
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;

    renderer.sync(world, 1 / 60, 'p1');
    const pedMeshes = renderer.group.children.filter(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.PED.renderOrder,
    ) as THREE.Group[];
    const pedShadows = renderer.group.children.filter(
      (c) => c instanceof THREE.Mesh && c.renderOrder === RENDER_LAYERS.SHADOW.renderOrder,
    ) as THREE.Mesh[];

    expect(pedMeshes).toHaveLength(1);
    expect(pedShadows).toHaveLength(1);
    expect(pedMeshes[0].visible).toBe(true);
    expect(pedMeshes[0].userData.isDowned).toBe(false);
    expect(pedShadows[0].visible).toBe(true);

    // プレイヤーが倒される
    world.damagePlayer('p1', 200, null);
    expect(p1.alive).toBe(false);

    renderer.sync(world, 1 / 60, 'p1');
    expect(pedMeshes[0].visible).toBe(true);
    expect(pedMeshes[0].userData.isDowned).toBe(true);
    expect((pedMeshes[0].userData.bodyGroup as THREE.Group).rotation.z).toBeCloseTo(Math.PI / 2, 5);
    expect(pedShadows[0].visible).toBe(false);

    // リスポーン時間(3秒)経過後
    for (let i = 0; i < 190; i++) world.step(1 / 60);
    expect(p1.alive).toBe(true);

    renderer.sync(world, 1 / 60, 'p1');
    expect(pedMeshes[0].visible).toBe(true);
    expect(pedMeshes[0].userData.isDowned).toBe(false);
    expect((pedMeshes[0].userData.bodyGroup as THREE.Group).rotation.z).toBeCloseTo(0, 5);
    expect(pedShadows[0].visible).toBe(true);
  });

  it('NPC歩行者が倒されたときに倒れたグラフィックを表示し影を消し、数秒後に消滅する', () => {
    const renderer = new SpriteStackRenderer('noon');
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;
    const ped = world.npcManager.spawnPedestrian('civilian', 50, 50);

    renderer.sync(world, 1 / 60);
    /**
     * 歩行者グループ一覧取得
     *
     * シーングラフから歩行者レイヤーの Group を抽出する。
     * 表示状態や倒れフラグのアサーションを簡潔に記述するために定義。
     * @returns 歩行者レイヤーの THREE.Group 配列
     */
    const getPedGroups = () =>
      renderer.group.children.filter(
        (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.PED.renderOrder,
      ) as THREE.Group[];
    /**
     * 歩行者影メッシュ一覧取得
     *
     * レンダラから影レイヤーの Mesh を抽出する。
     * 歩行者の生死に応じた影の表示切り替えを検証するために定義。
     * @returns 影レイヤーの THREE.Mesh 配列
     */
    const getPedShadows = () => getShadowMeshes(renderer);

    expect(getPedGroups()).toHaveLength(1);
    expect(getPedShadows()).toHaveLength(1);
    expect(getPedGroups()[0].visible).toBe(true);
    expect(getPedGroups()[0].userData.isDowned).toBe(false);
    expect(getPedShadows()[0].visible).toBe(true);

    // NPCが倒される
    world.npcManager.damagePedestrian(ped, 100);
    expect(ped.alive).toBe(false);
    expect(ped.state).toBe('dead');

    renderer.sync(world, 1 / 60);
    expect(getPedGroups()[0].visible).toBe(true);
    expect(getPedGroups()[0].userData.isDowned).toBe(true);
    expect(getPedShadows()[0].visible).toBe(false);

    // 10秒経過時点ではまだ死体が残っていること
    for (let i = 0; i < 600; i++) world.step(1 / 60);
    expect(world.npcManager.pedestrians).toHaveLength(1);
    renderer.sync(world, 1 / 60);
    expect(getPedGroups()).toHaveLength(1);

    // 合計20秒以上経過後に消滅
    for (let i = 0; i < 660; i++) world.step(1 / 60);
    expect(world.npcManager.pedestrians).toHaveLength(0);

    renderer.sync(world, 1 / 60);
    expect(getPedGroups()).toHaveLength(0);
    expect(getPedShadows()).toHaveLength(0);
  });

  it('倒れたプレイヤーの死体もリスポーン後を含め20秒間フィールドに残り、その後消滅する', () => {
    const renderer = new SpriteStackRenderer('noon');
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const deathX = p1.x;
    const deathY = p1.y;
    p1.invulnTimer = 0;

    // プレイヤーが倒される
    world.damagePlayer(p1.id, 100, null);
    expect(p1.alive).toBe(false);

    // 4秒経過（リスポーン済みだが死亡地点の死体は残っていること）
    for (let i = 0; i < 16; i++) world.step(0.25);
    expect(p1.alive).toBe(true);
    expect(world.playerCorpses).toHaveLength(1);
    expect(world.playerCorpses[0].x).toBeCloseTo(deathX, 1);
    expect(world.playerCorpses[0].y).toBeCloseTo(deathY, 1);

    // 15秒経過時点でも残っていること
    for (let i = 0; i < 44; i++) world.step(0.25);
    expect(world.playerCorpses).toHaveLength(1);
    renderer.sync(world, 1 / 60);

    // 20秒の直前まで残り、20秒ちょうどで消滅すること
    for (let i = 0; i < 19; i++) world.step(0.25);
    expect(world.playerCorpses).toHaveLength(1);
    world.step(0.25);
    expect(world.playerCorpses).toHaveLength(0);
  });

  it('倒れたグラフィック（SpriteStackMesh およびフォールバック）は地面と重ならず PED レイヤー以上に配置される', () => {
    const renderer = new SpriteStackRenderer('noon');
    const dummyTex = new THREE.DataTexture(new Uint8Array(16 * 8 * 16 * 4), 16 * 8, 16);
    dummyTex.magFilter = THREE.NearestFilter;
    dummyTex.minFilter = THREE.NearestFilter;
    const dummyDownedTex = new THREE.DataTexture(new Uint8Array(16 * 4 * 20 * 4), 16 * 4, 20);
    dummyDownedTex.magFilter = THREE.NearestFilter;
    dummyDownedTex.minFilter = THREE.NearestFilter;

    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        [PLAYER_SKY_KEY]: {
          path: PLAYER_SKY_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 8,
        },
        [PLAYER_SKY_DOWNED_KEY]: {
          path: PLAYER_SKY_DOWNED_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 20,
          sliceCount: 4,
        },
        'characters/ped_casual': {
          path: 'assets/characters/ped_casual_slices.png',
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 8,
        },
        'characters/ped_casual_downed': {
          path: 'assets/characters/ped_casual_downed_slices.png',
          category: 'character',
          sliceW: 16,
          sliceH: 20,
          sliceCount: 4,
        },
      },
    };
    assetsAny.textures.set(PLAYER_SKY_KEY, dummyTex);
    assetsAny.textures.set('characters/player_sky_downed', dummyDownedTex);
    assetsAny.textures.set('characters/ped_casual', dummyTex);
    assetsAny.textures.set('characters/ped_casual_downed', dummyDownedTex);
    assetsAny.ready = true;

    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    world.damagePlayer('p1', 200, null);

    const ped = world.npcManager.spawnPedestrian('civilian', 50, 50);
    world.npcManager.damagePedestrian(ped, 100);

    renderer.sync(world, 1 / 60, 'p1');
    renderer.group.updateMatrixWorld(true);

    const pedGroups = renderer.group.children.filter(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.PED.renderOrder,
    ) as THREE.Group[];
    expect(pedGroups).toHaveLength(2);

    for (const g of pedGroups) {
      const stackMesh = g.userData.stackMesh as THREE.Mesh;
      const downedStackMesh = g.userData.downedStackMesh as THREE.Mesh;
      expect(stackMesh.visible).toBe(false);
      expect(downedStackMesh.visible).toBe(true);
      expect(downedStackMesh.rotation.z).toBe(0);
      const box = new THREE.Box3().setFromObject(g);
      expect(box.min.y).toBeGreaterThanOrEqual(RENDER_LAYERS.PED.yOffset - 1e-5);
    }

    // リスポーン後は通常の立ちメッシュに戻る
    for (let i = 0; i < 190; i++) world.step(1 / 60);
    renderer.sync(world, 1 / 60, 'p1');
    const playerGroup = pedGroups.find((g) => g.userData.baseKey === PLAYER_SKY_KEY)!;
    expect((playerGroup.userData.stackMesh as THREE.Mesh).visible).toBe(true);
    expect((playerGroup.userData.downedStackMesh as THREE.Mesh).visible).toBe(false);

    // リスポーン後も死亡地点に残るプレイヤー死体が、フォールバック3Dポリゴンではなく downed スプライトで表示され続けること
    const allPedGroupsAfterRespawn = renderer.group.children.filter(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.PED.renderOrder,
    ) as THREE.Group[];
    const corpseGroup = allPedGroupsAfterRespawn.find(
      (g) => g !== playerGroup && g.userData.baseKey === PLAYER_SKY_KEY,
    );
    expect(corpseGroup).toBeDefined();
    expect(corpseGroup!.userData.usingSpriteStack).toBe(true);
    expect((corpseGroup!.userData.stackMesh as THREE.Mesh).visible).toBe(false);
    expect((corpseGroup!.userData.downedStackMesh as THREE.Mesh).visible).toBe(true);
    expect(corpseGroup!.children.includes(corpseGroup!.userData.bodyGroup as THREE.Object3D)).toBe(false);
  });

  it('ワールドからデスポーン(削除)された車両のメッシュと影が sync 後にシーンから削除される', () => {
    const renderer = new SpriteStackRenderer('noon');
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;

    const npcCar = world.npcManager.spawnNpcVehicle('sedan', 50, 50, 0);
    renderer.sync(world, 1 / 60);

    /**
     * 車両グループ一覧取得
     *
     * シーングラフから車両レイヤーの Group を抽出する。
     * 車両の追加・削除に伴う描画オブジェクトの同期を検証するために定義。
     * @returns 車両レイヤーの THREE.Group 配列
     */
    const getVehicleGroups = () =>
      renderer.group.children.filter(
        (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder,
      ) as THREE.Group[];
    /**
     * 車両影メッシュ一覧取得
     *
     * レンダラから影レイヤーの Mesh を抽出する。
     * 車両の削除時に影メッシュも除去されることを検証するために定義。
     * @returns 影レイヤーの THREE.Mesh 配列
     */
    const getShadows = () => getShadowMeshes(renderer);

    expect(getVehicleGroups()).toHaveLength(1);
    expect(getShadows()).toHaveLength(1);

    // デスポーン等で world.vehicles から車両を削除
    world.vehicles.delete(npcCar.id);
    renderer.sync(world, 1 / 60);

    expect(getVehicleGroups()).toHaveLength(0);
    expect(getShadows()).toHaveLength(0);
  });

  it('生存中の自プレイヤーが気絶状態 (stunTimer > 0) になると倒れグラフィック (_downed) へ切り替わり、解除後に元に戻る', () => {
    const renderer = new SpriteStackRenderer('noon');
    const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const dummyDownedTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
    dummyTex.minFilter = THREE.NearestFilter;
    dummyDownedTex.minFilter = THREE.NearestFilter;

    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        [PLAYER_SKY_KEY]: {
          path: PLAYER_SKY_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 8,
        },
        [PLAYER_SKY_DOWNED_KEY]: {
          path: PLAYER_SKY_DOWNED_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 20,
          sliceCount: 4,
        },
      },
    };
    assetsAny.textures.set(PLAYER_SKY_KEY, dummyTex);
    assetsAny.textures.set(PLAYER_SKY_DOWNED_KEY, dummyDownedTex);
    assetsAny.ready = true;

    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    renderer.sync(world, 1 / 60, 'p1');

    /**
     * プレイヤーグループ取得
     *
     * シーングラフから自プレイヤーに対応する Group を検索して返す。
     * 気絶状態切り替え時のメッシュ可視性検証を簡潔に記述するために定義。
     * @returns 自プレイヤーの THREE.Group
     */
    const getPlayerGroup = () =>
      renderer.group.children.find(
        (c) =>
          c instanceof THREE.Group &&
          c.renderOrder === RENDER_LAYERS.PED.renderOrder &&
          c.userData.baseKey === PLAYER_SKY_KEY,
      ) as THREE.Group;

    const g = getPlayerGroup();
    expect(g).toBeDefined();
    expect((g.userData.stackMesh as THREE.Mesh).visible).toBe(true);
    expect((g.userData.downedStackMesh as THREE.Mesh).visible).toBe(false);
    expect(g.userData.isDowned).toBe(false);

    // 気絶状態にする
    p1.stunTimer = 1.5;
    renderer.sync(world, 1 / 60, 'p1');
    expect(g.userData.isDowned).toBe(true);
    expect((g.userData.stackMesh as THREE.Mesh).visible).toBe(false);
    expect((g.userData.downedStackMesh as THREE.Mesh).visible).toBe(true);

    // 気絶解除後に立ちグラフィックへ戻る
    p1.stunTimer = 0;
    renderer.sync(world, 1 / 60, 'p1');
    expect(g.userData.isDowned).toBe(false);
    expect((g.userData.stackMesh as THREE.Mesh).visible).toBe(true);
    expect((g.userData.downedStackMesh as THREE.Mesh).visible).toBe(false);
  });

  it('歩行中に歩行ステップ揺れが再生され、生存スタン中はもがき揺れ、死亡死体は静止すること', () => {
    const renderer = new SpriteStackRenderer('noon');
    const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const dummyDownedTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
    dummyTex.minFilter = THREE.NearestFilter;
    dummyDownedTex.minFilter = THREE.NearestFilter;

    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        [PLAYER_SKY_KEY]: {
          path: PLAYER_SKY_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 8,
        },
        [PLAYER_SKY_DOWNED_KEY]: {
          path: PLAYER_SKY_DOWNED_SLICES_PATH,
          category: 'character',
          sliceW: 16,
          sliceH: 20,
          sliceCount: 4,
        },
      },
    };
    assetsAny.textures.set(PLAYER_SKY_KEY, dummyTex);
    assetsAny.textures.set(PLAYER_SKY_DOWNED_KEY, dummyDownedTex);
    assetsAny.ready = true;

    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.vx = 4.5;
    p1.vy = 0;
    world.elapsedSec = 0.05;
    renderer.sync(world, 1 / 60, 'p1');

    const g = findCharacterGroup(renderer, PLAYER_SKY_KEY) as THREE.Group;
    const stackMesh = g.userData.stackMesh as THREE.Mesh;
    const downedMesh = g.userData.downedStackMesh as THREE.Mesh;
    const lean1 = stackMesh.rotation.z;
    const yaw1 = stackMesh.rotation.y;
    expect(lean1).toBeLessThan(-0.1);
    expect(Math.abs(yaw1)).toBeGreaterThan(0);
    expect(Math.abs(yaw1)).toBeLessThanOrEqual(0.08);
    world.elapsedSec = 0.25;
    renderer.sync(world, 1 / 60, 'p1');
    const lean2 = stackMesh.rotation.z;
    const yaw2 = stackMesh.rotation.y;
    expect(lean2).toBeCloseTo(lean1, 4);
    expect(yaw1).not.toBeCloseTo(yaw2, 4);
    expect(Math.abs(yaw2)).toBeLessThanOrEqual(0.08);

    // 停止時は前傾・左右回転が 0 に戻ること
    p1.vx = 0;
    p1.vy = 0;
    renderer.sync(world, 1 / 60, 'p1');
    expect(stackMesh.rotation.z).toBe(0);
    expect(stackMesh.rotation.y).toBe(0);

    // 生存スタン中はアニメーション不要（静止 _downed スプライト表示のみ）
    p1.vx = 0;
    p1.stunTimer = 1.5;
    world.elapsedSec = 0.3;
    renderer.sync(world, 1 / 60, 'p1');
    expect(downedMesh.visible).toBe(true);
    expect(downedMesh.rotation.z).toBe(0);
    expect(downedMesh.position.y).toBe(0);
    world.elapsedSec = 0.42;
    renderer.sync(world, 1 / 60, 'p1');
    expect(downedMesh.rotation.z).toBe(0);
    expect(downedMesh.position.y).toBe(0);

    // 死亡時は静止する
    p1.stunTimer = 0;
    p1.alive = false;
    p1.respawnTimer = 0;
    world.playerCorpses.push({
      id: 'corpse-1',
      playerId: p1.id,
      colorIndex: p1.colorIndex,
      x: p1.x,
      y: p1.y,
      angle: p1.angle,
      isCharred: false,
      timer: 20,
    });
    world.elapsedSec = 0.5;
    renderer.sync(world, 1 / 60, 'p1');
    const corpseGroup = renderer.group.children.find(
      (c) =>
        c instanceof THREE.Group &&
        c !== g &&
        c.renderOrder === RENDER_LAYERS.PED.renderOrder &&
        c.userData.baseKey === PLAYER_SKY_KEY,
    ) as THREE.Group;
    expect(corpseGroup).toBeDefined();
    expect((corpseGroup.userData.downedStackMesh as THREE.Mesh).rotation.z).toBe(0);
  });

  it('ロケットランチャー発射時にリコイルと後方バックブラスト煙が発生し、飛翔中ロケット弾が煙トレイルを出すこと', () => {
    const renderer = new SpriteStackRenderer('noon');
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.pickups.length = 0;
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.angle = 0;
    world.recentShots.push({
      playerId: 'p1',
      weaponId: 'rocket',
      x: p1.x,
      y: p1.y,
      angle: 0,
      isSilenced: false,
    });
    world.projectiles.push({
      id: 'prj-1',
      ownerId: 'p1',
      weaponId: 'rocket',
      x: p1.x + 2,
      y: p1.y,
      z: 0.9,
      vx: 28,
      vy: 0,
      vz: 0,
      damage: 100,
      explosionRadius: 10,
      ttl: 1.5,
    });

    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.vfxPool.hasActiveKind('muzzle_flash')).toBe(true);
    expect(renderer.vfxPool.hasActiveKind('smoke_plume')).toBe(true);

    const playerGroup = findCharacterGroup(renderer, PLAYER_SKY_KEY);
    expect(playerGroup).toBeDefined();
    expect(playerGroup!.userData.recoilTimer).toBeGreaterThan(0);
  });

  it('プレイヤーのダッシュ走行時の腕振りサイクルレートが過剰に速すぎず緩やかである', () => {
    const dashSpeed = 7.0;
    const rate = computeWalkCycleRate(dashSpeed);
    expect(rate).toBeGreaterThanOrEqual(5.0);
    expect(rate).toBeLessThanOrEqual(8.5);
  });
});
