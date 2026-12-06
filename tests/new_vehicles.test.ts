import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getEngineSoundProfile, getHornSoundProfile } from '../src/engine/AudioEngine';
import { listVehicleVariantTextures } from '../src/engine/SpriteStackAssets';
import { VEHICLES } from '../src/game/constants';
import type { VehicleCategory } from '../src/game/GameTypes';
import { WorldState } from '../src/game/WorldState';
import type { MapZone } from '../src/map/MapData';
import { applyInterpolatedSnapshot, buildHostSnapshotEntities } from '../src/net/PeerSync';

const ROOT = process.cwd();
const NEW_VEHICLES = ['adtruck', 'kei_truck', 'postvan'] as const;

/**
 * テスト用ワールド
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('リソース作成チーム提供の新車種 (宣伝トラック・軽トラック・郵便配達バン)', () => {
  it.each([
    ['adtruck', 'truck', '宣伝トラック'],
    ['kei_truck', 'compact', '軽トラック'],
    ['postvan', 'tv_van', '郵便配達バン'],
  ] as const)('%s は類似車種 %s の走行パラメータをベースに定義される', (id, base, name) => {
    const spec = VEHICLES[id as VehicleCategory];
    const baseSpec = VEHICLES[base];
    expect(spec.name).toBe(name);
    expect(spec.category).toBe(id);
    for (const key of [
      'maxSpeed',
      'accel',
      'turnRate',
      'maxHp',
      'massRatio',
      'brakeFriction',
      'handbrakeSlide',
    ] as const) {
      expect(spec[key]).toBe(baseSpec[key]);
    }
  });

  it.each(NEW_VEHICLES)('%s の物理寸法は提供された 4面図の寸法 (1px = 0.1m) に合わせる', (id) => {
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf8'))
      .assets[`vehicles/${id}`];
    const spec = VEHICLES[id as VehicleCategory];
    expect(spec.widthMeters).toBeCloseTo(meta.sliceW / 10, 6);
    expect(spec.lengthMeters).toBeCloseTo(meta.sliceH / 10, 6);
    expect(spec.heightMeters).toBeCloseTo(meta.sliceCount / 10, 6);
  });

  it('エンジン音・クラクションはベース車種と同じ系統', () => {
    expect(getEngineSoundProfile('adtruck')).toBe('truck');
    expect(getHornSoundProfile('adtruck')).toBe('truck');
    expect(getEngineSoundProfile('kei_truck')).toBe('sedan');
    expect(getHornSoundProfile('kei_truck')).toBe('car');
    expect(getEngineSoundProfile('postvan')).toBe('sedan');
    expect(getHornSoundProfile('postvan')).toBe('car');
  });

  it('一般車両の交通スポーン候補に含まれる', () => {
    const world = makeWorld();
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

  it.each(NEW_VEHICLES)('%s の車種はマルチプレイのスナップショットで正しく同期される', (id) => {
    const host = makeWorld();
    const guest = makeWorld();
    host.vehicles.clear();
    guest.vehicles.clear();
    host.spawnVehicle(id as VehicleCategory, 80, 80, 0);
    applyInterpolatedSnapshot(guest, buildHostSnapshotEntities(host));
    expect([...guest.vehicles.values()].map((v) => v.category)).toEqual([id]);
  });
});

describe('車両の破損・黒焦げ差分テクスチャは atlas メタから決める (車種の固定リストを持たない)', () => {
  it('全車種の黒焦げ差分と、hasDamaged の車種だけ破損差分を読み込む', () => {
    const jobs = listVehicleVariantTextures({
      'vehicles/adtruck': { path: 'a', category: 'vehicle', sliceW: 1, sliceH: 1, sliceCount: 1, hasDamaged: true },
      'vehicles/postvan': { path: 'b', category: 'vehicle', sliceW: 1, sliceH: 1, sliceCount: 1 },
      'props/trash_bin': { path: 'c', category: 'prop', sliceW: 1, sliceH: 1, sliceCount: 1 },
    });
    expect(jobs).toEqual([
      { key: 'vehicles/adtruck_burned', url: './assets/vehicles/adtruck_burned_slices.png' },
      { key: 'vehicles/postvan_burned', url: './assets/vehicles/postvan_burned_slices.png' },
      { key: 'vehicles/adtruck_damaged', url: './assets/vehicles/adtruck_damaged_slices.png' },
    ]);
  });

  it('生成した atlas メタには破損差分を作った車種に hasDamaged が付く', () => {
    const assets = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'assets', 'assets_atlas_meta.json'), 'utf8'),
    ).assets;
    for (const [key, entry] of Object.entries<{ hasDamaged?: boolean }>(assets)) {
      if (!key.startsWith('vehicles/')) continue;
      const id = key.slice('vehicles/'.length);
      expect(Boolean(entry.hasDamaged), id).toBe(
        fs.existsSync(path.join(ROOT, 'public', 'assets', 'vehicles', `${id}_damaged_slices.png`)),
      );
    }
    expect(assets['vehicles/adtruck'].hasDamaged).toBe(true);
    expect(assets['vehicles/sedan'].hasDamaged).toBe(true);
  });
});
