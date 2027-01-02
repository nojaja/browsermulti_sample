import { describe, expect, it } from 'vitest';
import { SKID_MARK_LIFT } from '../../../../src/game-app/engine/vfx/SkidMarkSystem';

describe('白線標示・点字ブロック上のタイヤ痕描画高度', () => {
  it('タイヤ痕の路面オフセットは白線 (+0.15m) および点字ブロック (+0.162m) より高く配置される', () => {
    expect(SKID_MARK_LIFT).toBeGreaterThan(0.162);
  });
});
