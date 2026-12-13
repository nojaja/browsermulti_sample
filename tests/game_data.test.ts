import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { aggregateGameData } from '../scripts/lib/game_data.mjs';
import { parseVehicleSpecs, parseWeaponSpecs, VEHICLES, WEAPONS } from '../src/game-app/game/config/gameConfig';

/**
 * JSON ファイルの書き込み（ディレクトリも作る）
 * @param file - パス
 * @param value - 内容
 */
function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

describe('aggregateGameData (assets_src のパラメータ JSON の集約)', () => {
  /**
   * 最小構成の assets_src
   * @returns ルートディレクトリ
   */
  function fixture(): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'game-data-'));
    writeJson(path.join(root, 'vehicles', 'sedan', 'sedan.json'), {
      sprite: { slicer: 'legacy' },
      spec: { name: 'セダン', maxSpeed: 26, colorHex: '#facc15' },
    });
    writeJson(path.join(root, 'vehicles', 'bus', 'bus.json'), {
      spec: { name: 'バス', maxSpeed: 18, colorHex: '#22c55e' },
    });
    writeJson(path.join(root, 'weapons', 'fist.json'), { spec: { name: '素手', pickupAmmo: null } });
    writeJson(path.join(root, 'config', 'game.json'), { MAX_PARKED_CARS: 144 });
    writeJson(path.join(root, 'config', 'npc.json'), { MAX_TRAFFIC_NPCS: 54 });
    return root;
  }

  it('車両は <id>/<id>.json の spec、武器は <id>.json の spec を ID 順に集め、全体設定はそのまま渡す', () => {
    const data = aggregateGameData(fixture());
    expect(Object.keys(data.vehicles)).toEqual(['bus', 'sedan']);
    expect(data.vehicles.sedan).toEqual({ name: 'セダン', maxSpeed: 26, colorHex: '#facc15' });
    expect(data.weapons).toEqual({ fist: { name: '素手', pickupAmmo: null } });
    expect(data.game).toEqual({ MAX_PARKED_CARS: 144 });
    expect(data.npc).toEqual({ MAX_TRAFFIC_NPCS: 54 });
  });

  it('spec の無い車両 JSON はエラー（パラメータの書き忘れを集約時に検出する）', () => {
    const root = fixture();
    writeJson(path.join(root, 'vehicles', 'tank', 'tank.json'), { sprite: {} });
    expect(() => aggregateGameData(root)).toThrow(/vehicles\/tank.*spec/);
  });

  it('全体設定ファイルが無ければエラー', () => {
    const root = fixture();
    fs.rmSync(path.join(root, 'config', 'npc.json'));
    expect(() => aggregateGameData(root)).toThrow(/npc\.json/);
  });
});

describe('ゲーム側のパラメータ読み込み (src/game/data の JSON → 型付き定数)', () => {
  it('車両: 色 "#rrggbb" を数値へ、ID を category として補う', () => {
    const specs = parseVehicleSpecs({ sedan: { name: 'セダン', colorHex: '#facc15' } }) as unknown as Record<
      string,
      { category: string; colorHex: number }
    >;
    expect(specs.sedan.category).toBe('sedan');
    expect(specs.sedan.colorHex).toBe(0xfacc15);
  });

  it('車両: JSON で表せない無限大 (null) を Infinity へ戻す（電車の耐久・質量比など）', () => {
    const specs = parseVehicleSpecs({
      train: { colorHex: '#16a34a', maxHp: null, massRatio: null, maxSpeed: 18 },
    }) as unknown as Record<string, { maxHp: number; massRatio: number; maxSpeed: number }>;
    expect(specs.train).toMatchObject({ maxHp: Infinity, massRatio: Infinity, maxSpeed: 18 });
  });

  it('武器: 弾数 null を無制限 (Infinity) へ戻し、ID を補う', () => {
    const specs = parseWeaponSpecs({
      fist: { name: '素手', pickupAmmo: null, maxAmmo: null, damage: 15 },
    }) as unknown as Record<string, { id: string; pickupAmmo: number; maxAmmo: number; damage: number }>;
    expect(specs.fist).toMatchObject({ id: 'fist', pickupAmmo: Infinity, maxAmmo: Infinity, damage: 15 });
  });

  it('不正な色はエラー', () => {
    expect(() => parseVehicleSpecs({ sedan: { colorHex: 'yellow' } })).toThrow(/colorHex/);
  });

  it('集約済みデータから全車種・全武器が読み込まれている', () => {
    // 車種数は assets_src/vehicles/ のディレクトリ数と一致する（車種を追加しても期待値の手直しが不要）
    const vehicleDirs = fs
      .readdirSync(path.join(process.cwd(), 'assets_src', 'vehicles'), { withFileTypes: true })
      .filter((e) => e.isDirectory());
    expect(Object.keys(VEHICLES)).toHaveLength(vehicleDirs.length);
    expect(VEHICLES.sedan.colorHex).toBe(0xfacc15);
    expect(WEAPONS.fist.maxAmmo).toBe(Infinity);
  });
});
