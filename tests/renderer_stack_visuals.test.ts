import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fillOrientedBoxShadowPositions } from '../src/domain/placement/projectedShadow';
import { DOOR_MAX_RAD } from '../src/domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../src/domain/vfx/vehicleDoors';
import { DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { resolveVehicleLightLayout } from '../src/game-app/engine/lighting/VehicleLights';
import { ActorShadeTracker } from '../src/game-app/engine/sprite/ActorShadeTracker';
import { CharacterStackVisuals } from '../src/game-app/engine/sprite/CharacterStackVisuals';
import { StackGeometryCache } from '../src/game-app/engine/sprite/RendererTypes';
import { SpriteStackAssets } from '../src/game-app/engine/sprite/SpriteStackAssets';
import { VehicleDamageVisuals } from '../src/game-app/engine/sprite/VehicleDamageVisuals';
import { VehicleStackVisuals } from '../src/game-app/engine/sprite/VehicleStackVisuals';
import { CombatVfxPool } from '../src/game-app/engine/vfx/CombatVfxPool';
import { SkidMarkSystem } from '../src/game-app/engine/vfx/SkidMarkSystem';
import type { VehicleDentUniforms } from '../src/game-app/engine/vfx/VehicleDentVfx';
import { isBeingDraggedOut } from '../src/game-app/game/BoardingState';
import { NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { VEHICLES } from '../src/game-app/game/constants';
import { beginEjected, stepBoarding } from '../src/game-app/game/systems/vehicle/VehicleBoarding';
import { RailVehicle, StandardVehicle } from '../src/game-app/game/VehicleActor';
import type { WorldState } from '../src/game-app/game/WorldState';
import { TileType } from '../src/map/MapData';
import { getLiveSun, setShadowSun } from '../src/map/SunShadow';
import { computeVehicleContactAoTransform, RENDER_LAYERS } from '../src/shared/LightingShadowSystem';

const sun = { ...getLiveSun() };
const base = 'characters/player';
const sedan = 'vehicles/taxi';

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
  const car = new StandardVehicle('taxi', 'car', 1, 10, 12, 0);
  car.z = 3;
  const train = new RailVehicle('train', 'train', 2, 20, 25, 0.25);
  const dx = Math.cos(0.25) * 100;
  const dy = Math.sin(0.25) * 100;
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
    map: {
      trainLoopWaypoints: [],
      railTracks: [
        {
          id: train.trackId || 'default',
          closed: false,
          points: [
            { x: 20 - dx, y: 25 - dy, z: 3 },
            { x: 20 + dx, y: 25 + dy, z: 3 },
          ],
        },
      ],
    },
    getGroundElevationAt: ground,
    getTileAtWorld: tile,
    getRailVehicle: vi.fn().mockReturnValue(train),
    getRailVehicles: vi.fn().mockReturnValue([train]),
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
    expect(ground.mock.calls).toEqual([
      [10, 12, 3],
      [10, 12, 5],
    ]);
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

  it('一般市民だけにカラーパレットの色違いを使い、ダウン姿と歩行の合成も同じ色にする', () => {
    const { assets, characters, world, pedestrians, textures } = makeScene();
    assets.ready = true;
    const compose = vi.spyOn(assets, 'getComposedCharacterTexture');
    vi.spyOn(assets, 'resolvePaletteKey').mockImplementation((key, unit) => (unit > 0 ? `${key}_c1` : key));
    const casual = 'characters/ped_casual';
    for (const key of [casual, `${casual}_downed`]) {
      textures.set(key, new THREE.Texture());
      textures.set(`${key}_c1`, new THREE.Texture());
    }
    for (const [id, role, suffix] of [
      ['npc1', 'civilian', '_c1'],
      ['npc3', 'paramedic', ''],
    ] as const) {
      pedestrians.push(new NpcPedestrianActor({ id, role, x: 8, y: 12, z: 3 }));
      characters.syncPedestrians(world);
      const { downedStackMesh } = characters.getActorMesh(id)!.userData;
      expect(downedStackMesh.material.map).toBe(textures.get(`${casual}_downed${suffix}`));
      expect(compose).toHaveBeenLastCalledWith(`${casual}${suffix}`, 0, 'fist');
    }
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
    expect(light).toHaveBeenCalledExactlyOnceWith({ x: 10, y: 12, z: player.z + 0.8, kind: 'fire', ttl: 0.14 });
    characters.syncPlayers(world, player.id, 0.04);
    expect(flame).toHaveBeenCalledTimes(1);
    characters.syncPlayers(world, player.id, 0.02);
    expect(flame).toHaveBeenCalledTimes(2);
    player.onFire = false;
    characters.syncPlayers(world, player.id, 0.1);
    expect(flame).toHaveBeenCalledTimes(2);
  });
});

describe('乗り降りの描画 (player_controls §5.5)', () => {
  it('左の扉は使うときだけ現れ、右の扉と反対向きに開く', () => {
    const { cars, world, car } = makeScene();
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = cars.vehicleMeshes.get(car.id)!;
    expect(mesh.userData.extraDoors).toBeUndefined();
    const doors = resolveVehicleDoors(VEHICLES[car.category]);
    const leftIndex = doors.findIndex((d) => d.side === -1);
    car.openDoors = 1 << leftIndex;
    car.doorTimer = 1;
    cars.syncVehicles(world, 0.25, 0, 0, false);
    const left = mesh.userData.extraDoors[leftIndex] as THREE.Group;
    const right = mesh.userData.driverDoor as THREE.Group;
    expect(left.position.z).toBeCloseTo(-right.position.z);
    expect([left.visible, left.rotation.y, right.rotation.y]).toEqual([true, expect.closeTo(-DOOR_MAX_RAD, 6), 0]);
    car.openDoors |= 1;
    cars.syncVehicles(world, 0.01, 0, 0, false);
    expect(right.rotation.y).toBeCloseTo(DOOR_MAX_RAD);
    expect(right.visible).toBe(true);
    // 閉まり始めた後に側の指定が変わっても、開いていた扉を閉めきる
    car.doorTimer = 0;
    car.openDoors = 0;
    cars.syncVehicles(world, 0.1, 0, 0, false);
    expect(left.rotation.y).toBeLessThan(0);
    cars.syncVehicles(world, 0.2, 0, 0, false);
    expect([left.visible, right.visible]).toEqual([false, false]);
  });

  it('車体は体重移動に合わせて横へ揺れ、収まると元の位置へ戻る', () => {
    const { cars, world, car } = makeScene();
    car.bodySway = 0.05;
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = cars.vehicleMeshes.get(car.id)!;
    expect(mesh.position.z).toBeCloseTo(12.05);
    expect(mesh.position.x).toBeCloseTo(10);
    car.bodySway = 0;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.position.z).toBeCloseTo(12);
  });

  it('車内にいる間は隠し、引きずり出された人は地面に着いた瞬間に砂ぼこりを上げて倒れる', () => {
    const { characters, world, player, car, vfx } = makeScene();
    const boardingWorld = Object.assign(world, { isPointBlocked: vi.fn().mockReturnValue(false) });
    const dust = vi.spyOn(vfx, 'spawnLandingDust');
    beginEjected(boardingWorld, player, car);
    player.stunTimer = 2;
    characters.syncPlayers(world, player.id);
    const mesh = characters.playerMeshes.get(player.id)!;
    expect(mesh.visible).toBe(false);
    for (let n = 0; n < 1200 && isBeingDraggedOut(player.boarding); n++) {
      stepBoarding(boardingWorld, player, 1 / 60);
      if (isBeingDraggedOut(player.boarding)) characters.syncPlayers(world, player.id);
    }
    expect(mesh.visible).toBe(true);
    expect(dust).not.toHaveBeenCalled();
    characters.syncPlayers(world, player.id);
    characters.syncPlayers(world, player.id);
    expect(dust).toHaveBeenCalledOnce();
  });
});

describe('車両の積層描画', () => {
  it.each(['taxi', 'truck'] as const)('%s のフォールバック車体、ルーフ、ドアを車種の寸法で作る', (category) => {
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
        i === 4 && category === 'taxi'
          ? new THREE.Color(0x1e293b)
          : new THREE.Color(colorHex).multiplyScalar(0.75 + i * 0.05);
      expect(layer.material.color.getHex()).toBe(color.getHex());
    }
    const [{ hingeX, length: doorLen, bottom, top }] = resolveVehicleDoors(VEHICLES[category]);
    const door = group.userData.driverDoor as THREE.Group;
    const panel = door.children[0] as THREE.Mesh<THREE.BoxGeometry, THREE.MeshLambertMaterial>;
    expect(door.position.toArray()).toEqual([
      hingeX,
      RENDER_LAYERS.VEHICLE.yOffset + (bottom + top) / 2,
      widthMeters * 0.5,
    ]);
    expect(door.visible).toBe(false);
    expect(panel.position.x).toBeCloseTo(-doorLen / 2);
    expect(panel.geometry.parameters).toMatchObject({ width: doorLen, height: top - bottom, depth: 0.12 });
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
    const { widthMeters, lengthMeters } = VEHICLES.taxi;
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
    const { widthMeters, lengthMeters } = VEHICLES.taxi;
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
    cars.syncVehicles(world, 0.25, 0, 0, false);
    const brake = mesh.userData.brakeLights as THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[];
    expect(old[0].parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(disposeMaterial).toHaveBeenCalledOnce();
    expect(brake.map((light) => light.visible)).toEqual([true, true]);
    expect(brake[0].material.color.getHex()).toBe(0xff1e42);
    expect(mesh.userData.stackMesh.material.map).toBe(textures.get(sedan));
    expect(mesh.userData.displaySize).toEqual({ lengthMeters: 5, widthMeters: 2, heightMeters: 1.6 });
    expect(cars.getVehicleDoorAngle(car.id)).toBeCloseTo(DOOR_MAX_RAD);
    car.braking = false;
    // 残り 0.22 秒を切ると、加速しながら閉まる
    car.doorTimer = 0.11;
    cars.syncVehicles(world, 0.11, 0, 0, false);
    expect(mesh.userData.brakeLights).toBe(brake);
    expect(brake.map((light) => light.visible)).toEqual([false, false]);
    expect(cars.getVehicleDoorAngle(car.id)).toBeCloseTo(DOOR_MAX_RAD * 0.875);
    car.doorTimer = 0;
    cars.syncVehicles(world, 0.11, 0, 0, false);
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
    const { lengthMeters, widthMeters } = VEHICLES.taxi;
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
    const { lengthMeters, widthMeters } = VEHICLES.taxi;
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
    const other = new StandardVehicle('taxi', 'car2', 3, 14, 12, 0);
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
    expect(scene.children).toHaveLength(5);
    const consist = scene.children.slice(1);
    const trainMesh = consist[0];
    expect(trainMesh.position.x).toBeCloseTo(20);
    expect(trainMesh.position.y).toBeCloseTo(3.4);
    expect(trainMesh.position.z).toBeCloseTo(25);
    expect(trainMesh.rotation.y).toBeCloseTo(-0.25);
    expect(consist[3].rotation.y).toBeCloseTo(-(0.25 + Math.PI));
    expect(trainMesh.userData.brakeLights).toEqual([]);
    expect(trainMesh.userData.driverDoor).toBeUndefined();
    cars.syncTrain(world, 1000, 1000, true);
    expect(consist.every((c) => !c.visible)).toBe(true);
    cars.syncTrain(world);
    expect(consist.every((c) => c.visible)).toBe(true);
    expect(scene.children).toHaveLength(5);
    train.active = false;
    cars.syncTrain(world);
    expect(consist.every((c) => !c.visible)).toBe(true);
  });
});

describe('車両の積層描画: 資源の構成と同期の境界', () => {
  /**
   * 指定 ID の車両メッシュを取り出す
   * @param cars 車両描画
   * @param id 車両 ID
   * @returns 車両グループ
   */
  const meshOf = (cars: VehicleStackVisuals, id: string) => cars.vehicleMeshes.get(id)!;

  it('タイヤ白煙の GPU インスタンスを、寿命・未使用の初期値・更新方式付きで用意する', () => {
    const { cars, scene } = makeScene();
    const geo = cars.smokeMesh.geometry;
    const origin = geo.getAttribute('aOrigin') as THREE.InstancedBufferAttribute;
    const timing = geo.getAttribute('aTiming') as THREE.InstancedBufferAttribute;
    expect(cars.smokeOrigins).toHaveLength(256 * 3);
    expect(timing.array).toHaveLength(256 * 2);
    expect([timing.array[0], timing.array[510]]).toEqual([-1, -1]);
    expect(timing.array[1]).toBeCloseTo(0.35);
    expect(timing.array[511]).toBeCloseTo(0.35);
    expect([origin.usage, timing.usage]).toEqual([THREE.DynamicDrawUsage, THREE.DynamicDrawUsage]);
    // 水平な円板（法線が真上）
    expect(geo.getAttribute('normal').getY(0)).toBeCloseTo(1);
    expect(cars.smokeMat.vertexShader).toContain('aTiming');
    expect(cars.smokeMat.defines).toEqual({ SMOKE_SHADING: '' });
    expect(cars.smokeMat).toMatchObject({ transparent: true, depthWrite: false });
    expect(cars.smokeMesh.frustumCulled).toBe(false);
    expect(cars.smokeMesh.parent?.parent).toBe(scene);
  });

  it('フォールバック車体・損傷マーカー・ドア・ブレーキランプを車両グループに付け、準備済みなら即座に昇格する', () => {
    const { cars, assets } = makeScene();
    const group = cars.createVehicleStack('taxi');
    const brakes = group.userData.brakeLights as THREE.Mesh<THREE.BoxGeometry>[];
    const parts = [group.userData.bodyGroup, group.userData.damageMarker, group.userData.driverDoor, ...brakes];
    expect(parts.map((part) => part.parent)).toEqual(parts.map(() => group));
    const tail = resolveVehicleLightLayout(undefined, VEHICLES.taxi, 0).tail;
    for (const [i, brake] of brakes.entries()) {
      expect(brake.visible).toBe(false);
      const { width, height, depth } = brake.geometry.parameters;
      expect([width, height, depth]).toEqual([tail[i].size.x, tail[i].size.y, tail[i].size.z]);
    }
    expect(group.userData.usingSpriteStack).toBeUndefined();
    assets.ready = true;
    expect(cars.createVehicleStack('taxi').userData.usingSpriteStack).toBe(true);
  });

  it('緊急車両の回転灯と路面照射を付け、昇格時は共有ジオメトリを残して古い灯火を破棄する', () => {
    const { cars, assets, world, car, textures } = makeScene();
    textures.set('vehicles/police', new THREE.Texture());
    world.vehicles.delete(car.id);
    const cop = new StandardVehicle('police', 'cop', 5, 10, 12, 0);
    world.vehicles.set(cop.id, cop);
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = meshOf(cars, cop.id);
    const sirens = mesh.userData.sirenLights as THREE.Mesh[];
    const wash = mesh.userData.sirenGroundWash as THREE.Mesh;
    expect(sirens.length).toBeGreaterThan(0);
    expect([...sirens, wash].map((m) => m.parent)).toEqual([...sirens, wash].map(() => mesh));
    // 消灯のまま初回だけ消灯状態を反映し、以後は書き換えない
    expect(mesh.userData.lastSirenActive).toBe(false);
    wash.visible = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(wash.visible).toBe(true);
    cop.sirenActive = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.userData.lastSirenActive).toBe(true);
    cop.sirenActive = false;
    wash.visible = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.userData.lastSirenActive).toBe(false);
    expect(wash.visible).toBe(false);

    const sharedDispose = vi.spyOn(wash.geometry, 'dispose');
    const sirenDispose = vi.spyOn(sirens[0].geometry, 'dispose');
    assets.ready = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(wash.parent).toBeNull();
    expect(sirens[0].parent).toBeNull();
    expect(sharedDispose).not.toHaveBeenCalled();
    expect(sirenDispose).toHaveBeenCalledOnce();
    expect(mesh.userData.sirenGroundWash).not.toBe(wash);
  });

  it('回転灯の無い車は回転灯の状態を持たない', () => {
    const { cars, world, car } = makeScene();
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(meshOf(cars, car.id).userData.lastSirenActive).toBeUndefined();
  });

  it('投影影の頂点・三角形分割と接地 AO を、浮いた車体の高さと向きに合わせて書き換える', () => {
    const { cars, world, car } = makeScene();
    setShadowSun({ dirX: 0.6, dirY: 0.8, lengthPerMeter: 2, strength: 0.5 });
    car.z = 5;
    car.angle = Math.PI / 6;
    cars.syncVehicles(world, 0, 0, 0, false);
    const shadow = cars.vehicleShadows.get(car.id)!;
    const pos = shadow.geometry.getAttribute('position') as THREE.BufferAttribute;
    const xs = new Float64Array(8);
    const ys = new Float64Array(8);
    const { lengthMeters, widthMeters, heightMeters } = VEHICLES.taxi;
    fillOrientedBoxShadowPositions(
      xs,
      ys,
      10,
      12,
      car.angle,
      lengthMeters,
      widthMeters,
      2,
      2 + heightMeters,
      getLiveSun(),
    );
    for (let i = 0; i < 8; i++) {
      expect(pos.getX(i)).toBeCloseTo(xs[i], 4);
      expect(pos.getZ(i)).toBeCloseTo(ys[i], 4);
    }
    expect(shadow.geometry.getAttribute('shadowH').count).toBe(8);
    expect(Array.from(shadow.geometry.getIndex()!.array)).toEqual([
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7,
    ]);
    expect(shadow.frustumCulled).toBe(false);
    const ao = shadow.userData.contactAo as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    const t = computeVehicleContactAoTransform(10, 12, car.angle, lengthMeters, widthMeters, 3);
    expect(ao.position.toArray()).toEqual([t.x, t.y, t.z]);
    expect(ao.rotation.y).toBeCloseTo(t.rotationY);
    expect(ao.scale.toArray()).toEqual([t.scaleX, 1, t.scaleZ]);
    expect(ao.frustumCulled).toBe(false);
    expect(ao.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1);
    const { data, width } = (ao.material.map as THREE.DataTexture).image as { data: Uint8Array; width: number };
    const r = Math.hypot(24.5 / width - 0.5, 16.5 / width - 0.5) * 2;
    expect(data[(16 * width + 24) * 4 + 3]).toBe(Math.round((1 - r * r) * 255));
    const version = pos.version;
    car.x += 1;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(pos.version).toBeGreaterThan(version);
  });

  it('姿勢（位置・高さ・向き・表示寸法）が変わったときだけ接地姿勢を求め直し、影の判定に車体の前後端を渡す', () => {
    const { cars, assets, world, car, ground, shade } = makeScene();
    const step = vi.spyOn(shade, 'stepVehicleShade');
    car.angle = Math.PI / 6;
    cars.syncVehicles(world, 0.1, 0, 0, false);
    const { lengthMeters } = VEHICLES.taxi;
    expect(step).toHaveBeenLastCalledWith(
      car.id,
      10,
      12,
      3,
      Math.cos(car.angle) * lengthMeters * 0.4,
      Math.sin(car.angle) * lengthMeters * 0.4,
      0.1,
    );
    /**
     * 1 回同期したときの地面の高さの問い合わせ回数
     * @returns 問い合わせ回数
     */
    const queries = () => {
      ground.mockClear();
      cars.syncVehicles(world, 0, 0, 0, false);
      return ground.mock.calls.length;
    };
    expect(queries()).toBe(0);
    car.y += 1;
    expect(queries()).toBeGreaterThan(0);
    car.z += 1;
    expect(queries()).toBeGreaterThan(0);
    car.angle += 0.1;
    expect(queries()).toBeGreaterThan(0);
    expect(queries()).toBe(0);
    assets.ready = true;
    expect(queries()).toBeGreaterThan(0);
    expect(queries()).toBe(0);
  });

  it('昇格後は焼損状態が変わったときだけテクスチャを差し替え、準備前に戻ったら差し替えない', () => {
    const { cars, assets, world, car, textures } = makeScene();
    assets.ready = true;
    const getTexture = vi.mocked(assets.getTexture);
    cars.syncVehicles(world, 0, 0, 0, false);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(getTexture.mock.calls.filter(([key]) => key === sedan)).toHaveLength(1);
    const material = meshOf(cars, car.id).userData.stackMesh.material as THREE.MeshLambertMaterial;
    // 黒焦げ差分がある車は爆発しても色を暗くしない（差分テクスチャが焦げを表す）
    car.exploded = true;
    const version = material.version;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.version).toBeGreaterThan(version);
    expect(material.color.getHex()).toBe(0xffffff);
    car.exploded = false;
    textures.delete(`${sedan}_burned`);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.color.getHex()).toBe(0xffffff);
    material.map = null;
    car.exploded = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.map).toBe(textures.get(sedan));
    textures.set(`${sedan}_burned`, new THREE.Texture());
    assets.ready = false;
    car.exploded = false;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.map).toBe(textures.get(sedan));
    assets.ready = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    car.exploded = true;
    assets.ready = false;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(material.map).toBe(textures.get(sedan));
  });

  it('凹みは損傷象限・耐久比（1/50 刻み）が変わったときだけ求め直す', () => {
    const { cars, assets, world, car, vfx, lights } = makeScene();
    assets.ready = true;
    car.damageMask = 1;
    car.hp = car.maxHp * 0.55;
    cars.syncVehicles(world, 0, 0, 0, false);
    const material = meshOf(cars, car.id).userData.stackMesh.material as THREE.MeshLambertMaterial;
    const dent = (material.userData.dentUniforms as VehicleDentUniforms).uDents.value[0];
    const computed = dent.w;
    dent.w = 999;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(dent.w).toBe(999);
    car.hp = car.maxHp * 0.2;
    new VehicleDamageVisuals(assets, vfx, lights, true).updateVehicleDamageVisuals(meshOf(cars, car.id), car, 0);
    expect(dent.w).toBeGreaterThan(computed);
    expect(dent.w).not.toBe(999);
  });

  it('煙と炎の発生間隔・炎の照明間隔は、ちょうど間隔に達したフレームで発生させる', () => {
    const { cars, world, car, vfx, lights } = makeScene();
    const smoke = vi.spyOn(vfx, 'spawnSmoke').mockImplementation(() => {});
    vi.spyOn(vfx, 'spawnTireSpark').mockImplementation(() => {});
    const fire = vi.spyOn(vfx, 'spawnVehicleFire').mockImplementation(() => {});
    const light = vi.spyOn(lights, 'spawnLight');
    car.hp = car.maxHp * 0.23;
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = meshOf(cars, car.id);
    smoke.mockClear();
    mesh.userData.vfxEmitAccum = 0;
    cars.syncVehicles(world, 0.08, 0, 0, false);
    expect(smoke).toHaveBeenCalledOnce();

    car.onFire = true;
    // 燃え始めの最初の炎で照明も点ける
    mesh.userData.vfxEmitAccum = 0;
    cars.syncVehicles(world, 0.04, 0, 0, false);
    expect(fire).toHaveBeenCalledOnce();
    expect(light).toHaveBeenCalledOnce();
    mesh.userData.vfxEmitAccum = 0;
    mesh.userData.fireLightAccum = 0;
    cars.syncVehicles(world, 0.08, 0, 0, false);
    expect(fire).toHaveBeenCalledTimes(2);
    expect(light).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 2; i++) cars.syncVehicles(world, 0.04, 0, 0, false);
    // 炎の発生回数を数え、3 回に 1 回だけ黒煙を伴わせる
    expect(mesh.userData.vfxSmokeCount).toBe(4);
    expect(fire.mock.calls.map((call) => call[4])).toEqual([true, false, false, true]);
  });

  it('経過時間が不正なフレームは火花の蓄積を壊さず、次のフレームから火花を出し続ける', () => {
    const { cars, world, car, vfx } = makeScene();
    vi.spyOn(vfx, 'spawnSmoke').mockImplementation(() => {});
    const spark = vi.spyOn(vfx, 'spawnTireSpark').mockImplementation(() => {});
    car.hp = car.maxHp * 0.23;
    car.vx = 3;
    cars.syncVehicles(world, Number.NaN, 0, 0, false);
    for (let i = 0; i < 10; i++) cars.syncVehicles(world, 0.1, 0, 0, false);
    expect(spark).toHaveBeenCalled();
  });

  it('ドアのタイマーが負でも閉じたまま', () => {
    const { cars, world, car } = makeScene();
    car.doorTimer = -0.1;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getVehicleDoorAngle(car.id)).toBe(0);
  });

  it('タイヤ煙は爆発車・非スリップ車では出さず、ちょうど 0.65m 動いたら出し、退場した車の位置を忘れる', () => {
    const { cars, world, car } = makeScene();
    car.x = 0;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(0);
    car.skidding = true;
    car.exploded = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(0);
    car.exploded = false;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(2);
    car.x = 0.65;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(4);
    world.vehicles.delete(car.id);
    cars.syncVehicles(world, 0, 0, 0, false);
    world.vehicles.set(car.id, car);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(6);
  });

  it('タイヤ煙は発生からの経過で寿命を判定し、寿命ちょうどで消える', () => {
    const { cars, world, car } = makeScene();
    car.skidding = true;
    cars.updateTireSmokes(0.3);
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(cars.getActiveSmokeCount()).toBe(2);
    const fresh = makeScene();
    fresh.car.skidding = true;
    fresh.cars.syncVehicles(fresh.world, 0, 0, 0, false);
    fresh.cars.updateTireSmokes(Math.fround(0.35));
    expect(fresh.cars.getActiveSmokeCount()).toBe(0);
  });

  it('列車は既定でカメラ範囲を問わず表示し、準備が整うとスプライトへ昇格する', () => {
    const { cars, assets, world, train, textures, scene } = makeScene();
    textures.set('vehicles/train', new THREE.Texture());
    train.active = true;
    train.x = 5000;
    world.map.railTracks = [
      {
        id: train.trackId || 'default',
        closed: false,
        points: [
          { x: 4900, y: 25, z: 3 },
          { x: 5100, y: 25, z: 3 },
        ],
      },
    ];
    cars.syncTrain(world);
    const trainMesh = scene.children[1];
    expect(trainMesh.visible).toBe(true);
    expect(trainMesh.userData.usingSpriteStack).toBeUndefined();
    assets.ready = true;
    cars.syncTrain(world);
    expect(trainMesh.userData.usingSpriteStack).toBe(true);
  });

  it('編成は進行方向の後ろへ 20.4m ずつ並び、線路の高さに合わせる。線路が無くなれば隠す', () => {
    const { cars, world, train, scene } = makeScene();
    train.active = true;
    train.x = 100;
    train.y = 25;
    train.waypointIndex = 1;
    train.direction = 1;
    train.elevationZ = 5;
    const points = [0, 200].map((x) => ({ x, y: 25, z: 7 }));
    world.map.railTracks = [{ id: train.trackId || 'default', closed: false, points }];
    cars.syncTrain(world);
    const consist = scene.children.slice(1, 5);
    consist.forEach((c, i) => {
      expect(c.position.x).toBeCloseTo(100 - i * 20.4, 6);
      expect(c.position.y).toBeCloseTo(7.4, 6);
      expect(c.visible).toBe(true);
    });
    world.map.railTracks = [];
    cars.syncTrain(world);
    expect(consist.map((c) => c.visible)).toEqual([false, false, false, false]);
  });

  it('車体の傾きだけが変わっても姿勢を更新し、揺れは車体の向きに合わせて横へずらし少し向きを変える', () => {
    const { cars, world, car } = makeScene();
    car.angle = 0.6;
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = meshOf(cars, car.id);
    const roll = mesh.rotation.x;
    car.leanAngle = 0.2;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.rotation.x).toBeCloseTo(roll + 0.2, 6);
    car.bodySway = 0.1;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(mesh.position.x).toBeCloseTo(10 - Math.sin(0.6) * 0.1, 6);
    expect(mesh.position.z).toBeCloseTo(12 + Math.cos(0.6) * 0.1, 6);
    expect(mesh.rotation.y).toBeCloseTo(-0.6 - 0.1 * 0.35, 6);
  });

  it('運転席だけを開けたら、ほかの扉は作らない', () => {
    const { cars, world, car } = makeScene();
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = meshOf(cars, car.id);
    car.openDoors = 1;
    car.doorTimer = 1;
    cars.syncVehicles(world, 0.25, 0, 0, false);
    expect(mesh.userData.driverDoor.visible).toBe(true);
    expect(Object.keys(mesh.userData.extraDoors ?? {})).toEqual([]);
    car.openDoors = 2;
    car.doorTimer = 0;
    cars.syncVehicles(world, 5, 0, 0, false);
    car.doorTimer = 1;
    cars.syncVehicles(world, 0.25, 0, 0, false);
    expect(Object.keys(mesh.userData.extraDoors)).toEqual(['1']);
    expect(mesh.userData.extraDoors[1].parent).toBe(mesh);
  });

  it('扉の無い乗り物は、扉のタイマーが動いても開閉しない', () => {
    const { cars, world } = makeScene();
    const kick = new StandardVehicle('kickboard', 'kick', 3, 10, 12, 0);
    kick.doorTimer = 1;
    world.vehicles.set(kick.id, kick);
    cars.syncVehicles(world, 0, 0, 0, false);
    const mesh = meshOf(cars, kick.id);
    mesh.userData.driverDoor ??= new THREE.Group();
    cars.syncVehicles(world, 0.25, 0, 0, false);
    expect(mesh.userData.doorRatio).toBeUndefined();
  });

  it('爆発しただけでも凹みを求め直す', () => {
    const { cars, assets, world, car } = makeScene();
    assets.ready = true;
    car.damageMask = 1;
    cars.syncVehicles(world, 0, 0, 0, false);
    const material = meshOf(cars, car.id).userData.stackMesh.material as THREE.MeshLambertMaterial;
    const dent = (material.userData.dentUniforms as VehicleDentUniforms).uDents.value[0];
    dent.w = 999;
    car.exploded = true;
    cars.syncVehicles(world, 0, 0, 0, false);
    expect(dent.w).not.toBe(999);
  });
});

describe('車両の積層描画: 戦車の砲塔', () => {
  const TURRET = 'vehicles/tank_turret';

  /**
   * 戦車を 1 台置いて描画する
   * @returns シーンと戦車、砲塔の部品
   */
  function makeTank() {
    const s = makeScene();
    for (const key of ['vehicles/tank', TURRET, `${TURRET}_burned`]) s.textures.set(key, new THREE.Texture());
    s.assets.ready = true;
    const tank = new StandardVehicle('tank', 'tank', 3, 10, 12, 0.3);
    tank.turretAngle = 1;
    s.world.vehicles.set(tank.id, tank);
    /** 描画を 1 回同期する */
    const sync = (): void => {
      s.cars.syncVehicles(s.world, 0, 0, 0, false);
    };
    sync();
    const mesh = s.cars.vehicleMeshes.get(tank.id)!;
    const pivot = mesh.userData.turretPivot as THREE.Group;
    const turret = pivot.userData.turretMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    const hull = mesh.userData.stackMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    return { ...s, tank, sync, mesh, pivot, turret, hull };
  }

  it('車体の旋回軸に載せ、車体の 1 つ手前に描き、砲塔の向きだけ車体から回す', () => {
    const { mesh, pivot, turret, tank, sync } = makeTank();
    expect(pivot.parent).toBe(mesh);
    expect(pivot.position.toArray()).toEqual([-0.4, 0, 0]);
    expect(turret.parent?.parent).toBe(pivot);
    expect(turret.parent?.position.toArray()).toEqual([1.8, 0, 0]);
    expect(turret.renderOrder).toBe(RENDER_LAYERS.VEHICLE.renderOrder + 1);
    expect(pivot.rotation.y).toBeCloseTo(-0.7, 9);
    tank.turretAngle = -0.2;
    sync();
    expect(pivot.rotation.y).toBeCloseTo(0.5, 9);
  });

  it('煤と凹みは車体と同じ損傷から求め、爆発すると焦げた砲塔に替えて色も暗くする', () => {
    const { turret, hull, tank, sync, textures } = makeTank();
    const uniforms = turret.material.userData.dentUniforms as VehicleDentUniforms;
    const hullUniforms = hull.material.userData.dentUniforms as VehicleDentUniforms;
    expect(uniforms.uSoot.value).toBe(0);
    expect(uniforms.uSootSeed.value).toEqual(hullUniforms.uSootSeed.value);
    expect(uniforms.uSootSeed.value.length()).toBeGreaterThan(0);
    expect(turret.material.customProgramCacheKey()).toBe('vehicle-dent-soot');
    expect(turret.material.map).toBe(textures.get(TURRET));
    tank.damageMask = 1;
    tank.hp = tank.maxHp * 0.1;
    sync();
    expect(uniforms.uSoot.value).toBeGreaterThan(0);
    expect(uniforms.uSoot.value).toBe(hullUniforms.uSoot.value);
    const version = turret.material.version;
    tank.exploded = true;
    sync();
    expect(turret.material.map).toBe(textures.get(`${TURRET}_burned`));
    expect(turret.material.version).toBeGreaterThan(version);
    expect(turret.material.color.getHex()).toBe(hull.material.color.getHex());
    expect(turret.material.color.getHex()).not.toBe(0xffffff);
  });

  it('焦げた砲塔の画像が無ければ、普段の画像のまま使う', () => {
    const { turret, tank, sync, textures } = makeTank();
    textures.delete(`${TURRET}_burned`);
    turret.material.map = null;
    tank.exploded = true;
    sync();
    expect(turret.material.map).toBe(textures.get(TURRET));
  });
});
