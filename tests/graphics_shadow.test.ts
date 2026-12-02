import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateCityMap, TileType } from '../src/map/MapData';
import { WorldState } from '../src/game/WorldState';
import { ChunkRenderer } from '../src/engine/ChunkRenderer';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import {
  RENDER_LAYERS,
  computeBuildingLidShading,
  computeDropShadowOffset,
  quantizeLightBand,
  isLightOccludedByBuilding,
  getTimeOfDayPalette,
} from '../src/engine/LightingShadowSystem';

describe('topdown_25d_graphics_shadow_occlusion_spec.md 準拠', () => {
  it('描画パス順序と深度オフセットが Zファイティング防止規約を満たしている', () => {
    expect(RENDER_LAYERS.TERRAIN.yOffset).toBe(0);
    expect(RENDER_LAYERS.DECAL.yOffset).toBeGreaterThan(RENDER_LAYERS.TERRAIN.yOffset);
    expect(RENDER_LAYERS.SHADOW.yOffset).toBeGreaterThan(RENDER_LAYERS.DECAL.yOffset);
    expect(RENDER_LAYERS.VEHICLE.yOffset).toBeGreaterThan(RENDER_LAYERS.SHADOW.yOffset);
    expect(RENDER_LAYERS.PED.yOffset).toBeGreaterThan(RENDER_LAYERS.VEHICLE.yOffset);

    expect(RENDER_LAYERS.DECAL.renderOrder).toBeLessThan(RENDER_LAYERS.SHADOW.renderOrder);
    expect(RENDER_LAYERS.SHADOW.renderOrder).toBeLessThan(RENDER_LAYERS.VEHICLE.renderOrder);
    expect(RENDER_LAYERS.XRAY.renderOrder).toBeGreaterThan(RENDER_LAYERS.VEHICLE.renderOrder);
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

    expect(jumpShadow.x).toBeGreaterThan(groundShadow.x);
    expect(jumpShadow.y).toBeGreaterThan(groundShadow.y);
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

    // decals, hazardGroup, projectileGroup, explosionGroup, xrayMesh, vehicleGroup, vehicleShadow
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
    const shadowForward = new THREE.Vector3(1, 0, 0).applyQuaternion(
      shadowMesh!.getWorldQuaternion(new THREE.Quaternion()),
    );

    // 車体は地面の傾きに合わせて傾くことがあるため、水平面での向きで比べる
    const vehicleHeading = new THREE.Vector3(vehicleForward.x, 0, vehicleForward.z).normalize();
    expect(vehicleHeading.x).toBeCloseTo(Math.cos(angle), 4);
    expect(vehicleHeading.z).toBeCloseTo(Math.sin(angle), 4);

    // 影の長手方向も車両実態と同じ向きであること
    expect(shadowForward.x).toBeCloseTo(vehicleHeading.x, 4);
    expect(shadowForward.y).toBeCloseTo(0, 4);
    expect(shadowForward.z).toBeCloseTo(vehicleHeading.z, 4);

    // 影の法線（ローカル +Z 軸）が上向き (+Y) であること
    const shadowNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(
      shadowMesh!.getWorldQuaternion(new THREE.Quaternion()),
    );
    expect(shadowNormal.y).toBeCloseTo(1, 4);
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
    sprite.sync(world, 1 / 60, 'p1');

    const vehGroup = sprite.group.children.find((c) => Boolean(c.userData.headlights));
    expect(vehGroup).toBeDefined();
    // 光条は前照灯ごとに 1 本
    const headlightCones = vehGroup!.userData.headlights as THREE.Mesh[];
    expect(headlightCones.length).toBeGreaterThan(0);
    expect(headlightCones.every((c) => c.visible)).toBe(true);

    // night -> noon へ戻すとヘッドライトが即時消灯する
    sprite.setTimeOfDay('noon');
    chunk.setTimeOfDay('noon');
    sprite.sync(world, 1 / 60, 'p1');
    expect(headlightCones.every((c) => !c.visible)).toBe(true);
  });
});
