import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CombatVfxPool } from '../src/game-app/engine/vfx/CombatVfxPool';
import { DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { ActorShadeTracker } from '../src/game-app/engine/sprite/ActorShadeTracker';
import { CharacterStackVisuals } from '../src/game-app/engine/sprite/CharacterStackVisuals';
import { StackGeometryCache } from '../src/game-app/engine/sprite/RendererTypes';
import { VehicleStackVisuals } from '../src/game-app/engine/sprite/VehicleStackVisuals';
import { SkidMarkSystem } from '../src/game-app/engine/vfx/SkidMarkSystem';
import { SpriteStackAssets } from '../src/game-app/engine/sprite/SpriteStackAssets';
import type { VehicleDentUniforms } from '../src/game-app/engine/vfx/VehicleDentVfx';
import { NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { VEHICLES } from '../src/game-app/game/constants';
import { RailVehicle, StandardVehicle } from '../src/game-app/game/VehicleActor';
import type { WorldState } from '../src/game-app/game/WorldState';
import { TileType } from '../src/map/MapData';
import { getLiveSun, setShadowSun } from '../src/map/SunShadow';

const sun = { ...getLiveSun() };
const base = 'characters/player_rose';
const sedan = 'vehicles/sedan';

/**
 * 実際のメッシュ生成と入出力を、平坦な少数アクターのワールドで検証する。
 * @returns 描画クラスと同期用のワールド状態
 */
function makeScene() {
  const scene = new THREE.Group();
  const assets = new SpriteStackAssets();
  const geo = new StackGeometryCache(assets);
  const shade = new ActorShadeTracker();
  const vfx = new CombatVfxPool(4);
  const lights = new DynamicLightPool(4);
  const skids = new SkidMarkSystem(8);
  const player = new PlayerActor({ id: 'local', name: 'Local', isBot: false, colorIndex: 7, x: 10, y: 12, z: 3 });
  const car = new StandardVehicle('sedan', 'car', 1, 10, 12, 0);
  car.z = 3;
  const train = new RailVehicle('train', 'train', 2, 20, 25, 0.25);
  const pedestrians: NpcPedestrianActor[] = [];
  const players = new Map([[player.id, player]]);
  const vehicles = new Map([
    [car.id, car],
    [train.id, train],
  ]);
  const ground = vi.fn().mockReturnValue(3);
  const tile = vi.fn().mockReturnValue(TileType.ROAD);
  const world = {
    players,
    npcManager: { pedestrians },
    vehicles,
    elapsedSec: 0.4,
    playerCorpses: [],
    getGroundElevationAt: ground,
    getTileAtWorld: tile,
    getRailVehicle: vi.fn().mockReturnValue(train),
  } as unknown as WorldState;
  const characters = new CharacterStackVisuals(scene, assets, geo, shade, vfx, lights);
  const cars = new VehicleStackVisuals(scene, assets, geo, shade, vfx, lights, skids, ground, 'noon', true, true, true);
  const textures = new Map([base, `${base}_downed`, sedan, `${sedan}_burned`].map((key) => [key, new THREE.Texture()]));
  vi.spyOn(assets, 'getTexture').mockImplementation((key) => textures.get(key));
  vi.spyOn(assets, 'getMeta').mockImplementation((key) => {
    if (!textures.has(key)) return undefined;
    return {
      path: `${key}.png`,
      category: key.startsWith('vehicles/') ? 'vehicle' : 'character',
      sliceW: 14,
      sliceH: 16,
      sliceCount: 8,
      display: key === sedan ? { lengthMeters: 5, widthMeters: 2, heightMeters: 1.6 } : undefined,
    };
  });
  return {
    scene,
    assets,
    characters,
    cars,
    world,
    player,
    car,
    train,
    pedestrians,
    ground,
    tile,
    shade,
    textures,
    vfx,
    lights,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  setShadowSun(sun);
});

describe('キャラクターの積層描画', () => {
  it('ダウン用アセットの準備後に姿勢を切り替え、地表と上空で影を切り替える', () => {
    const { assets, characters, world, player, ground, shade } = makeScene();
    setShadowSun({ dirX: 0.6, dirY: 0.8, lengthPerMeter: 2, strength: 0.5 });
    shade.setCloudShade(() => 0.5);
    player.isTagTarget = true;
    player.stunTimer = 0.5;
    characters.syncPlayers(world, player.id);
    const mesh = characters.getActorMesh(player.id)!;
    const shadow = characters.playerShadows.get(player.id)!;
    const body = mesh.userData.bodyGroup as THREE.Group;
    expect(mesh.userData.baseKey).toBe(base);
    expect(mesh.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    expect(
      mesh.children.some((child) => child instanceof THREE.Mesh && child.geometry instanceof THREE.RingGeometry),
    ).toBe(true);
    expect(body.rotation.z).toBeCloseTo(Math.PI / 2);
    expect(body.position.y).toBeCloseTo(0.675);
    expect(shadow.visible).toBe(false);

    assets.ready = true;
    player.z = 5;
    characters.syncPlayers(world, player.id);
    const standing = mesh.userData.stackMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    const downed = mesh.userData.downedStackMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(ground).toHaveBeenCalledExactlyOnceWith(10, 12);
    expect(standing.visible).toBe(false);
    expect(downed.visible).toBe(true);
    expect(downed.material.color.r).toBeCloseTo(0.5);
    expect(downed.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    expect(mesh.position.toArray()).toEqual([10, 5 + RENDER_LAYERS.PED.yOffset, 12]);
    expect(shadow.visible).toBe(true);
    expect(shadow.position.toArray()).toEqual([12.568, 3 + RENDER_LAYERS.SHADOW.yOffset, 15.424]);
    expect(shadow.scale.x).toBeCloseTo(17 / 18);
    expect((shadow.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.45);

    player.stunTimer = 0;
    player.z = 3;
    player.angle = Math.PI / 3;
    player.invisTimer = 1;
    characters.syncPlayers(world, player.id);
    expect(standing.visible).toBe(true);
    expect(downed.visible).toBe(false);
    expect(standing.material.color.r).toBeCloseTo(0.5);
    expect(mesh.rotation.y).toBeCloseTo(-Math.PI / 3);
    expect(mesh.scale.toArray()).toEqual([0.85, 0.85, 0.85]);
    expect(shadow.visible).toBe(true);

    player.vehicleId = 'car';
    characters.syncPlayers(world, player.id);
    expect(mesh.visible).toBe(false);
    expect(shadow.visible).toBe(false);
    player.vehicleId = null;
    player.loading = true;
    characters.syncPlayers(world, player.id);
    expect(mesh.visible).toBe(false);
    player.loading = false;
    characters.syncPlayers(world, 'remote', 0, -1000, -1000, true);
    expect(shadow.visible).toBe(false);
    characters.syncPlayers(world, player.id, 0, -1000, -1000, true);
    expect(mesh.visible).toBe(true);
    expect(shadow.visible).toBe(true);
  });

  it('歩行フレームと武器が変わったときだけ合成し、静止・パンチ・ダウンで姿勢を更新する', () => {
    const { assets, characters, world, player } = makeScene();
    assets.ready = true;
    const composed = new THREE.Texture();
    const compose = vi.spyOn(assets, 'getComposedCharacterTexture').mockReturnValue(composed);
    player.vx = 2;
    player.weapons = [
      { id: 'pistol', ammo: 1 },
      { id: 'molotov', ammo: 1 },
    ];
    characters.syncPlayers(world, player.id);
    const mesh = characters.getActorMesh(player.id)!;
    const stack = mesh.userData.stackMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(compose).toHaveBeenCalledExactlyOnceWith(base, 2, 'pistol');
    expect(stack.material.map).toBe(composed);
    expect(stack.rotation.z).toBeCloseTo(-0.26);
    expect(stack.rotation.y).toBeCloseTo(-0.04540815);
    expect(stack.position.y).toBeCloseTo(0.0302721);
    characters.syncPlayers(world, player.id);
    expect(compose).toHaveBeenCalledTimes(1);
    player.selectWeaponSlot(1);
    player.vx = 0.4;
    characters.syncPlayers(world, player.id);
    expect(compose).toHaveBeenLastCalledWith(base, 0, 'fist');
    expect(stack.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
    expect(stack.position.y).toBe(0);

    player.punchTimer = 0.12;
    mesh.userData.recoilTimer = 0.2;
    characters.syncPlayers(world, player.id, 0.1);
    expect(mesh.position.x).toBeCloseTo(10.29);
    expect(stack.rotation.z).toBeCloseTo(-0.35);
    expect(stack.rotation.y).toBeCloseTo(0.55);
    expect(stack.position.y).toBeCloseTo(0.05);
    expect(compose).toHaveBeenLastCalledWith(base, 2, 'fist');

    compose.mockClear();
    player.downed = true;
    characters.syncPlayers(world, player.id, 0.1);
    expect(compose).not.toHaveBeenCalled();
    expect(mesh.position.x).toBe(10);
    expect(stack.position.y).toBe(0);
    expect(stack.rotation.z).toBe(0);
  });

  it.each([
    ['cop', 'npc1', 'police_officer', 0x1e3a8a],
    ['swat_trooper', 'npc2', 'police_officer', 0x1e3a8a],
    ['soldier', 'npc3', 'police_officer', 0x1e3a8a],
    ['paramedic', 'npc4', 'ped_casual', 0xf8fafc],
    ['firefighter', 'npc5', 'ped_suit', 0xdc2626],
    ['agent', 'npc7', 'ped_suit', 0x475569],
    ['hansya_member', 'npc9', 'ped_suit', 0x475569],
    ['civilian', 'npc1', 'ped_casual', 0xf4f4f5],
    ['civilian', 'npc2', 'ped_suit', 0x475569],
  ] as const)('%s (%s) の外見と影を表示し、退場時に除去する', (role, id, appearance, color) => {
    const { characters, world, pedestrians, scene, shade } = makeScene();
    const ped = new NpcPedestrianActor({ id, role, x: 8, y: 12, z: 3 });
    pedestrians.push(ped);
    const forget = vi.spyOn(shade, 'deleteShade');
    characters.syncPedestrians(world);
    const mesh = characters.getActorMesh(id)!;
    const shadow = characters.pedestrianShadows.get(id)!;
    const body = (mesh.userData.bodyGroup as THREE.Group).children[0] as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshLambertMaterial
    >;
    expect(mesh.userData.baseKey).toBe(`characters/${appearance}`);
    expect(body.material.color.getHex()).toBe(color);
    expect(characters.collectOwnedGroups()).toEqual([mesh]);
    expect(characters.collectOwnedShadows()).toEqual([shadow]);
    expect(mesh.parent).toBe(scene);
    expect(shadow.parent).toBe(scene);
    characters.syncPedestrians(world, 0, 1000, 1000, true);
    expect(mesh.visible).toBe(false);
    expect(shadow.visible).toBe(false);
    pedestrians.length = 0;
    characters.syncPedestrians(world);
    expect(characters.getActorMesh(id)).toBeUndefined();
    expect(characters.pedestrianShadows.has(id)).toBe(false);
    expect(mesh.parent).toBeNull();
    expect(shadow.parent).toBeNull();
    expect(forget).toHaveBeenCalledExactlyOnceWith(id);
  });

  it('死亡直後は本人のダウン姿勢を使い、リスポーン後は死体を独立して表示する', () => {
    const { assets, characters, world, player, ground } = makeScene();
    assets.ready = true;
    world.playerCorpses.push({
      id: 'body',
      playerId: player.id,
      x: 7,
      y: 8,
      angle: 0.5,
      colorIndex: 7,
      isCharred: false,
      timer: 1,
    });
    player.alive = false;
    player.z = 2;
    player.respawnTimer = 1;
    characters.syncPlayers(world, player.id);
    const mesh = characters.getActorMesh(player.id)!;
    expect(mesh.visible).toBe(true);
    expect(mesh.position.y).toBeCloseTo(3 + RENDER_LAYERS.PED.yOffset);
    expect(mesh.userData.downedStackMesh.visible).toBe(true);
    characters.syncPlayerCorpses(world, 0, 0, false);
    expect(characters.collectOwnedGroups()).toEqual([mesh]);
    player.alive = true;
    player.respawnTimer = 0;
    characters.syncPlayerCorpses(world, 0, 0, false);
    const corpse = characters.collectOwnedGroups()[1];
    expect(ground).toHaveBeenCalledWith(7, 8);
    expect(corpse.userData.baseKey).toBe(base);
    expect(corpse.position.toArray()).toEqual([7, 3 + RENDER_LAYERS.PED.yOffset, 8]);
    expect(corpse.rotation.y).toBeCloseTo(-0.5);
    expect(corpse.userData.downedStackMesh.visible).toBe(true);
    expect(corpse.userData.stackMesh.visible).toBe(false);
    characters.syncPlayerCorpses(world, 1000, 1000, true);
    expect(corpse.visible).toBe(false);
    world.playerCorpses[0].z = 6;
    characters.syncPlayerCorpses(world, 0, 0, false);
    expect(corpse.visible).toBe(true);
    expect(corpse.position.y).toBeCloseTo(6 + RENDER_LAYERS.PED.yOffset);
    world.playerCorpses.length = 0;
    characters.syncPlayerCorpses(world, 0, 0, false);
    expect(corpse.parent).toBeNull();
    expect(characters.collectOwnedGroups()).toEqual([mesh]);
  });

  it('炎上中の人物に炎と光を発生させ、一定間隔まで次の発生を抑える', () => {
    const { characters, world, player, lights, vfx } = makeScene();
    const flame = vi.spyOn(vfx, 'spawnFireZoneFlame');
    const light = vi.spyOn(lights, 'spawnLight');
    player.onFire = true;
    characters.syncPlayers(world, player.id, 0);
    expect(flame).not.toHaveBeenCalled();
    characters.syncPlayers(world, player.id, 0.02);
    expect(flame).toHaveBeenCalledExactlyOnceWith(10, 12, 0.35, false);
    expect(light).toHaveBeenCalledExactlyOnceWith({ x: 10, y: 12, z: 0.8, kind: 'fire', ttl: 0.14 });
    characters.syncPlayers(world, player.id, 0.04);
    expect(flame).toHaveBeenCalledTimes(1);
    characters.syncPlayers(world, player.id, 0.02);
    expect(flame).toHaveBeenCalledTimes(2);
    player.onFire = false;
    characters.syncPlayers(world, player.id, 0.1);
    expect(flame).toHaveBeenCalledTimes(2);
  });
});

describe('車両の積層描画', () => {
  it.each(['sedan', 'truck'] as const)('%s のフォールバック車体、ルーフ、ドアを車種の寸法で作る', (category) => {
    const { cars } = makeScene();
    const group = cars.createVehicleStack(category);
    const { widthMeters, lengthMeters, colorHex } = VEHICLES[category];
    const layers = (group.userData.bodyGroup as THREE.Group).children as THREE.Mesh<
      THREE.BoxGeometry,
      THREE.MeshLambertMaterial
    >[];
    expect(group.userData.category).toBe(category);
    expect(layers).toHaveLength(6);
    for (const [i, layer] of layers.entries()) {
      const { width, height, depth } = layer.geometry.parameters;
      expect(width).toBeCloseTo(i < 4 ? lengthMeters : lengthMeters * 0.72);
      expect(height).toBeCloseTo(0.24);
      expect(depth).toBeCloseTo(i < 4 ? widthMeters : widthMeters * 0.82);
      expect(layer.position.y).toBeCloseTo(RENDER_LAYERS.VEHICLE.yOffset + i * 0.24);
      const color =
        i === 4 && category === 'sedan'
          ? new THREE.Color(0x1e293b)
          : new THREE.Color(colorHex).multiplyScalar(0.75 + i * 0.05);
      expect(layer.material.color.getHex()).toBe(color.getHex());
    }
    const door = group.userData.driverDoor as THREE.Group;
    const panel = door.children[0] as THREE.Mesh<THREE.BoxGeometry, THREE.MeshLambertMaterial>;
    expect(door.position.toArray()).toEqual([lengthMeters * 0.15, 0.58, widthMeters * 0.5]);
    expect(panel.position.x).toBeCloseTo(-lengthMeters * 0.14);
    expect(panel.geometry.parameters).toMatchObject({ width: lengthMeters * 0.28, height: 0.42, depth: 0.12 });
    expect(panel.material.color.getHex()).toBe(new THREE.Color(colorHex).multiplyScalar(0.9).getHex());
    const marker = group.userData.damageMarker as THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
    expect(marker.geometry.parameters).toMatchObject({ radius: 0.45, widthSegments: 6, heightSegments: 6 });
    expect(marker.position.toArray()).toEqual([lengthMeters * 0.25, 1.5, 0]);
    expect(marker.material).toMatchObject({ transparent: true, opacity: 0.75 });
    expect(marker.visible).toBe(false);
  });

  it('損傷した車の煙・火花・炎・照明を高さと発生間隔に合わせて出す', () => {
    const { cars, world, car, vfx, lights } = makeScene();
    const smoke = vi.spyOn(vfx, 'spawnSmoke').mockImplementation(() => {});
    const spark = vi.spyOn(vfx, 'spawnTireSpark').mockImplementation(() => {});
    const fire = vi.spyOn(vfx, 'spawnVehicleFire').mockImplementation(() => {});
    const light = vi.spyOn(lights, 'spawnLight');
    const height = vi.spyOn(vfx, 'setSpawnBaseHeight');
    car.hp = car.maxHp * 0.23;
    car.angle = Math.PI / 6;
    car.vx = 3;
    car.vy = 4;
    car.z = 4;
    const cx = Math.cos(car.angle);
    const cy = Math.sin(car.angle);
    const hoodX = 10 + 1.1 * cx;
    const hoodY = 12 + 1.1 * cy;
    cars.syncVehicles(world, 0.0625, 0, 0, false);
    expect(smoke).toHaveBeenCalledExactlyOnceWith(hoodX, hoodY, false);
    expect(spark).not.toHaveBeenCalled();
    expect(height.mock.calls).toEqual([[4], [null]]);
    const rng = vi.spyOn(Math, 'random').mockReturnValueOnce(0.2).mockReturnValueOnce(0.8).mockReturnValue(0.8);
    cars.syncVehicles(world, 0.0625, 0, 0, false);
    const { widthMeters, lengthMeters } = VEHICLES.sedan;
    expect(spark).toHaveBeenCalledExactlyOnceWith(
      10 + cx * lengthMeters * 0.32 + cy * (widthMeters * 0.5 + 0.12),
      12 + cy * lengthMeters * 0.32 - cx * (widthMeters * 0.5 + 0.12),
      3,
      4,
      cy,
      -cx,
    );
    expect(smoke).toHaveBeenCalledTimes(2);
    rng.mockReturnValueOnce(0.8).mockReturnValueOnce(0.2);
    car.hp = car.maxHp * 0.1;
    cars.syncVehicles(world, 0.125, 0, 0, false);
    expect(smoke).toHaveBeenLastCalledWith(hoodX, hoodY, true);
    expect(spark.mock.calls[1][0]).toBeCloseTo(10 - cx * lengthMeters * 0.32 - cy * (widthMeters * 0.5 + 0.12));
    expect(spark.mock.calls[1][1]).toBeCloseTo(12 - cy * lengthMeters * 0.32 + cx * (widthMeters * 0.5 + 0.12));
    expect(spark.mock.calls[1].slice(2)).toEqual([3, 4, -cy, cx]);
    // 出した火花の分だけ蓄積を減らすので、次のフレームで火花がまとめて出ない
    expect(spark).toHaveBeenCalledTimes(2);

    car.onFire = true;
    for (const dt of [0.045, 0.045, 0.045, 0.001, 0.06]) cars.syncVehicles(world, dt, 0, 0, false);
    expect(fire.mock.calls).toEqual([
      [hoodX, hoodY, 3, 4, true],
      [hoodX, hoodY, 3, 4, false],
      [hoodX, hoodY, 3, 4, false],
      [hoodX, hoodY, 3, 4, true],
    ]);
    expect(light).toHaveBeenCalledTimes(3);
    expect(light).toHaveBeenLastCalledWith({ x: hoodX, y: hoodY, z: 4.9, kind: 'fire', ttl: 0.14 });
    expect(smoke).toHaveBeenCalledTimes(3);
    car.exploded = true;
    cars.syncVehicles(world, 0.1, 0, 0, false);
    expect(fire).toHaveBeenCalledTimes(4);
    expect(light).toHaveBeenCalledTimes(3);
  });
  it('乱数がちょうど 0.5 の火花は後輪側・車体の右側から出す', () => {
    const { cars, world, car, vfx } = makeScene();
    vi.spyOn(vfx, 'spawnSmoke').mockImplementation(() => {});
    const spark = vi.spyOn(vfx, 'spawnTireSpark').mockImplementation(() => {});
    car.hp = car.maxHp * 0.23;
    car.angle = Math.PI / 6;
    car.vx = 3;
    car.vy = 4;
    const cx = Math.cos(car.angle);
    const cy = Math.sin(car.angle);
    cars.syncVehicles(world, 0.0625, 0, 0, false);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    cars.syncVehicles(world, 0.0625, 0, 0, false);
    const { widthMeters, lengthMeters } = VEHICLES.sedan;
    expect(spark).toHaveBeenCalledOnce();
    const [x, y, ...rest] = spark.mock.calls[0];
    expect(x).toBeCloseTo(10 - cx * lengthMeters * 0.32 + cy * (widthMeters * 0.5 + 0.12));
    expect(y).toBeCloseTo(12 - cy * lengthMeters * 0.32 - cx * (widthMeters * 0.5 + 0.12));
    expect(rest).toEqual([3, 4, cy, -cx]);
  });

  it('制動とドア開閉を同期し、スプライトへ昇格してもランプを正しく置き換える', () => {
    const { assets, cars, world, car, textures } = makeScene();
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = cars.vehicleMeshes.get(car.id)!;
    const fallback = mesh.userData.bodyGroup as THREE.Group;
    expect(fallback.children).toHaveLength(6);
    expect(mesh.renderOrder).toBe(RENDER_LAYERS.VEHICLE.renderOrder);
    const old = mesh.userData.brakeLights as THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[];
    expect(old).toHaveLength(2);
    expect(old.map((light) => light.visible)).toEqual([false, false]);
    const dispose = vi.spyOn(old[0].geometry, 'dispose');
    const disposeMaterial = vi.spyOn(old[0].material, 'dispose');
    expect(cars.getVehicleDoorAngle(car.id)).toBe(0);

    assets.ready = true;
    car.braking = true;
    car.doorTimer = 0.3;
    cars.syncVehicles(world, 0, 0, 0, false);
    const brake = mesh.userData.brakeLights as THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[];
    expect(old[0].parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(disposeMaterial).toHaveBeenCalledOnce();
    expect(brake.map((light) => light.visible)).toEqual([true, true]);
    expect(brake[0].material.color.getHex()).toBe(0xff1e42);
    expect(mesh.userData.stackMesh.material.map).toBe(textures.get(sedan));
    expect(mesh.userData.displaySize).toEqual({ lengthMeters: 5, widthMeters: 2, heightMeters: 1.6 });
    expect(cars.getVehicleDoorAngle(car.id)).toBeCloseTo(Math.PI / 3);
    car.braking = false;
    car.doorTimer = 0.06;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.userData.brakeLights).toBe(brake);
    expect(brake.map((light) => light.visible)).toEqual([false, false]);
    expect(cars.getVehicleDoorAngle(car.id)).toBeCloseTo(Math.PI / 6);
    car.doorTimer = 0.7;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getVehicleDoorAngle(car.id)).toBeCloseTo(Math.PI / 12);
    car.doorTimer = 0;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getVehicleDoorAngle(car.id)).toBe(0);
  });

  it('被弾の点灯、凹みの寸法、および焼損テクスチャを同期する', () => {
    const { assets, cars, world, car, textures } = makeScene();
    assets.ready = true;
    car.damageMask = 1;
    car.hp = car.maxHp * 0.55;
    car.hitFlashTimer = 0.1;
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = cars.vehicleMeshes.get(car.id)!;
    const material = mesh.userData.stackMesh.material as THREE.MeshLambertMaterial;
    const uniforms = material.userData.dentUniforms as VehicleDentUniforms;
    expect(material.map).toBe(textures.get(sedan));
    expect(material.emissive.getHex()).toBe(0xfef08a);
    expect(material.emissiveIntensity).toBeCloseTo(0.7);
    expect(uniforms.uSliceCount.value).toBe(8);
    expect(uniforms.uDentSize.value.toArray()).toEqual([5, 2]);
    expect(uniforms.uDents.value[0].w).toBeGreaterThan(0);
    car.hitFlashTimer = 0;
    car.exploded = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.emissive.getHex()).toBe(0);
    expect(material.emissiveIntensity).toBe(0);
    expect(material.map).toBe(textures.get(`${sedan}_burned`));
    car.exploded = false;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.map).toBe(textures.get(sedan));
    textures.delete(`${sedan}_burned`);
    car.exploded = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.map).toBe(textures.get(sedan));
    expect(material.color.getHex()).toBe(0x27272a);
  });

  it('タイヤ煙を左右の後輪に発生させ、距離と寿命で表示数を制御する', () => {
    const { cars, world, car, tile } = makeScene();
    expect(cars.getActiveSmokeCount()).toBe(0);
    car.skidding = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    const { lengthMeters, widthMeters } = VEHICLES.sedan;
    expect(cars.getActiveSmokeCount()).toBe(2);
    expect(cars.smokeOrigins[0]).toBeCloseTo(10 - lengthMeters * 0.34);
    expect(cars.smokeOrigins[1]).toBeCloseTo(3 + RENDER_LAYERS.VFX.yOffset);
    expect(cars.smokeOrigins[2]).toBeCloseTo(12 + widthMeters * 0.36);
    expect(cars.smokeOrigins[5]).toBeCloseTo(12 - widthMeters * 0.36);
    car.x += 0.5;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(2);
    car.x += 0.5;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(4);
    tile.mockReturnValue(TileType.PARK);
    car.x += 1;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(4);
    cars.updateTireSmokes(0.34);
    expect(cars.getActiveSmokeCount()).toBe(4);
    cars.updateTireSmokes(0.02);
    expect(cars.getActiveSmokeCount()).toBe(0);
    expect(cars.smokeMat.uniforms.uTime.value).toBeCloseTo(0.36);
  });

  it('斜めに滑る車のタイヤ煙は車体の向きに合わせた左右の後輪から出し、GPU へ転送する', () => {
    const { cars, world, car } = makeScene();
    const origin = cars.smokeMesh.geometry.getAttribute('aOrigin') as THREE.InstancedBufferAttribute;
    const timing = cars.smokeMesh.geometry.getAttribute('aTiming') as THREE.InstancedBufferAttribute;
    const versions = [origin.version, timing.version];
    car.skidding = true;
    car.angle = Math.PI / 6;
    cars.syncVehicles(world, 0, 0, 0, false);
    const cx = Math.cos(car.angle);
    const cy = Math.sin(car.angle);
    const { lengthMeters, widthMeters } = VEHICLES.sedan;
    const rx = 10 - cx * lengthMeters * 0.34;
    const ry = 12 - cy * lengthMeters * 0.34;
    const half = widthMeters * 0.36;
    expect(cars.smokeOrigins[0]).toBeCloseTo(rx - cy * half);
    expect(cars.smokeOrigins[2]).toBeCloseTo(ry + cx * half);
    expect(cars.smokeOrigins[3]).toBeCloseTo(rx + cy * half);
    expect(cars.smokeOrigins[5]).toBeCloseTo(ry - cx * half);
    expect(origin.version).toBeGreaterThan(versions[0]);
    expect(timing.version).toBeGreaterThan(versions[1]);
  });

  it('接地 AO は全車両で共有する、水平で中心ほど濃い楕円を路面より手前に描く', () => {
    const { cars, world } = makeScene();
    const other = new StandardVehicle('sedan', 'car2', 3, 14, 12, 0);
    world.vehicles.set(other.id, other);
    cars.syncVehicles(world, 0, 0, 0, false);
    const [a, b] = [...cars.vehicleShadows.values()].map(
      (shadow) => shadow.userData.contactAo as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
    );
    expect(b.geometry).toBe(a.geometry);
    expect(b.material).toBe(a.material);
    a.geometry.computeBoundingBox();
    const size = a.geometry.boundingBox!.getSize(new THREE.Vector3());
    expect(size.y).toBeCloseTo(0);
    expect(size.x).toBeCloseTo(1);
    expect(size.z).toBeCloseTo(1);
    expect(a.material).toMatchObject({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const { data, width } = (a.material.map as THREE.DataTexture).image as { data: Uint8Array; width: number };
    /**
     * テクスチャのピクセルの不透明度
     * @param x 列
     * @param y 行
     * @returns 0〜255 の不透明度
     */
    const alphaAt = (x: number, y: number) => data[(y * width + x) * 4 + 3];
    expect(alphaAt(width / 2, width / 2)).toBeGreaterThan(250);
    expect(alphaAt(0, 0)).toBe(0);
  });

  it('通常車と列車を分け、影とメッシュを範囲外で隠し退場時に解放する', () => {
    const { cars, world, car, train, scene, shade } = makeScene();
    const forget = vi.spyOn(shade, 'deleteShade');
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.vehicleMeshes.has(train.id)).toBe(false);
    const shadow = cars.vehicleShadows.get(car.id)!;
    const mesh = cars.vehicleMeshes.get(car.id)!;
    expect(cars.collectOwnedGroups()).toEqual([mesh]);
    expect(cars.collectOwnedShadows()).toEqual([shadow]);
    expect(shadow.userData.contactAo.parent).toBe(shadow);
    expect(shadow.geometry.getAttribute('position').getY(0)).toBeCloseTo(3 + RENDER_LAYERS.SHADOW.yOffset);
    cars.syncVehicles(world, 0, 1000, 1000, true);
    expect(mesh.visible).toBe(false);
    expect(shadow.visible).toBe(false);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.visible).toBe(true);
    expect(shadow.visible).toBe(true);
    car.x++;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.position.x).toBe(11);
    world.vehicles.delete(car.id);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.vehicleMeshes.size).toBe(0);
    expect(cars.vehicleShadows.size).toBe(0);
    expect(mesh.parent).toBeNull();
    expect(shadow.parent).toBeNull();
    expect(forget).toHaveBeenCalledExactlyOnceWith(car.id);

    cars.syncTrain(world);
    expect(scene.children).toHaveLength(1);
    train.active = true;
    cars.syncTrain(world);
    const trainMesh = scene.children.at(-1)!;
    expect(trainMesh.position.toArray()).toEqual([20, 3.4, 25]);
    expect(trainMesh.rotation.y).toBeCloseTo(-0.25);
    expect(trainMesh.userData.brakeLights).toEqual([]);
    expect(trainMesh.userData.driverDoor).toBeUndefined();
    cars.syncTrain(world, 1000, 1000, true);
    expect(trainMesh.visible).toBe(false);
    cars.syncTrain(world);
    expect(trainMesh.visible).toBe(true);
    expect(scene.children).toHaveLength(2);
    train.active = false;
    cars.syncTrain(world);
    expect(trainMesh.visible).toBe(false);
  });
});
