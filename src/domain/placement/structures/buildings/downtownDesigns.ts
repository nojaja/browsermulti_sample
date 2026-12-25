/**
 * 都心の街並みに使う建物の型（building_variety §3）
 */
import type { WeightedOption } from '../StructureCatalog';
import type { FootprintShape, RoofShape, WallPattern } from '../StructureTypes';
import type { DesignSite, FloorBlock, LayerSite } from './BuildingDesign';
import { CommercialBuilding, MansionBuilding, OfficeBuilding } from './standardDesigns';

/** 棟の間・1 棟の最小の間口 [m] */
export const LOT_GAP = 0.4;
const MIN_LOT_FRONTAGE = 4.4;
/** ペンシルビルの間口の候補 [m] */
const PENCIL_FRONTAGES = [4.8, 5.6, 6.8] as const;
/** ペンシルビルの壁 */
const PENCIL_MODULES = ['mid_office', 'mid_apartment', 'mid_office_ribbon', 'mid_commercial_glass'] as const;
/** タイル・塗装・コンクリートの壁の色 */
const SMALL_BUILDING_PALETTE = [
  0xf0ece2, 0xb58d72, 0xd9c7a8, 0xa86f58, 0xc9ced4, 0x8d9299, 0xe3d3cf, 0xa9b7b0,
] as const;

/** ペンシルビル・低層店舗を建てる敷地の広さの上限 [ブロック] */
const PENCIL_MAX_BLOCKS = 4;
const SHOP_MAX_BLOCKS = 2;
/** 後退するビルに足す階数（上階が細いぶん高く建てる） */
const SETBACK_EXTRA_FLOORS = 2;
const PODIUM_EXTRA_FLOORS = 5;

/** バルコニーを付ける建物の地上の階数の上限（procedural_architecture_and_env §3.3 の mansion_mid と同じ） */
const BALCONY_MAX_FLOORS = 5;
/** 看板で覆う壁・打ち放しコンクリートを付ける、細いビルの地上の階数の上限 */
const SMALL_PATTERN_MAX_FLOORS = 8;
/** 打ち放しコンクリートの色 */
const CONCRETE_PALETTE = [0xc4c2bc, 0xb4b3ae, 0xa7a7a4, 0xcfccc4] as const;

const FLAT_ROOF: WeightedOption<RoofShape>[] = [{ value: 'flat_parapet', weight: 1 }];

/**
 * 住宅の壁の柄（ベランダの連なる外観は中低層だけにし、高い建物は小窓にする）
 * @param totalFloors 地上の階数
 * @returns 柄
 */
function residentialPattern(totalFloors: number): WallPattern {
  return totalFloors <= BALCONY_MAX_FLOORS ? 'balcony' : 'tile';
}

/**
 * 小さなビルの壁の柄（ガラスと連窓は既存の外装のまま）
 * @param moduleId 中層階のモジュール
 * @param totalFloors 地上の階数
 * @returns 柄
 */
function smallBuildingPattern(moduleId: string, totalFloors: number): WallPattern | undefined {
  if (moduleId === 'mid_apartment') return residentialPattern(totalFloors);
  return moduleId === 'mid_office' ? 'tile' : undefined;
}

/** 間口の狭い敷地に建つ細長いビル */
export class PencilBuilding extends CommercialBuilding {
  override readonly hasBlindSides: boolean = true;
  /**
   * @param site 敷地
   * @returns 建てられるなら true
   */
  override fits(site: DesignSite): boolean {
    return site.span[0] * site.span[1] <= PENCIL_MAX_BLOCKS;
  }

  /** @returns 平面の形 */
  override footprintShape(): FootprintShape {
    return 'box';
  }

  /**
   * @param frontage 間口 [m]
   * @param hash ハッシュ値
   * @returns 棟数
   */
  override lotCount(frontage: number, hash: number): number {
    const target = PENCIL_FRONTAGES[(hash >> 9) % PENCIL_FRONTAGES.length];
    const max = Math.floor((frontage + LOT_GAP) / (MIN_LOT_FRONTAGE + LOT_GAP));
    return Math.max(1, Math.min(max, Math.round((frontage + LOT_GAP) / (target + LOT_GAP))));
  }

  /**
   * @param hash ハッシュ値
   * @returns モジュール ID
   */
  protected override midModuleId(hash: number): string {
    return PENCIL_MODULES[(hash >> 3) % PENCIL_MODULES.length];
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected override midFloors(heightMultiplier: number, hash: number): number {
    return Math.max(1, Math.round((1 + (hash % 5)) * heightMultiplier));
  }

  /** @returns 重み */
  protected override roofWeights(): WeightedOption<RoofShape>[] {
    return FLAT_ROOF;
  }

  /** @returns 色 */
  protected override palette(): readonly number[] {
    return SMALL_BUILDING_PALETTE;
  }

  /**
   * @param moduleId 中層階のモジュール
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(moduleId: string, totalFloors: number): WallPattern | undefined {
    return smallBuildingPattern(moduleId, totalFloors);
  }
}

/** 表通り側の壁を看板で覆った細長いビル（看板は商業ビルだけに付ける） */
export class SignboardBuilding extends PencilBuilding {
  /**
   * @param moduleId 中層階のモジュール
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(moduleId: string, totalFloors: number): WallPattern | undefined {
    return totalFloors <= SMALL_PATTERN_MAX_FLOORS ? 'signs' : super.wallPattern(moduleId, totalFloors);
  }
}

/** 打ち放しコンクリートの細長いビル */
export class ConcreteBuilding extends PencilBuilding {
  /** @returns 色 */
  protected override palette(): readonly number[] {
    return CONCRETE_PALETTE;
  }

  /**
   * @param moduleId 中層階のモジュール
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(moduleId: string, totalFloors: number): WallPattern | undefined {
    return totalFloors <= SMALL_PATTERN_MAX_FLOORS ? 'concrete' : super.wallPattern(moduleId, totalFloors);
  }
}

/** 2〜3 階建ての店舗 */
export class LowRiseShop extends CommercialBuilding {
  override readonly hasBlindSides: boolean = true;
  protected override readonly hasSignFloors: boolean = false;

  /**
   * @param site 敷地
   * @returns 建てられるなら true
   */
  override fits(site: DesignSite): boolean {
    return site.heightMultiplier <= 1.25 && site.span[0] * site.span[1] <= SHOP_MAX_BLOCKS;
  }

  /** @returns 平面の形 */
  override footprintShape(): FootprintShape {
    return 'box';
  }

  /**
   * @param _heightMultiplier 高さ倍率（低層店舗では使わない）
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected override midFloors(_heightMultiplier: number, hash: number): number {
    return 1 + (hash % 2);
  }

  /** @returns 色 */
  protected override palette(): readonly number[] {
    return SMALL_BUILDING_PALETTE;
  }

  /**
   * @param moduleId 中層階のモジュール
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(moduleId: string, totalFloors: number): WallPattern | undefined {
    return smallBuildingPattern(moduleId, totalFloors);
  }
}

/** 5 階建てまでは通り側にバルコニーが並ぶマンション */
export class BalconyMansion extends MansionBuilding {
  override readonly hasBlindSides: boolean = true;

  /**
   * @param _moduleId 中層階のモジュール（マンションは 1 種類だけ）
   * @param totalFloors 地上の階数
   * @returns 柄
   */
  protected override wallPattern(_moduleId: string, totalFloors: number): WallPattern {
    return residentialPattern(totalFloors);
  }
}

/** 上階が四方へ後退する事務所ビル */
export abstract class SteppedOffice extends OfficeBuilding {
  /**
   * 入り組んだ形は後退させられないので、箱形と樽形だけにする
   * @param _span 占有する配置ブロックの数
   * @param hash ハッシュ値
   * @returns 平面の形
   */
  override footprintShape(_span: readonly [number, number], hash: number): FootprintShape {
    return (hash >> 6) % 4 === 0 ? 'rounded_barrel' : 'box';
  }

  /** @returns 重み */
  protected override roofWeights(): WeightedOption<RoofShape>[] {
    return FLAT_ROOF;
  }
}

/** 上階が 1〜2 段ずつ後退するビル */
export class SetbackOffice extends SteppedOffice {
  /**
   * @param site 敷地
   * @returns 建てられるなら true
   */
  override fits(site: DesignSite): boolean {
    return site.heightMultiplier >= 0.75;
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected override midFloors(heightMultiplier: number, hash: number): number {
    return super.midFloors(heightMultiplier, hash) + SETBACK_EXTRA_FLOORS;
  }

  /**
   * @param floors 階数
   * @param site 条件
   * @returns 下から順のまとまり
   */
  protected override floorBlocks(floors: number, site: LayerSite): FloorBlock[] {
    const step = Math.min(2.6, site.shortSide * 0.11);
    const lower = Math.ceil(floors * 0.55);
    if (floors < 7) {
      return [
        { floors: lower, setback: 0 },
        { floors: floors - lower, setback: step * 1.5 },
      ];
    }
    const middle = Math.ceil((floors - lower) * 0.6);
    return [
      { floors: lower, setback: 0 },
      { floors: middle, setback: step },
      { floors: floors - lower - middle, setback: step * 2 },
    ];
  }
}

/** ガラスの前に縦ルーバーを並べた、上階が後退するビル */
export class LouverOffice extends SetbackOffice {
  /** @returns モジュール ID */
  protected override midModuleId(): string {
    return 'mid_commercial_glass';
  }

  /** @returns 柄 */
  protected override wallPattern(): WallPattern {
    return 'louver';
  }
}

/** 低い基壇の上に細い塔が載るビル */
export class PodiumTower extends SteppedOffice {
  /**
   * @param site 敷地
   * @returns 建てられるなら true
   */
  override fits(site: DesignSite): boolean {
    return Math.min(...site.span) >= 2 && site.heightMultiplier >= 1;
  }

  /**
   * @param heightMultiplier 高さ倍率
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected override midFloors(heightMultiplier: number, hash: number): number {
    return super.midFloors(heightMultiplier, hash) + PODIUM_EXTRA_FLOORS;
  }

  /**
   * @param floors 階数
   * @param site 条件
   * @returns 下から順のまとまり
   */
  protected override floorBlocks(floors: number, site: LayerSite): FloorBlock[] {
    const podium = floors >= 6 ? 1 + ((site.hash >> 4) % 2) : 1;
    const ratio = 0.16 + ((site.hash >> 5) % 4) * 0.02;
    return [
      { floors: podium, setback: 0 },
      { floors: floors - podium, setback: site.shortSide * ratio },
    ];
  }
}
