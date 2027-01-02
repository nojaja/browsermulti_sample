import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getEngineSoundProfile, getHornSoundProfile } from '../../../src/game-app/engine/audio/AudioEngine';
import { listVehicleVariantTextures } from '../../../src/game-app/engine/sprite/SpriteStackAssets';
import { VEHICLES } from '../../../src/game-app/game/constants';
import type { VehicleCategory } from '../../../src/game-app/game/GameTypes';
import { applyInterpolatedSnapshot } from '../../../src/game-app/net/GuestSnapshot';
import { buildHostSnapshotEntities } from '../../../src/game-app/net/HostSnapshot';
import type { MapZone } from '../../../src/map/MapData';
import { createShibuyaTestWorld } from '../../helpers/world/testMapProject';

const ROOT = process.cwd();
const ATLAS_META_PATH = path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json');
const NEW_VEHICLES = ['adtruck', 'kei_truck', 'postvan'] as const;
const ADDED_VEHICLES = [
  'ae86',
  'retro_coupe',
  'ev_delivery_truck',
  'luxury_minivan',
  'proto_bike',
  'van',
  'crossover_suv',
  'hatchback',
] as const;
const PROVIDED_WITH_DIMS = [
  'adtruck',
  'ambulance',
  'bus',
  'compact',
  'kei_truck',
  'postvan',
  'ae86',
  'retro_coupe',
  'sports',
  'ev_delivery_truck',
  'luxury_minivan',
  'proto_bike',
  'van',
  'crossover_suv',
  'hatchback',
] as const;

describe('リソース作成チーム提供の新車種 (宣伝トラック・軽トラック・郵便配達バン)', () => {
  it.each([
    ['adtruck', '宣伝トラック', 28, 21, 2, 400, 2.4, 1.2, 0.35],
    ['kei_truck', '軽トラック', 31, 24, 3.4, 200, 0.8, 2.2, 0.65],
    ['postvan', '郵便配達バン', 31, 24, 2.2, 360, 1.8, 1.6, 0.4],
  ] as const)(
    '%s (%s) は規定の走行パラメータで定義される',
    (id, name, maxSpeed, accel, turnRate, maxHp, massRatio, brakeFriction, handbrakeSlide) => {
      const spec = VEHICLES[id as VehicleCategory];
      expect(spec.name).toBe(name);
      expect(spec.category).toBe(id);
      expect(spec.maxSpeed).toBe(maxSpeed);
      expect(spec.accel).toBe(accel);
      expect(spec.turnRate).toBe(turnRate);
      expect(spec.maxHp).toBe(maxHp);
      expect(spec.massRatio).toBe(massRatio);
      expect(spec.brakeFriction).toBe(brakeFriction);
      expect(spec.handbrakeSlide).toBe(handbrakeSlide);
    },
  );

  it.each(PROVIDED_WITH_DIMS)('%s の物理寸法は提供された 4面図の寸法 (1px = 0.1m) に合わせる', (id) => {
    const meta = JSON.parse(fs.readFileSync(ATLAS_META_PATH, 'utf8')).assets[`vehicles/${id}`];
    const spec = VEHICLES[id as VehicleCategory];
    expect(spec.widthMeters).toBeCloseTo(meta.sliceW / 10, 6);
    expect(spec.lengthMeters).toBeCloseTo(meta.sliceH / 10, 6);
    expect(spec.heightMeters).toBeCloseTo(meta.sliceCount / 10, 6);
  });

  it('エンジン音・クラクションは車種仕様の系統に一致する', () => {
    expect(getEngineSoundProfile('adtruck')).toBe('truck');
    expect(getHornSoundProfile('adtruck')).toBe('truck');
    expect(getEngineSoundProfile('kei_truck')).toBe('kei');
    expect(getHornSoundProfile('kei_truck')).toBe('car');
    expect(getEngineSoundProfile('postvan')).toBe('sedan');
    expect(getHornSoundProfile('postvan')).toBe('car');
  });

  it('一般車両の交通スポーン候補に含まれる', () => {
    const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const zone = {
      good_car_ratio: 0,
      bad_car_ratio: 1000,
      police_car_ratio: 0,
      hansya_car_ratio: 0,
    } as unknown as MapZone;
    const picked = new Set<VehicleCategory>();
    for (let i = 0; i < 1000; i++) picked.add(world.npcManager.pickCategoryForZone(zone, i / 1000));
    for (const id of NEW_VEHICLES) expect(picked.has(id as VehicleCategory)).toBe(true);
  });

  it.each([...NEW_VEHICLES, ...ADDED_VEHICLES])('%s の車種はマルチプレイのスナップショットで正しく同期される', (id) => {
    const host = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const guest = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    host.vehicles.clear();
    guest.vehicles.clear();
    host.spawnVehicle(id as VehicleCategory, 80, 80, 0);
    applyInterpolatedSnapshot(guest, buildHostSnapshotEntities(host));
    expect([...guest.vehicles.values()].map((v) => v.category)).toEqual([id]);
  });
});

describe('車両の破損・黒焦げ差分テクスチャは atlas メタから決める (車種の固定リストを持たない)', () => {
  it('全車種の黒焦げ差分だけを読み込み、破損差分は読み込まない (§8.4 で廃止)', () => {
    const jobs = listVehicleVariantTextures({
      'vehicles/adtruck': { path: 'a', category: 'vehicle', sliceW: 1, sliceH: 1, sliceCount: 1 },
      'vehicles/postvan': { path: 'b', category: 'vehicle', sliceW: 1, sliceH: 1, sliceCount: 1 },
      'items/pickup_health': { path: 'c', category: 'item', sliceW: 1, sliceH: 1, sliceCount: 1 },
    });
    expect(jobs).toEqual([
      { key: 'vehicles/adtruck_burned', url: './assets/vehicles/adtruck_burned_slices.png' },
      { key: 'vehicles/postvan_burned', url: './assets/vehicles/postvan_burned_slices.png' },
    ]);
  });

  it('生成した atlas メタに hasDamaged は無く、破損差分の画像も生成されていない', () => {
    const assets = JSON.parse(fs.readFileSync(ATLAS_META_PATH, 'utf8')).assets;
    for (const [key, entry] of Object.entries<{ hasDamaged?: boolean }>(assets)) {
      if (!key.startsWith('vehicles/')) continue;
      const id = key.slice('vehicles/'.length);
      expect(entry.hasDamaged, id).toBeUndefined();
      expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${id}_damaged_slices.png`)), id).toBe(
        false,
      );
    }
  });

  it('追加3車種 (ae86・ev_delivery_truck・luxury_minivan) は音響と交通スポーン区分が正しく分類される', () => {
    expect(getEngineSoundProfile('ae86')).toBe('sports');
    expect(getHornSoundProfile('ae86')).toBe('car');
    expect(getEngineSoundProfile('ev_delivery_truck')).toBe('ev');
    expect(getHornSoundProfile('ev_delivery_truck')).toBe('car');
    expect(getEngineSoundProfile('luxury_minivan')).toBe('sedan');
    expect(getHornSoundProfile('luxury_minivan')).toBe('car');

    const world = createShibuyaTestWorld({ targetValue: 0, timeLimitSec: 0 });
    const goodZone = {
      good_car_ratio: 1000,
      bad_car_ratio: 0,
      police_car_ratio: 0,
      hansya_car_ratio: 0,
    } as unknown as MapZone;
    const goodPicked = new Set<VehicleCategory>();
    for (let i = 0; i < 300; i++) goodPicked.add(world.npcManager.pickCategoryForZone(goodZone, i / 300));
    expect(goodPicked.has('ae86')).toBe(true);

    const badZone = {
      good_car_ratio: 0,
      bad_car_ratio: 1000,
      police_car_ratio: 0,
      hansya_car_ratio: 0,
    } as unknown as MapZone;
    const badPicked = new Set<VehicleCategory>();
    for (let i = 0; i < 300; i++) badPicked.add(world.npcManager.pickCategoryForZone(badZone, i / 300));
    expect(badPicked.has('ev_delivery_truck')).toBe(true);
    expect(badPicked.has('luxury_minivan')).toBe(true);
    expect(badPicked.has('van')).toBe(true);
    expect(badPicked.has('crossover_suv')).toBe(true);
    expect(badPicked.has('hatchback')).toBe(true);
    expect(goodPicked.has('proto_bike')).toBe(true);
    expect(goodPicked.has('retro_coupe')).toBe(true);
  });

  it('カラーバリエーションを持つ更新・新規車種 (sports・kickboard・van・compact・crossover_suv・hatchback) は規定のパレット列数で出力される', () => {
    const assets = JSON.parse(fs.readFileSync(ATLAS_META_PATH, 'utf8')).assets;
    expect(assets['vehicles/sports']?.paletteColumns).toBe(2);
    expect(assets['vehicles/kickboard']?.paletteColumns).toBe(3);
    expect(assets['vehicles/van']?.paletteColumns).toBe(4);
    expect(assets['vehicles/compact']?.paletteColumns).toBe(5);
    expect(assets['vehicles/crossover_suv']?.paletteColumns).toBe(5);
    expect(assets['vehicles/hatchback']?.paletteColumns).toBe(5);
    expect(getEngineSoundProfile('retro_coupe')).toBe('sports');
    expect(getHornSoundProfile('retro_coupe')).toBe('car');
    expect(getEngineSoundProfile('proto_bike')).toBe('bike');
    expect(getHornSoundProfile('proto_bike')).toBe('car');
    expect(getEngineSoundProfile('van')).toBe('sedan');
    expect(getHornSoundProfile('van')).toBe('car');
    expect(getEngineSoundProfile('crossover_suv')).toBe('sedan');
    expect(getHornSoundProfile('crossover_suv')).toBe('car');
    expect(getEngineSoundProfile('hatchback')).toBe('sedan');
    expect(getHornSoundProfile('hatchback')).toBe('car');
  });
});
