import * as THREE from 'three';
import { vi } from 'vitest';
import { DynamicLightPool } from '../../../src/game-app/engine/lighting/DynamicLightPool';
import { ActorShadeTracker } from '../../../src/game-app/engine/sprite/ActorShadeTracker';
import { CharacterStackVisuals } from '../../../src/game-app/engine/sprite/CharacterStackVisuals';
import { StackGeometryCache } from '../../../src/game-app/engine/sprite/RendererTypes';
import { SpriteStackAssets } from '../../../src/game-app/engine/sprite/SpriteStackAssets';
import { VehicleStackVisuals } from '../../../src/game-app/engine/sprite/VehicleStackVisuals';
import { CombatVfxPool } from '../../../src/game-app/engine/vfx/CombatVfxPool';
import { SkidMarkSystem } from '../../../src/game-app/engine/vfx/SkidMarkSystem';
import { NpcPedestrianActor, PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { RailVehicle, StandardVehicle } from '../../../src/game-app/game/VehicleActor';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { getLiveSun } from '../../../src/map/lighting/SunShadow';
import { TileType } from '../../../src/map/MapData';

export const sun = { ...getLiveSun() };

export const base = 'characters/player';

export const sedan = 'vehicles/taxi';

/**
 * 実際のメッシュ生成と入出力を、平坦な少数アクターのワールドで検証する。
 * @returns 描画クラスと同期用のワールド状態
 */
export function makeScene() {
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
