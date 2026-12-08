import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEADLIGHT_MODE_LOOK } from '../domain/vfx/vehicleHeadlights';
import { ChunkRenderer } from '../src/engine/ChunkRenderer';
import { HEADLIGHT_FAN_RADIUS } from '../src/engine/FanGlare';
import {
  computeBuildingLidShading,
  computeDropShadowOffset,
  getTimeOfDayPalette,
  isLightOccludedByBuilding,
  quantizeLightBand,
  RENDER_LAYERS,
} from '../src/engine/LightingShadowSystem';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import { VEHICLES } from '../src/game/constants';
import { WorldState } from '../src/game/WorldState';
import { generateCityMap, TileType } from '../src/map/MapData';

describe('topdown_25d_graphics_shadow_occlusion_spec.md 準拠', () => {
  it('描画パス順序と深度オフセットが Zファイティング防止規約を満たしている', () => {
    expect(RENDER_LAYERS.TERRAIN.yOffset).toBe(0);
    expect(RENDER_LAYERS.DECAL.yOffset).toBeGreaterThan(RENDER_LAYERS.TERRAIN.yOffset);
    expect(RENDER_LAYERS.SHADOW.yOffset).toBeGreaterThan(RENDER_LAYERS.DECAL.yOffset);
    expect(RENDER_LAYERS.VEHICLE.yOffset).toBeGreaterThan(RENDER_LAYERS.SHADOW.yOffset);
    expect(RENDER_LAYERS.PED.yOffset).toBeGreaterThan(RENDER_LAYERS.VEHICLE.yOffset);

    expect(RENDER_LAYERS.DECAL.renderOrder).toBeLessThan(RENDER_LAYERS.SHADOW.renderOrder);
    expect(RENDER_LAYERS.SHADOW.renderOrder).toBeLessThan(RENDER_LAYERS.VEHICLE.renderOrder);
  });

  it('LID Shading は太陽方向の建物によって 0〜3 の 4段階陰影レベルをベイクする', () => {
    const map = generateCityMap('shibuya');
    const lidLevels = computeBuildingLidShading(map, { x: 1, y: 1 });
    expect(lidLevels).toHaveLength(map.width * map.height);

    let hasSunlit = false;
    let hasShaded = false;
    for (let i = 0; i < lidLevels.length; i++) {
      expect(lidLevels[i]).toBeGreaterThanOrEqual(0);
      expect(lidLevels[i]).toBeLessThanOrEqual(3);
      if (map.tiles[i] === TileType.ROAD) {
        if (lidLevels[i] === 0) hasSunlit = true;
        if (lidLevels[i] > 0) hasShaded = true;
      }
    }
    expect(hasSunlit).toBe(true);
    expect(hasShaded).toBe(true);
  });

  it('動的ドロップシャドウは滞空高度 Δh に比例してオフセットが増加する', () => {
    const groundShadow = computeDropShadowOffset(10, 20, 0, 0);
    const jumpShadow = computeDropShadowOffset(10, 20, 4, 0);

    // 既定の太陽方向は投影影と同じ（北西 = −X, −Y へずれる）
    expect(jumpShadow.x).toBeLessThan(groundShadow.x);
    expect(jumpShadow.y).toBeLessThan(groundShadow.y);
    expect(jumpShadow.groundY).toBeCloseTo(RENDER_LAYERS.SHADOW.yOffset, 4);
  });

  it('光の距離減衰は 6 段階のバンド量子化を適用する', () => {
    expect(quantizeLightBand(0)).toBe(0);
    expect(quantizeLightBand(1)).toBe(1);
    const mid = quantizeLightBand(0.5);
    expect(mid * 6).toBeCloseTo(Math.round(mid * 6), 5);
  });

  it('2D 壁遮蔽レイキャストはビルタイルを挟むと遮蔽 (true) を返す', () => {
    const map = generateCityMap('shibuya');
    // ビルタイルの座標を1つ見つける
    const bIdx = Array.from(map.tiles).indexOf(TileType.BUILDING);
    const bx = ((bIdx % map.width) + 0.5) * map.tileSize;
    const by = (Math.floor(bIdx / map.width) + 0.5) * map.tileSize;

    // ビルの両側
    const occluded = isLightOccludedByBuilding(map, bx - map.tileSize, by, bx + map.tileSize, by);
    expect(occluded).toBe(true);

    // 同一タイル内の短距離
    const clear = isLightOccludedByBuilding(map, 20, 20, 21, 20);
    expect(clear).toBe(false);
  });

  it('時間帯 LUT パレット (noon / dusk / night) が定義されている', () => {
    const noon = getTimeOfDayPalette('noon');
    const dusk = getTimeOfDayPalette('dusk');
    const night = getTimeOfDayPalette('night');

    expect(noon.ambientIntensity).toBeGreaterThan(dusk.ambientIntensity);
    expect(dusk.ambientIntensity).toBeGreaterThan(night.ambientIntensity);
    expect(noon.ambientIntensity + noon.sunIntensity).toBeGreaterThanOrEqual(Math.PI);
    expect(noon.environmentIntensity).toBeGreaterThan(dusk.environmentIntensity);
    expect(dusk.environmentIntensity).toBeGreaterThan(night.environmentIntensity);
    expect(noon.groundHex).toBeGreaterThan(0);
    expect(noon.fogNear).toBeGreaterThan(0);
    expect(noon.fogFar).toBeGreaterThan(noon.fogNear);
    expect(dusk.fogFar).toBeGreaterThan(dusk.fogNear);
    expect(night.fogFar).toBeGreaterThan(night.fogNear);
    expect(night.enableHeadlights).toBe(true);
    expect(noon.enableHeadlights).toBe(false);
  });

  it('車両の実態と接地影のワールド空間での回転方向が一致している', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    const angle = Math.PI / 3; // 60度（sin/cos ともに非ゼロかつ符号確認可能）
    const car = world.spawnVehicle('sports', 100, 100, angle);
    car.z = 1.0;

    const renderer = new SpriteStackRenderer('noon');
    renderer.sync(world, 1 / 60);
    renderer.group.updateMatrixWorld(true);

    // decals, hazardGroup, projectileGroup, explosionGroup, vehicleGroup, vehicleShadow
    const vehicleMesh = renderer.group.children.find(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder,
    );
    const shadowMesh = renderer.group.children.find(
      (c) => c instanceof THREE.Mesh && c.renderOrder === RENDER_LAYERS.SHADOW.renderOrder,
    );

    expect(vehicleMesh).toBeDefined();
    expect(shadowMesh).toBeDefined();

    // ローカル +X 軸（車体の長手・進行方向）のワールド空間ベクトルを比較
    const vehicleForward = new THREE.Vector3(1, 0, 0).applyQuaternion(
      vehicleMesh!.getWorldQuaternion(new THREE.Quaternion()),
    );
    // 車体は地面の傾きに合わせて傾くことがあるため、水平面での向きで比べる
    const vehicleHeading = new THREE.Vector3(vehicleForward.x, 0, vehicleForward.z).normalize();
    expect(vehicleHeading.x).toBeCloseTo(Math.cos(angle), 4);
    expect(vehicleHeading.z).toBeCloseTo(Math.sin(angle), 4);

    // 影はワールド座標の投影シャドウ（車体の下端・上端の高さでずらした矩形の凸包。shadow_sfx_and_casual_controls_spec §1.2）
    // 車体の向きに沿って車長以上、横方向に車幅以上に広がり、地面に水平に貼られている
    const pos = (shadowMesh as THREE.Mesh).geometry.getAttribute('position');
    const along: number[] = [];
    const across: number[] = [];
    const ys = new Set<number>();
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - car.x;
      const dz = pos.getZ(i) - car.y;
      along.push(dx * vehicleHeading.x + dz * vehicleHeading.z);
      across.push(-dx * vehicleHeading.z + dz * vehicleHeading.x);
      ys.add(Number(pos.getY(i).toFixed(6)));
    }
    const spec = VEHICLES.sports;
    expect(Math.max(...along) - Math.min(...along)).toBeGreaterThanOrEqual(spec.lengthMeters * 0.99);
    expect(Math.max(...across) - Math.min(...across)).toBeGreaterThanOrEqual(spec.widthMeters * 0.99);
    expect(ys.size).toBe(1);
  });

  it('ChunkRenderer と SpriteStackRenderer は setTimeOfDay で時間帯ライティングを即時切替できる', () => {
    const map = generateCityMap('shibuya');
    const chunk = new ChunkRenderer(map, 'noon');
    const sprite = new SpriteStackRenderer('noon');

    // noon -> night へ即時切替
    chunk.setTimeOfDay('night');
    sprite.setTimeOfDay('night');

    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.throttleActive = true;
    // ヘッドライトは時刻と乗車で点灯状態を決める（visual_update_daytime_tokyo_spec §10.4）
    sprite.setDayHours(21);
    sprite.sync(world, 1 / 60, 'p1');

    const vehGroup = sprite.group.children.find((c) => Boolean(c.userData.headlights));
    expect(vehGroup).toBeDefined();
    // 前照灯ごとに 1 つの発光（ロービーム）
    const lenses = vehGroup!.userData.headlights as THREE.Mesh[];
    /**
     * 発光の不透明度
     * @param m 発光
     * @returns 不透明度
     */
    const opacity = (m: THREE.Mesh) => (m.material as THREE.MeshBasicMaterial).opacity;
    expect(lenses.length).toBeGreaterThan(0);
    expect(lenses.every((c) => c.visible && opacity(c) === HEADLIGHT_MODE_LOOK.low.lens)).toBe(true);

    // 昼はスモール（弱い発光）、運転者がいなければ消灯する
    sprite.setTimeOfDay('noon');
    chunk.setTimeOfDay('noon');
    sprite.setDayHours(12);
    sprite.sync(world, 1 / 60, 'p1');
    expect(lenses.every((c) => c.visible && opacity(c) === HEADLIGHT_MODE_LOOK.small.lens)).toBe(true);
    car.driverId = null;
    sprite.sync(world, 1 / 60, 'p1');
    expect(lenses.every((c) => !c.visible)).toBe(true);
    // 丸い円板（球体に見える）ではなく、前方へ開く扇状のグレア（§10.4）
    expect(lenses[0]!.geometry).not.toBeInstanceOf(THREE.CircleGeometry);
    expect(lenses[0]!.geometry.getAttribute('color')).toBeDefined();
    lenses[0]!.geometry.computeBoundingSphere();
    expect(lenses[0]!.geometry.boundingSphere!.radius).toBeLessThanOrEqual(HEADLIGHT_FAN_RADIUS + 1e-6);
  });

  it('パトカーは赤色のパトランプ光芒・点滅グレアを持つ', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const cop = world.spawnVehicle('police', p1.x + 8, p1.y, 0);
    cop.sirenActive = true;

    const sprite = new SpriteStackRenderer('night');
    sprite.sync(world, 1 / 60, 'p1');

    const copGroup = sprite.group.children.find((c) => {
      const sirens = c.userData.sirenLights as THREE.Mesh[] | undefined;
      return Boolean(sirens && sirens.length >= 1);
    });
    expect(copGroup).toBeDefined();
    const sirens = copGroup!.userData.sirenLights as THREE.Mesh[];
    const beam = sirens[0]!.userData.beam as THREE.Object3D;
    expect(beam).toBeDefined();
    // 光は路面の板（ヘッドライトと同じ作り方。env_water_grass_and_emergency_vfx_spec §5.3）
    const pool = beam.userData.pool as THREE.Mesh;
    expect((pool.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xff1a1a);
    expect(beam.children.length).toBeGreaterThanOrEqual(1);
  });
});
