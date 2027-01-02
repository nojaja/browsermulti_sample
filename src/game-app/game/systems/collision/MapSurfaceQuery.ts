import { type WalkSurfaceIndex, standingHeight } from '../../../../domain/road/walkSurface';
import type { TerrainSurface } from '../../../../domain/terrain/terrainSurface';
import {
  BIOME_LIST,
  type BiomeId,
  type BuildingCollisionBox,
  type CityMapData,
  ELEVATION_STEP_METERS,
  TileType,
} from '../../../../map/MapData';
import { BuildingBucketGrid, toBucketCoord } from './BuildingBucketGrid';
import { boxReferenceX, boxReferenceY, circleIntersectsConvexPolygon } from './MapCollisionGeometry';

/** MapCollisionQuery の生成オプション */
export interface MapCollisionQueryOptions {
  /** v3 マップの地形面（旧タイルマップは null） */
  terrain: TerrainSurface | null;
  /** v3 マップの地上の車道・歩道の上面（地形より上に貼られた描画面。旧タイルマップや道路なしは null） */
  walkSurface?: WalkSurfaceIndex | null;
  /** [0, 1) の乱数源（ワールドのシード付き乱数） */
  random: () => number;
  /** 乗車中車両の速度取得関数（カメラ先読み視界判定用、任意） */
  getVehicleVelocity?: (vehicleId: string) => { vx: number; vy: number } | undefined;
}

/** 直前に調べた地点と、地形・路面の高さ（まだ調べていない間は座標が NaN で、どの地点とも一致しない） */
interface LastElevation {
  x: number;
  y: number;
  /** 高さ指定の問い合わせのアクターの高さ（指定なしの組では使わない） */
  actorZ: number;
  value: number;
}

/** 地表・建物の高さと、タイル単位の静的障害物を照会する。 */
export class MapSurfaceQuery {
  /** 照会先と高さの計算条件を保持する。
   * @param map 都市マップ
   * @param options 地形と歩行面の参照情報
   */
  constructor(
    private readonly map: CityMapData,
    private readonly options: MapCollisionQueryOptions,
  ) {}

  /** v3 建物連続矩形の空間バケットキャッシュ */
  private buildingBuckets: BuildingBucketGrid | null = null;
  /** @returns 同期済みの建物の空間バケット */
  getBuildingBuckets(): BuildingBucketGrid | null {
    this.syncBuildingBuckets();
    return this.buildingBuckets;
  }
  /** 直前の高さ指定なしの結果（地形と路面は試合中に変わらない。壊れる建物の高さは含めない） */
  private readonly lastStreet: LastElevation = { x: NaN, y: NaN, actorZ: 0, value: 0 };
  /** 直前の高さ指定ありの結果 */
  private readonly lastLevel: LastElevation = { x: NaN, y: NaN, actorZ: 0, value: 0 };
  /** タイル単位の静的障害物クリアキャッシュ (0: 未検査, 1: 障害物なし, 2: 要詳細検査) */
  private tileClearCache: Uint8Array | null = null;
  private cachedBoxesRef: BuildingCollisionBox[] | undefined = undefined;

  /**
   * タイル座標がマップ範囲内か判定する
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @returns 範囲内なら true
   */
  isInMap(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < this.map.width && ty < this.map.height;
  }

  /**
   * ワールド座標タイル種別取得。
   * ワールド座標に対応するタイル種別を返し、マップ範囲外は建物タイルとして扱う。
   * 足元判定や水没・舗装状態の参照を共通化するため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns 該当位置のタイル種別
   */
  getTileAtWorld(wx: number, wy: number): TileType {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (!this.isInMap(tx, ty)) return TileType.BUILDING;
    return this.map.tiles[ty * this.map.width + tx] as TileType;
  }

  /**
   * ワールド座標バイオーム取得。
   * ワールド座標に対応するバイオームIDを返し、範囲外や未設定時はデフォルト値を返す。
   * 地域ごとの演出や環境判定を統一的に取得するため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns 該当位置のバイオームID
   */
  getBiomeAtWorld(wx: number, wy: number): BiomeId {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (!this.isInMap(tx, ty)) return 'shibuya_neon';
    const bIdx = this.map.biomes ? this.map.biomes[ty * this.map.width + tx] : 2;
    const list = this.map.biomeIds ?? BIOME_LIST;
    return (list[bIdx] as BiomeId | undefined) ?? (list[0] as BiomeId | undefined) ?? 'shibuya_neon';
  }

  /**
   * ワールド座標地面高度取得。
   * v3 マップでは描画している地形メッシュ（サブ区画の 2 三角形・崖のスロープ化を含む）と同じ高さを返す。
   * 地上の車道・歩道の上では、地形より上に貼られた描画面（車道 +0.25m・歩道 +0.32m）の高さを返す（高架の床版は除く）。
   * 旧タイルマップではタイルの基本標高とスロープ傾斜を補間する。
   * 段差や坂道上のキャラクター・車両・アイテムの高さを、見えている地面と一致させるため。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度（高架・取付道路上の判定用、省略時は地上のみ）
   * @returns 地面の高さ（メートル）
   */
  getGroundElevationAt(wx: number, wy: number, actorZ?: number): number {
    const baseElev = this.getBaseGroundElevationAt(wx, wy, actorZ);
    if (actorZ === undefined) return baseElev;
    const buildingTop = this.getBuildingTopAt(wx, wy, actorZ);
    return buildingTop !== null ? Math.max(buildingTop, baseElev) : baseElev;
  }

  /**
   * 建物・高架を除いた地形・道路の接地高さを返す
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度
   * @returns 基準地面高さ
   */
  private getBaseGroundElevationAt(wx: number, wy: number, actorZ?: number): number {
    const { terrain } = this.options;
    if (terrain) {
      return this.getTerrainAndRoadElevation(terrain, wx, wy, actorZ);
    }
    const ts = this.map.tileSize;
    const fx = wx / ts;
    const fy = wy / ts;
    const tx = Math.floor(fx);
    const ty = Math.floor(fy);
    if (!this.isInMap(tx, ty)) return 0;
    const i = ty * this.map.width + tx;
    const baseElev = this.map.baseElevations ? this.map.baseElevations[i] : 0;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    const u = Math.max(0, Math.min(1, fx - tx));
    const v = Math.max(0, Math.min(1, fy - ty));
    return (baseElev + this.computeSlopeOffset(slope, u, v)) * ELEVATION_STEP_METERS;
  }

  /**
   * 指定座標にある建物の屋上上面高さを返す（actorZ が屋上付近以上にある場合のみ有効）
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度（省略時は高さ条件なし）
   * @returns 屋上高さ [m]、該当建物がなければ null
   */
  getBuildingTopAt(wx: number, wy: number, actorZ?: number): number | null {
    this.syncBuildingBuckets();
    const list = this.buildingBuckets?.get(toBucketCoord(wx), toBucketCoord(wy));
    if (!list) return null;
    let bestTop: number | null = null;
    for (const box of list) {
      if (box.topZ === undefined || (actorZ !== undefined && actorZ < box.topZ - 0.5)) continue;
      if (!this.isPointInActiveBuildingBox(box, wx, wy)) continue;
      bestTop = bestTop === null ? box.topZ : Math.max(bestTop, box.topZ);
    }
    return bestTop;
  }

  /**
   * 指定座標が有効な建物矩形（および多角形）内部にあるか判定する
   * @param box 建物矩形
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns 内部にあれば true
   */
  private isPointInActiveBuildingBox(box: BuildingCollisionBox, wx: number, wy: number): boolean {
    if (wx < box.minX || wx > box.maxX || wy < box.minY || wy > box.maxY) return false;
    if (box.polygon && box.polygon.length >= 3 && !circleIntersectsConvexPolygon(wx, wy, 0.05, box.polygon)) {
      return false;
    }
    return this.isBoxReferenceOnBuildingTile(box);
  }

  /**
   * 建物ボックスの代表座標が建物タイル上か（破壊されたタイルのボックスは無効。タイルは毎回引く）
   * @param box 建物矩形
   * @returns 建物タイル上なら true
   */
  isBoxReferenceOnBuildingTile(box: BuildingCollisionBox): boolean {
    return this.getTileAtWorld(boxReferenceX(box), boxReferenceY(box)) === TileType.BUILDING;
  }

  /**
   * スロープ方向コードに応じたタイル内標高オフセットを返す
   * @param slope スロープ方向コード (1..4)
   * @param u タイル内正規化 X 座標 (0..1)
   * @param v タイル内正規化 Y 座標 (0..1)
   * @returns 標高オフセット比 (0..1)
   */
  private computeSlopeOffset(slope: number, u: number, v: number): number {
    if (slope === 1) return 1 - v;
    if (slope === 2) return u;
    if (slope === 3) return v;
    if (slope === 4) return 1 - u;
    return 0;
  }

  /**
   * 建物・橋脚タイル判定。
   * 指定タイル座標がマップ外、建物タイル、または破壊不能な橋脚列であるかを判定する。
   * 移動や弾丸の遮蔽判定における通行不可タイルの定義を一元化するため。
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @returns 通行不可な建物・橋脚タイルの場合は true
   */
  isBuildingTile(tx: number, ty: number): boolean {
    if (!this.isInMap(tx, ty)) return true;
    const i = ty * this.map.width + tx;
    if (this.map.tiles[i] === TileType.BUILDING) return true;
    // 首都高の橋脚列 (medianTiles === 3) は破壊不能な障害物として扱う
    if (this.map.medianTiles && this.map.medianTiles[i] === 3) return true;
    return false;
  }

  /**
   * 連続矩形の建物当たり判定キャッシュを最新化する
   */
  syncBuildingBuckets(): void {
    if (this.map.buildingBoxes === this.cachedBoxesRef) return;
    this.cachedBoxesRef = this.map.buildingBoxes;
    this.buildingBuckets = this.map.buildingBoxes ? BuildingBucketGrid.build(this.map.buildingBoxes) : null;
    this.tileClearCache = null;
  }

  /**
   * タイル単位の静的クリアキャッシュを初期化し、建物矩形・高架障害物と重なるタイルを要検査(2)としてマークする
   * @returns 初期化されたキャッシュ配列
   */
  private ensureTileClearCache(): Uint8Array {
    if (this.tileClearCache) return this.tileClearCache;
    const w = this.map.width;
    const h = this.map.height;
    const ts = this.map.tileSize;
    const invTs = 1 / ts;
    const cache = new Uint8Array(w * h);
    const boxes = this.map.buildingBoxes;
    if (boxes) {
      for (const b of boxes) {
        this.markClearCacheRect(cache, b.minX, b.maxX, b.minY, b.maxY, invTs, w, h);
      }
    }
    const ws = this.options.walkSurface;
    if (ws?.viaductPillars) {
      for (const p of ws.viaductPillars) {
        const hw = p.w * 0.5;
        const hd = p.d * 0.5;
        this.markClearCacheRect(cache, p.x - hw, p.x + hw, p.y - hd, p.y + hd, invTs, w, h);
      }
    }
    if (ws?.viaductBarriers) {
      this.markSegmentsInClearCache(cache, ws.viaductBarriers, invTs, w, h);
    }
    if (ws?.retainingWalls) {
      this.markSegmentsInClearCache(cache, ws.retainingWalls, invTs, w, h);
    }
    this.markBarriersInClearCache(cache);
    this.tileClearCache = cache;
    return cache;
  }

  /**
   * 立入禁止の柵とその内側にかかるタイルを、クリアキャッシュ上で要検査にマークする
   * @param cache キャッシュ配列
   */
  private markBarriersInClearCache(cache: Uint8Array): void {
    const { barriers, width, tileSize: ts } = this.map;
    if (!barriers) return;
    // タイルの中心から角までの距離と、高速判定を使う半径の上限 1.5m
    const reach = ts * Math.SQRT1_2 + 1.5;
    for (let i = 0; i < cache.length; i++) {
      const [tx, ty] = [i % width, Math.floor(i / width)];
      if (barriers.blocks((tx + 0.5) * ts, (ty + 0.5) * ts, reach)) cache[i] = 2;
    }
  }

  /**
   * 線分群が通るタイル範囲をクリアキャッシュ上で要検査にマークする
   * @param cache キャッシュ配列
   * @param segments 線分配列
   * @param invTs タイルサイズの逆数
   * @param w マップ幅
   * @param h マップ高さ
   */
  private markSegmentsInClearCache(
    cache: Uint8Array,
    segments: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>,
    invTs: number,
    w: number,
    h: number,
  ): void {
    for (const s of segments) {
      this.markClearCacheRect(
        cache,
        Math.min(s.x0, s.x1) - 0.5,
        Math.max(s.x0, s.x1) + 0.5,
        Math.min(s.y0, s.y1) - 0.5,
        Math.max(s.y0, s.y1) + 0.5,
        invTs,
        w,
        h,
      );
    }
  }

  /**
   * 指定矩形（+1.5m余白）と重なるタイルをキャッシュ上で要詳細検査(2)にマークする
   * @param cache キャッシュ配列
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @param invTs タイルサイズの逆数
   * @param w マップ幅
   * @param h マップ高さ
   */
  private markClearCacheRect(
    cache: Uint8Array,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    invTs: number,
    w: number,
    h: number,
  ): void {
    const pad = 1.5;
    const tx0 = Math.max(0, Math.floor((minX - pad) * invTs));
    const tx1 = Math.min(w - 1, Math.floor((maxX + pad) * invTs));
    const ty0 = Math.max(0, Math.floor((minY - pad) * invTs));
    const ty1 = Math.min(h - 1, Math.floor((maxY + pad) * invTs));
    // マップ外へ完全にはみ出た矩形は何もマークしない
    if (tx0 > tx1 || ty0 > ty1) return;
    for (let ty = ty0; ty <= ty1; ty++) {
      const row = ty * w;
      for (let tx = tx0; tx <= tx1; tx++) {
        cache[row + tx] = 2;
      }
    }
  }

  /**
   * 単一タイルが静的障害物・崖・スロープ・段差を持たない安全タイルかキャッシュ付きで判定する
   * @param tx タイル X
   * @param ty タイル Y
   * @returns 完全に安全なら true
   */
  isTileStaticallyClear(tx: number, ty: number): boolean {
    // マップ外・建物・橋脚列は毎回判定する（建物の破壊でタイルが変わるため、キャッシュしない）
    if (this.isBuildingTile(tx, ty)) return false;
    const cache = this.ensureTileClearCache();
    const idx = ty * this.map.width + tx;
    const state = cache[idx];
    if (state !== 0) return state === 1;
    if (this.map.slopeTiles && this.map.slopeTiles[idx] > 0) {
      cache[idx] = 2;
      return false;
    }
    const { terrain } = this.options;
    if (terrain) {
      const ts = this.map.tileSize;
      if (terrain.evaluate((tx + 0.5) * ts, (ty + 0.5) * ts).isCliffEdge) {
        cache[idx] = 2;
        return false;
      }
    } else if (this.map.baseElevations && this.map.baseElevations[idx] > 0) {
      cache[idx] = 2;
      return false;
    }
    cache[idx] = 1;
    return true;
  }

  /**
   * 地形表面と路面インデックスから実効接地高さを返す
   * @param terrain 地形表面
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度
   * @returns 接地高さ
   */
  private getTerrainAndRoadElevation(terrain: TerrainSurface, wx: number, wy: number, actorZ?: number): number {
    // 1 体の更新の中で、同じ地点を接地・空中判定・坂の判定が続けて調べる
    const last = actorZ === undefined ? this.lastStreet : this.lastLevel;
    const z = actorZ ?? 0;
    if (last.x === wx && last.y === wy && last.actorZ === z) return last.value;
    last.value = this.computeTerrainAndRoadElevation(terrain, wx, wy, actorZ);
    last.x = wx;
    last.y = wy;
    last.actorZ = z;
    return last.value;
  }

  /**
   * 地形と地上の路面のうち、接地する高さを求める
   * @param terrain 地形面
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param actorZ アクターの現在Z高度（省略時は地上のみ）
   * @returns 接地高さ
   */
  private computeTerrainAndRoadElevation(terrain: TerrainSurface, wx: number, wy: number, actorZ?: number): number {
    const ground = terrain.meshHeightAt(wx, wy);
    const ws = this.options.walkSurface;
    const paved =
      actorZ !== undefined && ws?.heightAtForZ ? ws.heightAtForZ(wx, wy, actorZ) : (ws?.heightAt(wx, wy) ?? null);
    return ws ? standingHeight(ws, wx, wy, paved, ground) : ground;
  }
}
