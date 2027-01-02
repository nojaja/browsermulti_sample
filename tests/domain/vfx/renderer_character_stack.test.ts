import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOOR_MAX_RAD } from '../../../src/domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import { isBeingDraggedOut } from '../../../src/game-app/game/BoardingState';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { beginEjected, stepBoarding } from '../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { setShadowSun } from '../../../src/map/lighting/SunShadow';
import { RENDER_LAYERS } from '../../../src/shared/LightingShadowSystem';
import { base, makeScene, sun } from '../../helpers/rendering/rendererStackFixture';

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
