import { describe, expect, it } from 'vitest';
import {
  PLAYER_CONFIG,
  VEHICLES,
  type VehicleCategory,
  WANTED_LEVELS,
  WEAPONS,
  type WeaponId,
} from '../src/game/constants';
import { MAPS } from '../src/map/MapData';

describe('マスターデータ仕様 (master_game_spec.md)', () => {
  it('プレイヤー基本パラメータが仕様通り定義されている', () => {
    expect(PLAYER_CONFIG.maxHp).toBe(100);
    expect(PLAYER_CONFIG.maxArmor).toBe(100);
    expect(PLAYER_CONFIG.walkSpeed).toBe(4.5);
    expect(PLAYER_CONFIG.sprintSpeed).toBe(7.0);
    expect(PLAYER_CONFIG.respawnWaitSec).toBe(3.0);
    expect(PLAYER_CONFIG.respawnInvulnSec).toBe(2.0);
    expect(PLAYER_CONFIG.tileSizeMeters).toBe(4.0);
  });

  it('徒歩武器9種がすべて定義され、素手は弾数無限である', () => {
    const ids: WeaponId[] = [
      'fist',
      'pistol',
      'dual_pistol',
      'smg',
      'shotgun',
      'flamethrower',
      'rocket',
      'grenade',
      'molotov',
    ];
    for (const id of ids) {
      expect(WEAPONS[id]).toBeDefined();
      expect(WEAPONS[id].damage).toBeGreaterThan(0);
      expect(WEAPONS[id].fireIntervalSec).toBeGreaterThan(0);
      expect(WEAPONS[id].rangeMeters).toBeGreaterThan(0);
    }
    expect(WEAPONS.fist.maxAmmo).toBe(Infinity);
    expect(WEAPONS.pistol.damage).toBe(25);
    expect(WEAPONS.rocket.damage).toBe(120);
  });

  it('車両9カテゴリが定義されている', () => {
    const cats: VehicleCategory[] = [
      'compact',
      'sedan',
      'sports',
      'truck',
      'police',
      'ambulance',
      'firetruck',
      'swat',
      'train',
    ];
    for (const cat of cats) {
      expect(VEHICLES[cat]).toBeDefined();
      expect(VEHICLES[cat].maxSpeed).toBeGreaterThan(0);
    }
    // 車体と街区のスケールに合わせて見直した値 (collision_dent_shadow_and_vehicle_tuning_spec §5)
    expect(VEHICLES.sports.maxSpeed).toBe(48);
    expect(VEHICLES.train.maxHp).toBe(Infinity);
  });

  it('手配度 Lv.1〜Lv.6 が定義されている', () => {
    expect(WANTED_LEVELS).toHaveLength(6);
    expect(WANTED_LEVELS[0].level).toBe(1);
    expect(WANTED_LEVELS[0].crimeScoreThreshold).toBe(100);
    expect(WANTED_LEVELS[5].level).toBe(6);
    expect(WANTED_LEVELS[5].crimeScoreThreshold).toBe(2400);
  });

  it('マップ5種（渋谷・新宿・東京・山手線全域・テスト専用マップ）が定義されている', () => {
    expect(MAPS).toHaveLength(5);
    const testLayers = MAPS.find((m) => m.id === 'test_layers');
    expect(testLayers).toBeDefined();
    expect(testLayers?.width).toBe(96);
    expect(testLayers?.height).toBe(96);
    const shibuya = MAPS.find((m) => m.id === 'shibuya');
    expect(shibuya).toBeDefined();
    expect(shibuya?.width).toBe(96);
    expect(shibuya?.height).toBe(96);

    const yamanote = MAPS.find((m) => m.id === 'yamanote_full');
    expect(yamanote?.width).toBe(320);
    expect(yamanote?.height).toBe(560);
  });
});
