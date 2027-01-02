import { expect, it } from 'vitest';
import { findElevationCellAt } from '../../src/editor/EditorSelectionHit';
import { createTestMapProject } from '../helpers/world/testMapProject';

it('地形の選択はセル境界を次のセルに含め、マップ右端と負の座標を除外する', () => {
  const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
  expect(findElevationCellAt(project, 25, 0)).toMatchObject({ rx: 1, ry: 0 });
  expect(findElevationCellAt(project, 200, 0)).toBeNull();
  expect(findElevationCellAt(project, -0.1, 0)).toBeNull();
});
