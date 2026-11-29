import type { GangZone } from '../../map/MapData';
import type { WorldState } from '../WorldState';

/**
 * ギャングの縄張り判定およびプレイヤーごとの友好度（Respect: -100〜+100）を管理するシステム。
 */
export class GangSystem {
  private gangRespect = new Map<string, number>(); // key: `${playerId}:${gangId}` -> -100..100

  constructor(private readonly world: WorldState) {}

  getRespect(playerId: string, gangId: string): number {
    return this.gangRespect.get(`${playerId}:${gangId}`) ?? 0;
  }

  setRespect(playerId: string, gangId: string, value: number): void {
    this.gangRespect.set(`${playerId}:${gangId}`, Math.max(-100, Math.min(100, value)));
  }

  getGangZoneAt(x: number, y: number): GangZone | null {
    for (const gz of this.world.map.gangZones) {
      if (x >= gz.rect.x && x < gz.rect.x + gz.rect.w && y >= gz.rect.y && y < gz.rect.y + gz.rect.h) {
        return gz;
      }
    }
    return null;
  }
}
