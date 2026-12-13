import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..');

describe('engine サブモジュールの依存境界', () => {
  it('VehicleLights は SpriteStackMesh へ逆依存しない', () => {
    const src = readFileSync(resolve(ROOT, 'src/game-app/engine/lighting/VehicleLights.ts'), 'utf8');
    expect(src).not.toMatch(/SpriteStackMesh/);
  });
});
