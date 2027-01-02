import { describe, it } from 'vitest';
import src from '../../src/game-app/engine/lighting/VehicleLights.ts?raw';
import { checkWiring } from '../helpers/app/checkWiring';

describe('engine サブモジュールの依存境界', () => {
  it('VehicleLights は SpriteStackMesh へ逆依存しない', () => {
    checkWiring(src, /SpriteStackMesh/, false, 'VehicleLights.ts');
  });
});
