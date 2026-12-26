/**
 * 区画を 1 棟にまとめる大型ビルの型（roppongi_plateau_map §6.2）
 */
import type { LandmarkDesignId, ZoningArea } from '../../../schema/mapSchema';
import { buildingRect } from '../PolygonOps';
import { CROWN_HEIGHT, MAX_BUILDING_HEIGHT, MID_FLOOR_HEIGHT } from '../StructureCatalog';
import type { Vec2, WallPattern, ZoneRole } from '../StructureTypes';
import type { BuildingDesign, FloorBlock, LayerSite } from './BuildingDesign';
import { MansionBuilding, OfficeBuilding } from './standardDesigns';

/** 高さを省略した区画の、高さ倍率 1 あたりの高さ [m] */
const HEIGHT_PER_MULTIPLIER = 24;
/** 低層部の階数と、低層部を分ける最小の階数・短辺 [m] */
const PODIUM_FLOORS = 3;
const PODIUM_MIN_FLOORS = 8;
const PODIUM_MIN_SIDE = 18;
/** 塔が低層部から後退する量（短辺に対する割合と上限 [m]） */
const TOWER_SETBACK_RATIO = 0.14;
const TOWER_SETBACK_MAX = 7;
/** 角を落とす量（短辺に対する割合と上限 [m]） */
const CHAMFER_RATIO = 0.16;
const CHAMFER_MAX = 5.5;
/** ガラスの塔の外装と色 */
const TOWER_MODULES = ['mid_commercial_glass', 'mid_office_ribbon', 'mid_commercial_glass', 'mid_office'] as const;
const TOWER_PALETTE = [0xc3d0da, 0xaebfcb, 0xd6dce1, 0x9fb1bf, 0xb9c4c2] as const;

/** 大型ビルの型が、共通の型に加えて持つもの */
export interface LandmarkDesign extends BuildingDesign {
  /**
   * 原点を中心とする外形
   * @param w 幅 [m]
   * @param d 奥行 [m]
   * @returns 頂点
   */
  outline(w: number, d: number): Vec2[];
}

/**
 * 地上からの高さに収まる中層階の階数
 * @param heightMeters 建物の高さ [m]
 * @param groundHeight 1 階の高さ [m]
 * @returns 階数
 */
function floorsFor(heightMeters: number, groundHeight: number): number {
  return Math.max(2, Math.round((heightMeters - groundHeight - CROWN_HEIGHT) / MID_FLOOR_HEIGHT));
}

/** 広い低層部の上に、角を落としたガラスの塔が載る超高層ビル */
class MegaTower extends OfficeBuilding implements LandmarkDesign {
  protected override readonly hasSignFloors: boolean = false;

  /** @param heightMeters 建物の高さ [m] */
  constructor(private readonly heightMeters: number) {
    super();
  }

  /**
   * @param w 幅 [m]
   * @param d 奥行 [m]
   * @returns 四隅を落とした八角形
   */
  outline(w: number, d: number): Vec2[] {
    const cut = Math.min(CHAMFER_MAX, Math.min(w, d) * CHAMFER_RATIO);
    const [x, y] = [w / 2, d / 2];
    return [
      [-x + cut, y],
      [x - cut, y],
      [x, y - cut],
      [x, -y + cut],
      [x - cut, -y],
      [-x + cut, -y],
      [-x, -y + cut],
      [-x, y - cut],
    ];
  }

  /**
   * @param hash ハッシュ値
   * @returns モジュール ID
   */
  protected override midModuleId(hash: number): string {
    return TOWER_MODULES[(hash >> 3) % TOWER_MODULES.length];
  }

  /** @returns 階数 */
  protected override midFloors(): number {
    return floorsFor(this.heightMeters, this.groundHeight);
  }

  /** @returns 色 */
  protected override palette(): readonly number[] {
    return TOWER_PALETTE;
  }

  /**
   * @param floors 階数
   * @param site 条件
   * @returns 下から順のまとまり
   */
  protected override floorBlocks(floors: number, site: LayerSite): FloorBlock[] {
    if (floors < PODIUM_MIN_FLOORS || site.shortSide < PODIUM_MIN_SIDE) return [{ floors, setback: 0 }];
    const setback = Math.min(TOWER_SETBACK_MAX, site.shortSide * TOWER_SETBACK_RATIO);
    return [
      { floors: PODIUM_FLOORS, setback: 0 },
      { floors: floors - PODIUM_FLOORS, setback },
    ];
  }
}

/** 板状の高層住宅・ホテル */
class SlabTower extends MansionBuilding implements LandmarkDesign {
  protected override readonly groundModuleId: string = 'ground_lobby';

  /** @param heightMeters 建物の高さ [m] */
  constructor(private readonly heightMeters: number) {
    super();
  }

  /**
   * @param w 幅 [m]
   * @param d 奥行 [m]
   * @returns 長方形
   */
  outline(w: number, d: number): Vec2[] {
    return buildingRect(0, 0, w, d);
  }

  /** @returns 階数 */
  protected override midFloors(): number {
    return floorsFor(this.heightMeters, this.groundHeight);
  }

  /** @returns 柄 */
  protected override wallPattern(): WallPattern {
    return 'tile';
  }
}

/**
 * 区画の建物の型の ID（省略時は、住宅の区画なら板状、ほかは低層部付きの塔）
 * @param area 区画
 * @param role 用途
 * @returns ID
 */
export function landmarkDesignId(area: ZoningArea, role: ZoneRole): LandmarkDesignId {
  return area.buildingDesign ?? (role === 'residential' ? 'slab_tower' : 'mega_tower');
}

/**
 * 区画に建てる大型ビルの型を作る
 * @param area 区画
 * @param id 型の ID
 * @returns 型
 */
export function createLandmarkDesign(area: ZoningArea, id: LandmarkDesignId): LandmarkDesign {
  const height = Math.min(MAX_BUILDING_HEIGHT, area.heightMeters ?? area.heightMultiplier * HEIGHT_PER_MULTIPLIER);
  return id === 'slab_tower' ? new SlabTower(height) : new MegaTower(height);
}
