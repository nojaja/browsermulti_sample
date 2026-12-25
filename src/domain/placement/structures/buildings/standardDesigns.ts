/**
 * 種別ごとの標準の建物の型
 */
import type { BuildingKind, FootprintShape } from '../StructureTypes';
import { BuildingDesign, type PlanRect } from './BuildingDesign';

/** 2×2 ブロック以上のビルの平面の形 */
const SQUARE2_SHAPES: readonly FootprintShape[] = [
  'tetromino_l',
  'tetromino_l',
  'tetromino_t',
  'tetromino_t',
  'tetromino_z',
  'rounded_barrel',
  'rounded_barrel',
  'box',
  'box',
  'box',
];

/**
 * 街なかのビルの平面の形（10 棟に 2 棟は角を落とし、広い敷地では入り組んだ形も使う）
 * @param span 占有する配置ブロックの数
 * @param hash ハッシュ値
 * @returns 平面の形
 */
function towerFootprint(span: readonly [number, number], hash: number): FootprintShape {
  const pick = (hash >> 6) % 10;
  if (Math.min(...span) >= 2) return SQUARE2_SHAPES[pick];
  return pick < 2 ? 'rounded_barrel' : 'box';
}

/** 事務所ビルのうち高層棟にする割合（ハッシュの剰余）と、足す中層階の階数 */
const OFFICE_TOWER_MOD = 5;
const OFFICE_TOWER_EXTRA_FLOORS = 4;

/**
 * 商業ビル・駅ビル・マンションの中層階の階数
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 階数
 */
function midRiseFloors(heightMultiplier: number, hash: number): number {
  return Math.max(2, Math.round((2 + (hash % 4)) * heightMultiplier));
}

/** 事務所ビル */
export class OfficeBuilding extends BuildingDesign {
  readonly kind = 'office_building';
  protected override readonly groundModuleId: string = 'ground_lobby';
  protected override readonly hasSignFloors: boolean = true;
  protected override readonly midInset: number = 0.2;

  /**
   * @param span 占有する配置ブロックの数
   * @param hash ハッシュ値
   * @returns 平面の形
   */
  override footprintShape(span: readonly [number, number], hash: number): FootprintShape {
    return towerFootprint(span, hash);
  }

  /**
   * @param hash ハッシュ値
   * @returns モジュール ID
   */
  protected midModuleId(hash: number): string {
    return (hash >> 3) % 3 === 0 ? 'mid_office_ribbon' : 'mid_office';
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected midFloors(heightMultiplier: number, hash: number): number {
    const tower = Math.floor(hash / 7) % OFFICE_TOWER_MOD === 0 ? OFFICE_TOWER_EXTRA_FLOORS : 0;
    return Math.max(2, Math.round((3 + (hash % 7)) * heightMultiplier)) + tower;
  }
}

/** 商業ビル */
export class CommercialBuilding extends BuildingDesign {
  readonly kind = 'commercial_building';
  protected override readonly hasSignFloors: boolean = true;

  /**
   * @param span 占有する配置ブロックの数
   * @param hash ハッシュ値
   * @returns 平面の形
   */
  override footprintShape(span: readonly [number, number], hash: number): FootprintShape {
    return towerFootprint(span, hash);
  }

  /**
   * @param hash ハッシュ値
   * @returns モジュール ID
   */
  protected midModuleId(hash: number): string {
    return (hash >> 3) % 2 === 0 ? 'mid_commercial_glass' : 'mid_office';
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected midFloors(heightMultiplier: number, hash: number): number {
    return midRiseFloors(heightMultiplier, hash);
  }
}

/** 駅ビル */
class StationBuilding extends BuildingDesign {
  readonly kind = 'station_complex';
  protected override readonly hasSignFloors: boolean = true;

  /** @returns モジュール ID */
  protected midModuleId(): string {
    return 'mid_office';
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected midFloors(heightMultiplier: number, hash: number): number {
    return midRiseFloors(heightMultiplier, hash);
  }
}

/** 住宅の共通部分（石張りの基礎） */
abstract class ResidentialDesign extends BuildingDesign {
  protected override readonly baseModuleId: string = 'base_stone';

  /** @returns モジュール ID */
  protected midModuleId(): string {
    return 'mid_apartment';
  }
}

/** マンション */
export class MansionBuilding extends ResidentialDesign {
  readonly kind = 'mansion_building';

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected midFloors(heightMultiplier: number, hash: number): number {
    return midRiseFloors(heightMultiplier, hash);
  }
}

/** アパート */
class ApartmentBuilding extends ResidentialDesign {
  readonly kind = 'apartment_building';
  protected override readonly groundModuleId: string = 'ground_house';
  protected override readonly groundHeight: number = 3.2;

  /**
   * @param lot 敷地
   * @returns 平面
   */
  override plan(lot: PlanRect): PlanRect {
    return { ...lot, w: 8.0, d: 5.8 };
  }

  /** @returns 階数 */
  protected midFloors(): number {
    return 1;
  }
}

/** 戸建て */
class DetachedHouse extends ResidentialDesign {
  readonly kind = 'detached_house';
  override readonly hasGarden: boolean = true;
  override readonly followsRoadAngle: boolean = false;
  protected override readonly groundModuleId: string = 'ground_house';
  protected override readonly groundHeight: number = 3.2;

  /**
   * @param lot 敷地
   * @param hash ハッシュ値
   * @returns 平面
   */
  override plan(lot: PlanRect, hash: number): PlanRect {
    return {
      x: lot.x + (((hash >> 8) % 3) - 1) * 0.6,
      y: lot.y + (((hash >> 10) % 3) - 1) * 0.6,
      w: 5.4 + (hash % 15) * 0.1,
      d: 5.4 + ((hash >> 4) % 15) * 0.1,
    };
  }

  /** @returns モジュール ID */
  protected override midModuleId(): string {
    return 'mid_house';
  }

  /**
   * @param _heightMultiplier 高さ倍率（戸建てでは使わない）
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected midFloors(_heightMultiplier: number, hash: number): number {
    return hash % 2 === 0 ? 1 : 0;
  }
}

/** 倉庫 */
class Warehouse extends BuildingDesign {
  readonly kind = 'warehouse';

  /** @returns モジュール ID */
  protected midModuleId(): string {
    return 'mid_warehouse';
  }

  /** @returns 階数 */
  protected midFloors(): number {
    return 1;
  }
}

const STANDARD_DESIGNS: Readonly<Record<BuildingKind, BuildingDesign>> = {
  office_building: new OfficeBuilding(),
  commercial_building: new CommercialBuilding(),
  station_complex: new StationBuilding(),
  mansion_building: new MansionBuilding(),
  apartment_building: new ApartmentBuilding(),
  detached_house: new DetachedHouse(),
  warehouse: new Warehouse(),
};

/**
 * 種別ごとの標準の型
 * @param kind 建物種別
 * @returns 型
 */
export function standardDesign(kind: BuildingKind): BuildingDesign {
  return STANDARD_DESIGNS[kind];
}
