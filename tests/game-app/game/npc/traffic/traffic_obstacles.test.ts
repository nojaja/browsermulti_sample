import { expect, it } from 'vitest';
import {
  isBlockingCandidate,
  isPointInVehicleCorridor,
} from '../../../../../src/game-app/game/npc/traffic/driving/TrafficObstacles';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';

it('北向きの車両の前方判定は車体軸に合わせ、横幅と前端の境界を含めない', () => {
  const car = createVehicleActor('taxi', 'v', undefined, 0, 0, -Math.PI / 2);
  expect(isPointInVehicleCorridor(car, 1.49, -5, 0, -1)).toBe(true);
  expect(isPointInVehicleCorridor(car, 1.5, -5, 0, -1)).toBe(false);
  expect(isPointInVehicleCorridor(car, 0, -6, 0, -1)).toBe(false);
});
it('連結した車両を除外し、連結解除後には同じ位置でも障害物として扱う', () => {
  const car = createVehicleActor('taxi', 'v', undefined, 0, 0, 0);
  const other = createVehicleActor('taxi', 'o', undefined, 2, 0, 0);
  car.attachedTrailerId = other.id;
  expect(isBlockingCandidate(car, other, 2, 0, 1, 1)).toBe(false);
  car.attachedTrailerId = null;
  expect(isBlockingCandidate(car, other, 2, 0, 1, 1)).toBe(true);
});
