import { describe, expect, it } from 'vitest';
import {
  PLAYER_CONFIG,
  VEHICLES,
  type VehicleCategory,
  WANTED_LEVELS,
  WEAPONS,
  type WeaponId,
} from '../../../src/game-app/game/constants';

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
      'taxi',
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
    expect(VEHICLES.sports.maxSpeed).toBe(50);
    expect(VEHICLES.train.maxHp).toBe(Infinity);
  });

  it('手配度 Lv.1〜Lv.6 が定義されている', () => {
    expect(WANTED_LEVELS).toHaveLength(6);
    expect(WANTED_LEVELS[0].level).toBe(1);
    expect(WANTED_LEVELS[0].crimeScoreThreshold).toBe(100);
    expect(WANTED_LEVELS[5].level).toBe(6);
    expect(WANTED_LEVELS[5].crimeScoreThreshold).toBe(2400);
  });
});
