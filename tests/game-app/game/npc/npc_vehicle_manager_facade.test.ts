import { describe, expect, it, vi } from 'vitest';
import { NpcVehicleManager } from '../../../../src/game-app/game/npc/NpcVehicleManager';
import { TrafficStubWorld } from '../../../helpers/world/trafficStubWorld';

describe('NPC 全体の窓口', () => {
  it('次の通し番号は、払い出さずに確かめられる', () => {
    const manager = new NpcVehicleManager(new TrafficStubWorld().asWorld());
    const first = manager.allocateSeq();
    expect([manager.peekSeq(), manager.peekSeq(), manager.allocateSeq()]).toEqual([first + 1, first + 1, first + 1]);
  });

  it('街で起きた危険だけを、歩いている市民へ知らせる', () => {
    const manager = new NpcVehicleManager(new TrafficStubWorld().asWorld());
    const toTraffic = vi.spyOn(manager.trafficManager, 'notifyDangerEvent').mockReturnValue();
    const toPeds = vi.spyOn(manager.pedManager, 'alertPedestriansToDanger').mockReturnValue();
    manager.notifyDangerEvent(3, 4, 'fire', 'src', true);
    expect(toPeds).not.toHaveBeenCalled();
    manager.notifyDangerEvent(3, 4, 'fire', 'src');
    expect(toPeds.mock.calls).toEqual([[3, 4]]);
    expect(toTraffic.mock.calls).toEqual([
      [3, 4, 'fire', 'src', true],
      [3, 4, 'fire', 'src', false],
    ]);
  });

  it('1 フレームの更新で、緊急車両の待ち時間も進める', () => {
    const manager = new NpcVehicleManager(new TrafficStubWorld().asWorld());
    const tick = vi.spyOn(manager.emergencyManager, 'tickCooldown').mockReturnValue();
    vi.spyOn(manager.trafficManager, 'stepTraffic').mockReturnValue();
    vi.spyOn(manager.scrambleCrowd, 'update').mockReturnValue();
    vi.spyOn(manager.pedManager, 'updatePedestrians').mockReturnValue();
    vi.spyOn(manager.pedManager, 'checkVehiclePedestrianCollisions').mockReturnValue();
    manager.step(0.25);
    expect(tick.mock.calls).toEqual([[0.25]]);
  });
});
