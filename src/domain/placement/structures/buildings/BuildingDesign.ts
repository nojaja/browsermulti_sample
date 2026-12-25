/**
 * 建物の型の基底クラス（building_variety §2）
 */
import {
  BUILDING_PALETTES,
  CROWN_HEIGHT,
  MAX_BUILDING_HEIGHT,
  MID_FLOOR_HEIGHT,
  ROOF_WEIGHTS,
  pickWeighted,
  type WeightedOption,
} from '../StructureCatalog';
import type { BuildingKind, FootprintShape, ProceduralBuildingLayer, RoofShape, WallPattern } from '../StructureTypes';

/** 建てる場所と大きさの条件 */
export interface DesignSite {
  /** 占有する配置ブロックの数 [幅, 奥行] */
  span: readonly [number, number];
  heightMultiplier: number;
}

/** 層を積むための条件 */
export interface LayerSite {
  /** 敷地の最低標高 [m] */
  minZ: number;
  /** 接地標高 [m] */
  baseZ: number;
  heightMultiplier: number;
  hash: number;
  /** 敷地の短辺 [m]（上階の後退量の基準） */
  shortSide: number;
}

/** 中層階のうち、同じ平面で積む階のまとまり */
export interface FloorBlock {
  floors: number;
  /** 四方への後退量 [m] */
  setback: number;
}

/** 中心と大きさで表す平面 */
export interface PlanRect {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** 層の共通部分 */
type LayerSpec = Pick<
  ProceduralBuildingLayer,
  'role' | 'moduleId' | 'height' | 'repeatY' | 'insetMeters' | 'wallPattern'
>;

/**
 * 層の後退量の記録（後退しない層には項目を付けない）
 * @param setback 後退量 [m]
 * @returns 層へ加える項目
 */
function setbackField(setback: number): { setbackMeters?: number } {
  return setback > 0 ? { setbackMeters: setback } : {};
}

/**
 * 建物の型。層を下から積む手順を共通とし、型ごとの違いを派生クラスで置き換える
 */
export abstract class BuildingDesign {
  /** 建物種別 */
  abstract readonly kind: BuildingKind;
  /** 庭に草を植えるか */
  readonly hasGarden: boolean = false;
  /** 斜めの道路に合わせて角を落とすか */
  readonly followsRoadAngle: boolean = true;
  /** 隣の棟に面した側面に窓を付けないか */
  readonly hasBlindSides: boolean = false;
  protected readonly baseModuleId: string = 'base_concrete';
  protected readonly groundModuleId: string = 'ground_shop';
  protected readonly groundHeight: number = 4.0;
  /** 1F の上に看板の付く低層階を持つか */
  protected readonly hasSignFloors: boolean = false;
  protected readonly midInset: number = 0.1;

  /**
   * 中層階のモジュール
   * @param hash ハッシュ値
   * @returns モジュール ID
   */
  protected abstract midModuleId(hash: number): string;

  /**
   * 中層階の階数（高さの上限を適用する前）
   * @param heightMultiplier 高さ倍率（0.5〜2.5）
   * @param hash ハッシュ値
   * @returns 階数
   */
  protected abstract midFloors(heightMultiplier: number, hash: number): number;

  /**
   * この型を建てられる敷地か
   * @param _site 敷地
   * @returns 建てられるなら true
   */
  fits(_site: DesignSite): boolean {
    return true;
  }

  /**
   * 平面の形
   * @param _span 占有する配置ブロックの数
   * @param _hash ハッシュ値
   * @returns 平面の形
   */
  footprintShape(_span: readonly [number, number], _hash: number): FootprintShape {
    return 'box';
  }

  /**
   * 敷地いっぱいの平面から、建物の平面を決める
   * @param lot 敷地（隣との余白を除いた範囲）
   * @param _hash ハッシュ値
   * @returns 平面
   */
  plan(lot: PlanRect, _hash: number): PlanRect {
    return lot;
  }

  /**
   * 表通りに沿って敷地を分ける数
   * @param _frontage 間口 [m]
   * @param _hash ハッシュ値
   * @returns 棟数
   */
  lotCount(_frontage: number, _hash: number): number {
    return 1;
  }

  /**
   * 屋根の形
   * @param hash ハッシュ値
   * @returns 屋根の形
   */
  roofShape(hash: number): RoofShape {
    return pickWeighted(this.roofWeights(), hash >> 3);
  }

  /**
   * 壁の色
   * @param hash ハッシュ値
   * @returns 色
   */
  wallColor(hash: number): number {
    const palette = this.palette();
    return palette[hash % palette.length];
  }

  /**
   * 建物の層（基礎・1F・低層・中層・屋上）を下から積む
   * @param roofShape 屋根の形
   * @param site 条件
   * @returns 層
   */
  buildLayers(roofShape: RoofShape, site: LayerSite): ProceduralBuildingLayer[] {
    const { baseZ, hash } = site;
    const layers: ProceduralBuildingLayer[] = [];
    let cursorZ = Math.min(site.minZ - 2.0, baseZ - 1.2);
    /**
     * 層を 1 つ積む
     * @param spec 層
     * @param setback 後退量 [m]
     */
    const stack = (spec: LayerSpec, setback = 0): void => {
      const { role, moduleId, height, repeatY, insetMeters, wallPattern } = spec;
      layers.push({
        role,
        moduleId,
        zBottom: cursorZ,
        height,
        repeatY,
        insetMeters: insetMeters + setback,
        ...setbackField(setback),
        ...(wallPattern ? { wallPattern } : {}),
      });
      cursorZ += height;
    };

    stack({ role: 'base', moduleId: this.baseModuleId, height: baseZ - cursorZ, repeatY: 1, insetMeters: 0 });
    cursorZ = baseZ;
    stack({ role: 'ground', moduleId: this.groundModuleId, height: this.groundHeight, repeatY: 1, insetMeters: 0 });
    const signFloors = this.signFloors(hash);
    if (signFloors > 0) {
      stack({
        role: 'lower',
        moduleId: 'lower_sign',
        height: signFloors * 3.4,
        repeatY: signFloors,
        insetMeters: 0.12,
      });
    }

    const crownHeight = roofShape === 'flat_parapet' || roofShape === 'stepped_crown' ? CROWN_HEIGHT : 0;
    const maxFloors = Math.floor((MAX_BUILDING_HEIGHT - (cursorZ - baseZ) - crownHeight + 1e-6) / MID_FLOOR_HEIGHT);
    const moduleId = this.midModuleId(hash);
    const midFloors = Math.min(this.midFloors(clampMultiplier(site), hash), maxFloors);
    const wallPattern = this.wallPattern(moduleId, 1 + signFloors + midFloors);
    const blocks = this.floorBlocks(midFloors, site);
    for (const { floors, setback } of blocks) {
      const height = floors * MID_FLOOR_HEIGHT;
      stack({ role: 'mid', moduleId, height, repeatY: floors, insetMeters: this.midInset, wallPattern }, setback);
    }
    if (crownHeight > 0) {
      const insetMeters = roofShape === 'stepped_crown' ? 0.65 : 0.15;
      const { setback } = blocks[blocks.length - 1];
      stack({ role: 'crown', moduleId: 'crown_parapet', height: crownHeight, repeatY: 1, insetMeters }, setback);
    }
    return layers;
  }

  /**
   * 1 階の上に載せる、看板の付く低層階の数
   * @param hash ハッシュ値
   * @returns 階数
   */
  private signFloors(hash: number): number {
    if (!this.hasSignFloors) return 0;
    return hash % 3 === 0 ? 2 : 1;
  }

  /**
   * 中層階の壁を計算で描く柄
   * @param _moduleId 中層階のモジュール
   * @param _totalFloors 1 階と看板階を含めた地上の階数
   * @returns 柄（モジュールの外装のままなら undefined）
   */
  protected wallPattern(_moduleId: string, _totalFloors: number): WallPattern | undefined {
    return undefined;
  }

  /**
   * 中層階を、同じ平面で積む階のまとまりに分ける
   * @param floors 階数
   * @param _site 条件
   * @returns 下から順のまとまり（1 つ以上）
   */
  protected floorBlocks(floors: number, _site: LayerSite): FloorBlock[] {
    return [{ floors, setback: 0 }];
  }

  /**
   * 屋根の形の重み
   * @returns 重み
   */
  protected roofWeights(): WeightedOption<RoofShape>[] {
    return ROOF_WEIGHTS[this.kind];
  }

  /**
   * 壁の色の候補
   * @returns 色
   */
  protected palette(): readonly number[] {
    return BUILDING_PALETTES[this.kind];
  }
}

/**
 * 階数の計算に使う高さ倍率（0.5〜2.5 に収める）
 * @param site 条件
 * @returns 高さ倍率
 */
function clampMultiplier(site: LayerSite): number {
  return Math.max(0.5, Math.min(2.5, site.heightMultiplier));
}
