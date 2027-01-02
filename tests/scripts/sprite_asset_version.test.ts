import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { computeSpriteAssetVersion } from '../../scripts/lib/sprite_asset_version.mjs';

const TAXI = 'vehicles/taxi.png';
let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprite-version-'));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

/**
 * 生成アセットのファイルを書く
 * @param name ディレクトリからの相対パス
 * @param content 内容
 */
function write(name: string, content: string): void {
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

describe('スプライト画像の版', () => {
  it('画像の内容か名前が変わったときだけ変わり、更新日時と画像以外のファイルには左右されない', () => {
    write(TAXI, 'a');
    write('items/bat.png', 'b');
    const base = computeSpriteAssetVersion(dir);
    expect(base).toMatch(/^[0-9a-f]{12}$/);
    fs.utimesSync(path.join(dir, TAXI), 0, 0);
    write('sfx/horn.wav', 'x');
    expect(computeSpriteAssetVersion(dir)).toBe(base);
    write(TAXI, 'c');
    const changed = computeSpriteAssetVersion(dir);
    expect(changed).not.toBe(base);
    fs.renameSync(path.join(dir, TAXI), path.join(dir, 'vehicles/cab.png'));
    expect(computeSpriteAssetVersion(dir)).not.toBe(changed);
  });

  it('画像もディレクトリも無ければ空にする', () => {
    expect(computeSpriteAssetVersion(dir)).toBe('');
    expect(computeSpriteAssetVersion(path.join(dir, 'missing'))).toBe('');
  });
});
