import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fillOrientedBoxShadowPositions } from '../../../../src/domain/placement/projectedShadow';
import { resolveVehicleLightLayout } from '../../../../src/game-app/engine/lighting/VehicleLights';
import { VehicleDamageVisuals } from '../../../../src/game-app/engine/sprite/VehicleDamageVisuals';
import { VehicleStackVisuals } from '../../../../src/game-app/engine/sprite/VehicleStackVisuals';
import type { VehicleDentUniforms } from '../../../../src/game-app/engine/vfx/VehicleDentVfx';
import { VEHICLES } from '../../../../src/game-app/game/constants';
import { StandardVehicle } from '../../../../src/game-app/game/VehicleActor';
import { getLiveSun, setShadowSun } from '../../../../src/map/lighting/SunShadow';
import { computeVehicleContactAoTransform, RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';
import { makeScene, sedan, sun } from '../../../helpers/rendering/rendererStackFixture';

afterEach(() => {
  vi.restoreAllMocks();
  setShadowSun(sun);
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
