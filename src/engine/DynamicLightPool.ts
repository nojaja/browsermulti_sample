import { CityMapData } from '../map/MapData';
import { isLightOccludedByBuilding } from './LightingShadowSystem';

export type DynamicLightKind = 'explosion' | 'fire' | 'electro' | 'muzzle';

export interface DynamicLightSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  kind: DynamicLightKind;
  priority: number;
  baseIntensity: number;
  intensity: number;
  colorHex: number;
  age: number;
  ttl: number;
}

const LIGHT_PRIORITY: Record<DynamicLightKind, number> = {
  explosion: 3,
  fire: 2,
  electro: 2,
  muzzle: 1,
};

const LIGHT_DEFAULT_COLOR: Record<DynamicLightKind, number> = {
  explosion: 0xff9933,
  fire: 0xf97316,
  electro: 0x00ccff,
  muzzle: 0xfef08a,
};

const LIGHT_BASE_INTENSITY: Record<DynamicLightKind, number> = {
  explosion: 2.5,
  fire: 1.2,
  electro: 1.4,
  muzzle: 0.9,
};

/**
 * 仕様 4.3節: 爆発・マズルフラッシュ・火炎用の固定長動的ポイントライトプール (最大 16〜32 灯)
 */
export class DynamicLightPool {
  private readonly slots: DynamicLightSlot[] = [];

  constructor(private readonly maxLights = 16) {}

  spawnLight(opts: {
    x: number;
    y: number;
    z: number;
    kind: DynamicLightKind;
    ttl: number;
    intensity?: number;
    colorHex?: number;
  }): void {
    const baseIntensity = opts.intensity ?? LIGHT_BASE_INTENSITY[opts.kind];
    this.slots.push({
      active: true,
      x: opts.x,
      y: opts.y,
      z: opts.z,
      kind: opts.kind,
      priority: LIGHT_PRIORITY[opts.kind],
      baseIntensity,
      intensity: baseIntensity,
      colorHex: opts.colorHex ?? LIGHT_DEFAULT_COLOR[opts.kind],
      age: 0,
      ttl: opts.ttl,
    });
  }

  update(dt: number, cameraX: number, cameraY: number): void {
    for (let i = this.slots.length - 1; i >= 0; i--) {
      const s = this.slots[i];
      s.age += dt;
      if (s.age >= s.ttl) {
        this.slots.splice(i, 1);
        continue;
      }
      if (s.kind === 'explosion') {
        // 仕様 1.2節: 指数減衰 I(t) = I0 * e^(-t / 0.14)
        s.intensity = s.baseIntensity * Math.exp(-s.age / 0.14);
      } else {
        s.intensity = s.baseIntensity * Math.max(0, 1 - s.age / Math.max(0.001, s.ttl));
      }
    }

    // 重要度およびカメラ距離で優先ソートして maxLights に制限
    if (this.slots.length > this.maxLights) {
      this.slots.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const da = Math.hypot(a.x - cameraX, a.y - cameraY);
        const db = Math.hypot(b.x - cameraX, b.y - cameraY);
        return da - db;
      });
      this.slots.length = this.maxLights;
    }
  }

  getSortedActiveLights(cameraX: number, cameraY: number): DynamicLightSlot[] {
    return [...this.slots]
      .sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const da = Math.hypot(a.x - cameraX, a.y - cameraY);
        const db = Math.hypot(b.x - cameraX, b.y - cameraY);
        return da - db;
      })
      .slice(0, this.maxLights);
  }

  /**
   * 仕様 1.2節: 2D Shadowcasting による壁裏への光漏れ遮蔽
   */
  computeVisibleIntensityAt(
    lightIndex: number,
    map: CityMapData,
    targetX: number,
    targetY: number
  ): number {
    const light = this.slots[lightIndex];
    if (!light || !light.active) return 0;
    if (isLightOccludedByBuilding(map, light.x, light.y, targetX, targetY)) {
      return 0;
    }
    return light.intensity;
  }
}
