import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOOR_MAX_RAD } from '../../../src/domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import type { VehicleDentUniforms } from '../../../src/game-app/engine/vfx/VehicleDentVfx';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { StandardVehicle } from '../../../src/game-app/game/VehicleActor';
import { setShadowSun } from '../../../src/map/lighting/SunShadow';
import { TileType } from '../../../src/map/MapData';
import { RENDER_LAYERS } from '../../../src/shared/LightingShadowSystem';
import { makeScene, sedan, sun } from '../../helpers/rendering/rendererStackFixture';

afterEach(() => {
  vi.restoreAllMocks();
  setShadowSun(sun);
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
