import type { ViaductBarrierSegment } from '../../../domain/road/viaductStructure';
import { type WalkSurfaceIndex, isBarrierAtHeight, standingHeight } from '../../../domain/road/walkSurface';
import type { RetainingWallDescriptor } from '../../../domain/schema/mapSchema';
import type { TerrainSurface } from '../../../domain/terrain/terrainSurface';
import { pointInPolygon } from '../../../map/MapCompiler';
import {
  BIOME_LIST,
  type BiomeId,
  type BuildingCollisionBox,
  type CityMapData,
  ELEVATION_STEP_METERS,
  TileType,
} from '../../../map/MapData';
import type { PlayerActor } from '../CharacterActor';
import { PLAYER_VISIBILITY_RADIUS } from '../constants';
import { BuildingBucketGrid, toBucketCoord } from './BuildingBucketGrid';
import { PillarBoxGrid } from './PillarBoxGrid';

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

type SpawnCandidate = { x: number; y: number; minDist: number } | null;
type SpawnSearchState = {
  outsideCandidates: Array<{ x: number; y: number }>;
  bestFallback: SpawnCandidate;
};

/**
 * マップのタイル種別・バイオーム・地面高度・スロープ接続・建物遮蔽および
 * 安全スポーン地点の探索を担当するクエリクラス。
 */
/** 空配列の共有定数（不要な配列アロケーション回避用） */
const EMPTY_BUILDING_BOXES: BuildingCollisionBox[] = [];

/**
 * 建物ボックスの有効性判定（TileType.BUILDING 確認）に使う内部代表座標の X（多角形は頂点の平均。オブジェクトを生成しない）
 * @param box 建物ボックス
 * @returns 代表座標 X
 */
function boxReferenceX(box: BuildingCollisionBox): number {
  const poly = box.polygon;
  if (poly && poly.length >= 3) {
    let sx = 0;
    for (const pt of poly) sx += pt[0];
    return sx / poly.length;
  }
  return (box.minX + box.maxX) * 0.5;
}

/**
 * 建物ボックスの有効性判定に使う内部代表座標の Y（boxReferenceX と対。オブジェクトを生成しない）
 * @param box 建物ボックス
 * @returns 代表座標 Y
 */
function boxReferenceY(box: BuildingCollisionBox): number {
  const poly = box.polygon;
  if (poly && poly.length >= 3) {
    let sy = 0;
    for (const pt of poly) sy += pt[1];
    return sy / poly.length;
  }
  return (box.minY + box.maxY) * 0.5;
}

/**
 * 円 (cx, cy, radius) と凸多角形が交差するか厳密に判定する（R面・斜め壁との隙間を無くすため）
 * @param cx 円中心 X
 * @param cy 円中心 Y
 * @param radius 円半径
 * @param poly 凸多角形頂点列
 * @returns 交差する場合は true
 */
function circleIntersectsConvexPolygon(
  cx: number,
  cy: number,
  radius: number,
  poly: ReadonlyArray<readonly [number, number]>,
): boolean {
  if (pointInPolygon(cx, cy, poly)) return true;
  const rSq = radius * radius;
  for (let i = 0; i < poly.length; i++) {
    // 分割代入は頂点ごとに反復子を作るため、添字で読む
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ax = a[0];
    const ay = a[1];
    const dx = b[0] - ax;
    const dy = b[1] - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / lenSq)) : 0;
    const distSq = (cx - (ax + dx * t)) ** 2 + (cy - (ay + dy * t)) ** 2;
    if (distSq < rSq) return true;
  }
  return false;
}

/** 擁壁・高架の壁の当たり判定の厚さの半分 [m] */
const WALL_HALF_THICKNESS = 0.15;

/** 平面の線分で表した壁 */
type WallSegment = Pick<ViaductBarrierSegment, 'x0' | 'y0' | 'x1' | 'y1'>;

/**
 * 範囲の中央に最も近い、壁に沿った位置
 * @param w 壁
 * @param minX 範囲の最小 X
 * @param maxX 範囲の最大 X
 * @param minY 範囲の最小 Y
 * @param maxY 範囲の最大 Y
 * @returns 壁に沿った位置（0〜1。範囲に掛からない壁・長さの無い壁は -1）
 */
function wallPositionInRect(w: WallSegment, minX: number, maxX: number, minY: number, maxY: number): number {
  // 大半の壁は離れているので、外接範囲から調べる
  if (maxX <= Math.min(w.x0, w.x1) - WALL_HALF_THICKNESS || minX >= Math.max(w.x0, w.x1) + WALL_HALF_THICKNESS)
    return -1;
  if (maxY <= Math.min(w.y0, w.y1) - WALL_HALF_THICKNESS || minY >= Math.max(w.y0, w.y1) + WALL_HALF_THICKNESS)
    return -1;
  const dx = w.x1 - w.x0;
  const dy = w.y1 - w.y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return -1;
  return Math.max(0, Math.min(1, (((minX + maxX) * 0.5 - w.x0) * dx + ((minY + maxY) * 0.5 - w.y0) * dy) / lenSq));
}

/**
 * 擁壁が、車両の高さで進路をふさぐか
 * @param w 擁壁
 * @param t 擁壁に沿った位置（0〜1）
 * @param actorZ 車両の高さ [m]
 * @returns ふさぐなら true
 */
function isWallAtHeight(w: RetainingWallDescriptor, t: number, actorZ: number): boolean {
  const zb = w.zBottom + ((w.zBottom1 ?? w.zBottom) - w.zBottom) * t;
  const zt = w.zTop + ((w.zTop1 ?? w.zTop) - w.zTop) * t;
  return actorZ >= zb - 0.5 && zt > actorZ + 0.65;
}

/**
 * マップのタイル種別・バイオーム・地面高度・スロープ接続・建物遮蔽および
 * 安全スポーン地点の探索を担当するクエリクラス。
 */
export class MapCollisionQuery {
  /** v3 地形の崖タイル判定キャッシュ（0: 未計算, 1: 崖なし, 2: 崖あり） */
  private v3CliffState: Uint8Array | null = null;
  /** v3 地形の崖タイル標高キャッシュ */
  private v3CliffZ: Float32Array | null = null;
  /** v3 建物連続矩形の空間バケットキャッシュ */
  private buildingBuckets: BuildingBucketGrid | null = null;
  /** タイル単位の静的障害物クリアキャッシュ (0: 未検査, 1: 障害物なし, 2: 要詳細検査) */
  private tileClearCache: Uint8Array | null = null;
  private readonly boxSeenBuf = new Set<BuildingCollisionBox>();
  private readonly boxResultBuf: BuildingCollisionBox[] = [];
  /** 高架橋脚の区画ごとの一覧（最初に使うときに作る） */
  private pillarGrid: PillarBoxGrid | null = null;
  /** 擁壁ごとの当たり判定の矩形（車両が近づいた擁壁の分だけ作る） */
  private readonly wallBoxes = new Map<WallSegment, BuildingCollisionBox>();
  /** 近くの擁壁を受け取る再利用バッファ */
  private readonly nearWallBuf: RetainingWallDescriptor[] = [];
  /** 近くの高架の壁を受け取る配列（使い回す） */
  private readonly nearBarrierBuf: ViaductBarrierSegment[] = [];
  /** buildingListsInRect の再利用バッファ */
  private readonly bucketListBuf: BuildingCollisionBox[][] = [];
  private cachedBoxesRef: BuildingCollisionBox[] | undefined = undefined;

  /**
   * マップ衝突クエリの初期化。
   * マップデータ・プレイヤー一覧取得関数・地形面・乱数源を保持する。
   * 地形・建物・可視範囲の判定ロジックをワールド状態から分離するため。
   * 地形面と乱数源は生成時に受け取り、グローバルなキャッシュや Math.random を参照しない（冪等性のため）。
   * @param map 都市マップデータ
   * @param getPlayers プレイヤー一覧を返すコールバック
   * @param options 地形面 (v3 マップ。無ければ旧タイル標高) と [0,1) の乱数源
   */
  constructor(
    private readonly map: CityMapData,
    private readonly getPlayers: () => Iterable<PlayerActor>,
    private readonly options: MapCollisionQueryOptions,
  ) {}

  /**
   * タイル座標がマップ範囲内か判定する
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @returns 範囲内なら true
   */
  private isInMap(tx: number, ty: number): boolean {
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
  private isBoxReferenceOnBuildingTile(box: BuildingCollisionBox): boolean {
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
  private syncBuildingBuckets(): void {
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
  private isTileStaticallyClear(tx: number, ty: number): boolean {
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
   * 単一建物矩形が指定円・高度で壁衝突を起こすか判定する
   * @param box 建物矩形
   * @param cx 中心 X
   * @param cy 中心 Y
   * @param radius 半径
   * @param currentZ 現在 Z 高度
   * @returns 衝突する場合 true
   */
  private isBuildingBoxBlocking(
    box: BuildingCollisionBox,
    cx: number,
    cy: number,
    radius: number,
    currentZ?: number,
  ): boolean {
    if (cx + radius <= box.minX || cx - radius >= box.maxX) return false;
    if (cy + radius <= box.minY || cy - radius >= box.maxY) return false;
    if (currentZ !== undefined && box.topZ !== undefined && currentZ >= box.topZ - 0.15) return false;
    if (box.polygon && box.polygon.length >= 3 && !circleIntersectsConvexPolygon(cx, cy, radius, box.polygon)) {
      return false;
    }
    return this.isBoxReferenceOnBuildingTile(box);
  }

  /**
   * 単一バケット内の建物矩形が指定円の外接範囲と交差するか判定する
   * @param list バケット内建物矩形配列
   * @param cx 中心 X
   * @param cy 中心 Y
   * @param radius 半径
   * @param currentZ 現在 Z 高度（屋上上空通過判定用）
   * @returns 建物矩形と重なる場合 true
   */
  private bucketHitsBuildingBox(
    list: BuildingCollisionBox[],
    cx: number,
    cy: number,
    radius: number,
    currentZ?: number,
  ): boolean {
    for (const box of list) {
      if (this.isBuildingBoxBlocking(box, cx, cy, radius, currentZ)) return true;
    }
    return false;
  }

  /**
   * 指定 AABB に重なる空でない空間バケットの建物配列を返す（by → bx の順）。
   * 戻り値は再利用バッファなので、呼び出し側は次のバケット検索までに読み終えること（入れ子で呼ばない）。
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @returns バケットごとの建物矩形配列
   */
  private buildingListsInRect(minX: number, maxX: number, minY: number, maxY: number): BuildingCollisionBox[][] {
    this.syncBuildingBuckets();
    const buf = this.bucketListBuf;
    if (!this.buildingBuckets) {
      buf.length = 0;
      return buf;
    }
    return this.buildingBuckets.listsInRect(minX, maxX, minY, maxY, buf);
  }

  /**
   * 連続矩形の建物当たり判定と交差するか調べる（ボックス中心が BUILDING である箇所のみ有効）。
   * 1 ティックに千回以上呼ばれるため、小数の範囲を別の関数へ渡さず（渡すたびに値の入れ物が作られる）、バケットの整数座標で回す。
   * @param cx 中心 X
   * @param cy 中心 Y
   * @param radius 半径
   * @param currentZ 現在 Z 高度（屋上上空通過判定用）
   * @returns 建物矩形と重なる場合 true
   */
  private hitsBuildingBox(cx: number, cy: number, radius: number, currentZ?: number): boolean {
    this.syncBuildingBuckets();
    const grid = this.buildingBuckets;
    if (!grid) return false;
    const bx0 = grid.clampBx(toBucketCoord(cx - radius));
    const bx1 = grid.clampBx(toBucketCoord(cx + radius));
    const by1 = grid.clampBy(toBucketCoord(cy + radius));
    for (let by = grid.clampBy(toBucketCoord(cy - radius)); by <= by1; by++) {
      for (let bx = bx0; bx <= bx1; bx++) {
        const list = grid.get(bx, by);
        if (list && this.bucketHitsBuildingBox(list, cx, cy, radius, currentZ)) return true;
      }
    }
    return false;
  }

  /**
   * 1 つの空間バケット内の有効な建物矩形を結果配列へ収集する
   * @param list バケット内矩形配列
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @param seen 重複判定集合
   * @param result 出力配列
   */
  private collectActiveBoxesInBucket(
    list: BuildingCollisionBox[] | undefined,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    seen: Set<BuildingCollisionBox>,
    result: BuildingCollisionBox[],
  ): void {
    if (!list) return;
    for (const box of list) {
      if (seen.has(box)) continue;
      if (maxX <= box.minX || minX >= box.maxX || maxY <= box.minY || minY >= box.maxY) continue;
      if (!this.isBoxReferenceOnBuildingTile(box)) continue;
      seen.add(box);
      result.push(box);
    }
  }

  /**
   * 高架橋脚矩形のうち指定範囲・高度帯に重なるものを結果配列へ追加する
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @param actorZ 車両の現在 Z 高度
   * @param result 出力配列
   */
  private collectPillarBoxesNear(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    actorZ: number,
    result: BuildingCollisionBox[],
  ): void {
    const pillars = this.options.walkSurface?.viaductPillars;
    if (!pillars) return;
    this.pillarGrid ??= new PillarBoxGrid(pillars);
    for (const { box, zBottom, zTop } of this.pillarGrid.near(minX, maxX, minY, maxY)) {
      if (maxX <= box.minX || minX >= box.maxX || maxY <= box.minY || minY >= box.maxY) continue;
      if (actorZ >= zBottom - 0.5 && actorZ < zTop) result.push(box);
    }
  }

  /**
   * 壁 1 枚を、壁の向きに沿った薄い矩形にする（壁は動かないため、作った矩形を使い回す）
   * @param w 壁（長さが 0 でないもの）
   * @returns 当たり判定の矩形
   */
  private wallBox(w: WallSegment): BuildingCollisionBox {
    const cached = this.wallBoxes.get(w);
    if (cached) return cached;
    const dx = w.x1 - w.x0;
    const dy = w.y1 - w.y0;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = (-dy / len) * WALL_HALF_THICKNESS;
    const ny = (dx / len) * WALL_HALF_THICKNESS;
    const box: BuildingCollisionBox = {
      minX: Math.min(w.x0, w.x1) - WALL_HALF_THICKNESS,
      maxX: Math.max(w.x0, w.x1) + WALL_HALF_THICKNESS,
      minY: Math.min(w.y0, w.y1) - WALL_HALF_THICKNESS,
      maxY: Math.max(w.y0, w.y1) + WALL_HALF_THICKNESS,
      polygon: [
        [w.x0 - nx, w.y0 - ny],
        [w.x1 - nx, w.y1 - ny],
        [w.x1 + nx, w.y1 + ny],
        [w.x0 + nx, w.y0 + ny],
      ],
    };
    this.wallBoxes.set(w, box);
    return box;
  }

  /**
   * 壁の当たり判定の矩形を、まだ無ければ結果配列へ足す（空間の区切りをまたぐ壁は複数回渡される）
   * @param w 壁（長さが 0 でないもの）
   * @param result 出力配列
   */
  private addWallBox(w: WallSegment, result: BuildingCollisionBox[]): void {
    const box = this.wallBox(w);
    if (!result.includes(box)) result.push(box);
  }

  /**
   * 高架の壁（壁高欄・防音壁・取付道路の側面の壁）のうち、指定範囲・高度帯に重なるものを結果配列へ追加する
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @param actorZ 車両の現在 Z 高度
   * @param result 出力配列
   */
  private collectBarrierBoxesNear(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    actorZ: number,
    result: BuildingCollisionBox[],
  ): void {
    const barriers = this.nearBarrierBuf;
    const count = this.options.walkSurface?.writeViaductBarriersNear?.(minX, maxX, minY, maxY, barriers) ?? 0;
    for (let i = 0; i < count; i++) {
      const b = barriers[i];
      // 高架の下を走る車が大半なので、高さから調べる
      if (!isBarrierAtHeight(b, actorZ) || wallPositionInRect(b, minX, maxX, minY, maxY) < 0) continue;
      this.addWallBox(b, result);
    }
  }

  /**
   * 道路ギャップ擁壁のうち指定範囲・高度帯に重なるものを薄い回転矩形として結果配列へ追加する
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @param actorZ 車両の現在 Z 高度
   * @param result 出力配列
   */
  private collectRetainingWallBoxesNear(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    actorZ: number,
    result: BuildingCollisionBox[],
  ): void {
    const walls = this.nearWallBuf;
    const count = this.options.walkSurface?.writeRetainingWallsNear?.(minX, maxX, minY, maxY, walls) ?? 0;
    for (let i = 0; i < count; i++) {
      const w = walls[i];
      const t = wallPositionInRect(w, minX, maxX, minY, maxY);
      if (t >= 0 && isWallAtHeight(w, t, actorZ)) this.addWallBox(w, result);
    }
  }

  /**
   * 指定 AABB に重なる有効な連続建物矩形・高架橋脚・擁壁・高架の壁を取得する（車両 SAT 当たり判定用）
   * @param minX AABB 最小 X
   * @param maxX AABB 最大 X
   * @param minY AABB 最小 Y
   * @param maxY AABB 最大 Y
   * @param actorZ 車両の現在 Z 高度（省略時は建物矩形のみ）
   * @returns 重なる矩形の配列（重複除去済み）
   */
  getActiveBuildingBoxesNear(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    actorZ?: number,
  ): BuildingCollisionBox[] {
    const seen = this.boxSeenBuf;
    const result = this.boxResultBuf;
    seen.clear();
    result.length = 0;
    for (const list of this.buildingListsInRect(minX, maxX, minY, maxY)) {
      this.collectActiveBoxesInBucket(list, minX, maxX, minY, maxY, seen, result);
    }
    if (actorZ !== undefined) {
      this.collectPillarBoxesNear(minX, maxX, minY, maxY, actorZ, result);
      this.collectRetainingWallBoxesNear(minX, maxX, minY, maxY, actorZ, result);
      this.collectBarrierBoxesNear(minX, maxX, minY, maxY, actorZ, result);
    }
    return result.length > 0 ? result : EMPTY_BUILDING_BOXES;
  }

  /**
   * スロープ出口接続判定。
   * 指定タイルの隣接方向にスロープが存在し、かつ対象領域がそのスロープに重なっているかを判定する。
   * スロープから高架・段差上へ乗り上げる際の誤った壁衝突を防ぐため。
   * @param tx 判定対象タイルX座標
   * @param ty 判定対象タイルY座標
   * @param refX 判定対象のワールドX座標
   * @param refY 判定対象のワールドY座標
   * @param radius 判定対象の衝突半径
   * @returns スロープと接続して進入可能な場合は true
   */
  isSlopeExitConnected(tx: number, ty: number, refX: number, refY: number, radius: number): boolean {
    const slopeTiles = this.map.slopeTiles;
    if (!slopeTiles) return false;
    const ts = this.map.tileSize;
    const w = this.map.width;
    /**
     * 隣接スロープタイル重なり確認。
     * 指定タイルが期待方向のスロープであり、対象領域と重なっているかを返す。
     * 4方向の隣接チェックで同じ境界計算を重複させないため。
     * @param sx 隣接タイルX座標
     * @param sy 隣接タイルY座標
     * @param expectedDir 接続に必要なスロープ方向コード
     * @returns スロープに重なっている場合は true
     */
    const checkSlopeTile = (sx: number, sy: number, expectedDir: number) => {
      if (!this.isInMap(sx, sy)) return false;
      if (slopeTiles[sy * w + sx] !== expectedDir) return false;
      // 車両・プレイヤーの領域がそのスロープタイルに重なっているか
      const minX = sx * ts - radius;
      const maxX = (sx + 1) * ts + radius;
      const minY = sy * ts - radius;
      const maxY = (sy + 1) * ts + radius;
      return refX >= minX && refX <= maxX && refY >= minY && refY <= maxY;
    };
    return (
      checkSlopeTile(tx - 1, ty, 2) ||
      checkSlopeTile(tx + 1, ty, 4) ||
      checkSlopeTile(tx, ty - 1, 3) ||
      checkSlopeTile(tx, ty + 1, 1)
    );
  }

  /**
   * タイル (tx, ty) 内または境界の地形セル境界に 0.65m を超える不連続な崖段差があるか判定する
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param ts タイルサイズ [m]
   * @param terrain v3 地形サーフェス
   * @returns 不連続な段差があれば true
   */
  private hasCliffDropOnTileBoundary(tx: number, ty: number, ts: number, terrain: TerrainSurface): boolean {
    const x0 = tx * ts;
    const x1 = (tx + 1) * ts;
    const y0 = ty * ts;
    const y1 = (ty + 1) * ts;
    const mx = x0 + ts * 0.5;
    const my = y0 + ts * 0.5;
    const eps = 0.05;
    // 25m 地形セル境界がタイル内に含まれる場合はその境界を優先検査し、タイル端も併せて確認する
    const cellX = Math.round(mx / 25) * 25;
    const cellY = Math.round(my / 25) * 25;
    const checkX = cellX >= x0 && cellX <= x1 ? cellX : x0;
    const checkY = cellY >= y0 && cellY <= y1 ? cellY : y0;
    return (
      Math.abs(terrain.meshHeightAt(checkX + eps, my) - terrain.meshHeightAt(checkX - eps, my)) > 0.65 ||
      Math.abs(terrain.meshHeightAt(x1 - eps, my) - terrain.meshHeightAt(x1 + eps, my)) > 0.65 ||
      Math.abs(terrain.meshHeightAt(mx, checkY + eps) - terrain.meshHeightAt(mx, checkY - eps)) > 0.65 ||
      Math.abs(terrain.meshHeightAt(mx, y1 - eps) - terrain.meshHeightAt(mx, y1 + eps)) > 0.65
    );
  }

  /**
   * v3 地形の崖タイル遮蔽判定（タイルごとに計算結果をキャッシュ）。
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param currentZ 現在のZ高度
   * @param terrain v3 地形サーフェス
   * @returns 進入不可の場合は true
   */
  private isV3CliffBlocked(tx: number, ty: number, currentZ: number, terrain: TerrainSurface): boolean {
    const idx = ty * this.map.width + tx;
    let cliffState = this.v3CliffState;
    let cliffZ = this.v3CliffZ;
    if (!cliffState || !cliffZ) {
      const len = this.map.width * this.map.height;
      cliffState = new Uint8Array(len);
      cliffZ = new Float32Array(len);
      this.v3CliffState = cliffState;
      this.v3CliffZ = cliffZ;
    }
    let state = cliffState[idx];
    if (state === 0) {
      const ts = this.map.tileSize;
      const evalRes = terrain.evaluate((tx + 0.5) * ts, (ty + 0.5) * ts);
      const isActualCliff = evalRes.isCliffEdge && this.hasCliffDropOnTileBoundary(tx, ty, ts, terrain);
      state = isActualCliff ? 2 : 1;
      cliffZ[idx] = evalRes.z;
      cliffState[idx] = state;
    }
    return state === 2 && cliffZ[idx] > currentZ + 0.65;
  }

  /**
   * 高度考慮タイル遮蔽判定。
   * 建物判定に加え、現在高度より一定以上高いフラットタイルへの進入可否をスロープ接続を考慮して判定する。
   * 高架下から高架側面へのすり抜けを防ぎつつスロープ経由の進入を許可するため。
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param currentZ 現在のZ高度
   * @param refX 判定対象のワールドX座標
   * @param refY 判定対象のワールドY座標
   * @param radius 衝突半径
   * @returns 進入不可の場合は true
   */
  /**
   * バケット内建物ボックス群から指定矩形に重なる最大屋上高さを取得する
   * @param list バケット内建物矩形配列
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @param bestTop 現在の最大高さ
   * @returns 更新された最大高さ
   */
  private findMaxTopInBucket(
    list: BuildingCollisionBox[] | undefined,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    bestTop: number | null,
  ): number | null {
    if (!list) return bestTop;
    let best = bestTop;
    for (const box of list) {
      if (box.topZ === undefined) continue;
      if (maxX <= box.minX || minX >= box.maxX || maxY <= box.minY || minY >= box.maxY) continue;
      best = best === null ? box.topZ : Math.max(best, box.topZ);
    }
    return best;
  }

  /**
   * 指定タイル範囲に重なる有効な建物ボックスの最大屋上高さを返す
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @returns 最大屋上高さ [m]（topZ 付き建物が無ければ null）
   */
  private getBuildingTopInTile(tx: number, ty: number): number | null {
    const ts = this.map.tileSize;
    const minX = tx * ts;
    const maxX = minX + ts;
    const minY = ty * ts;
    const maxY = minY + ts;
    let bestTop: number | null = null;
    for (const list of this.buildingListsInRect(minX, maxX, minY, maxY)) {
      bestTop = this.findMaxTopInBucket(list, minX, maxX, minY, maxY, bestTop);
    }
    return bestTop;
  }

  /**
   * 単一座標点の建物・段差・崖による Z 高度別進入不可判定
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param currentZ 現在のZ高度
   * @param refX 判定対象のワールドX座標
   * @param refY 判定対象のワールドY座標
   * @param radius 衝突半径
   * @returns 進入不可の場合は true
   */
  isTileBlockedForZ(tx: number, ty: number, currentZ: number, refX?: number, refY?: number, radius = 0.5): boolean {
    if (this.isBuildingTile(tx, ty)) {
      const bTop = this.getBuildingTopInTile(tx, ty);
      return !(bTop !== null && currentZ >= bTop - 0.15);
    }
    const { terrain } = this.options;
    if (terrain) {
      return this.isV3CliffBlocked(tx, ty, currentZ, terrain);
    }
    return this.isLegacyStepBlocked(tx, ty, currentZ, refX, refY, radius);
  }

  /**
   * 旧タイル地形の段差判定（スロープの出口とつながっていれば進入できる）
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param currentZ 現在のZ高度
   * @param refX 判定対象のワールドX座標
   * @param refY 判定対象のワールドY座標
   * @param radius 衝突半径
   * @returns 進入不可の場合は true
   */
  private isLegacyStepBlocked(
    tx: number,
    ty: number,
    currentZ: number,
    refX: number | undefined,
    refY: number | undefined,
    radius: number,
  ): boolean {
    const i = ty * this.map.width + tx;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    if (slope === 0 && this.map.baseElevations) {
      const tileZ = this.map.baseElevations[i] * ELEVATION_STEP_METERS;
      if (tileZ > currentZ + 0.65) {
        return !(refX !== undefined && refY !== undefined && this.isSlopeExitConnected(tx, ty, refX, refY, radius));
      }
    }
    return false;
  }

  /**
   * 四隅のうち同じタイルで共有できる判定をまとめる。坂の高さだけは各点で調べる。
   * @param wx 基準中心のX座標
   * @param wy 基準中心のY座標
   * @param radius 衝突半径
   * @param currentZ 現在の高さ（省略時は建物判定のみ）
   * @returns 進入不可の場合は true
   */
  private areCornersBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    // 境界付近の丸めを従来のサンプル点判定と揃えるため、逆数乗算ではなく除算する。
    const ts = this.map.tileSize;
    const x0 = Math.floor((wx - radius) / ts);
    const x1 = Math.floor((wx + radius) / ts);
    const y0 = Math.floor((wy - radius) / ts);
    const y1 = Math.floor((wy + radius) / ts);
    const topLeft = this.checkSingleTileBlocked(x0, y0, wx, wy, radius, currentZ);
    if (this.isCornerBlocked(topLeft, wx - radius, wy - radius, currentZ)) return true;
    const topRight = x0 === x1 ? topLeft : this.checkSingleTileBlocked(x1, y0, wx, wy, radius, currentZ);
    if (this.isCornerBlocked(topRight, wx + radius, wy - radius, currentZ)) return true;
    const bottomLeft = y0 === y1 ? topLeft : this.checkSingleTileBlocked(x0, y1, wx, wy, radius, currentZ);
    if (this.isCornerBlocked(bottomLeft, wx - radius, wy + radius, currentZ)) return true;
    const bottomRight =
      y0 === y1 ? topRight : x0 === x1 ? bottomLeft : this.checkSingleTileBlocked(x1, y1, wx, wy, radius, currentZ);
    return this.isCornerBlocked(bottomRight, wx + radius, wy + radius, currentZ);
  }

  /**
   * タイル判定が未確定の坂に限り、頂点の高さを照合する。
   * @param blocked タイルの遮蔽判定（坂は null）
   * @param x 頂点のX座標
   * @param y 頂点のY座標
   * @param currentZ 現在の高さ
   * @returns 頂点が遮蔽される場合は true
   */
  private isCornerBlocked(blocked: boolean | null, x: number, y: number, currentZ?: number): boolean {
    return blocked ?? (currentZ !== undefined && this.getGroundElevationAt(x, y) > currentZ + 0.65);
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
    const ground = terrain.meshHeightAt(wx, wy);
    const ws = this.options.walkSurface;
    const paved =
      actorZ !== undefined && ws?.heightAtForZ ? ws.heightAtForZ(wx, wy, actorZ) : (ws?.heightAt(wx, wy) ?? null);
    return ws ? standingHeight(ws, wx, wy, paved, ground) : ground;
  }

  /**
   * 単一タイル内に完全に収まる点の遮蔽判定を行う（スロープがない場合は4隅判定を省略）
   * @param tx タイル X
   * @param ty タイル Y
   * @param wx 中心ワールドX座標
   * @param wy 中心ワールドY座標
   * @param radius 衝突半径
   * @param currentZ 現在のZ高度
   * @returns 遮蔽状態（false のみ確定、null は4隅判定へフォールバック）
   */
  private checkSingleTileBlocked(
    tx: number,
    ty: number,
    wx: number,
    wy: number,
    radius: number,
    currentZ?: number,
  ): boolean | null {
    if (currentZ === undefined) {
      return this.isBuildingTile(tx, ty);
    }
    if (this.isTileBlockedForZ(tx, ty, currentZ, wx, wy, radius)) {
      return true;
    }
    const hasSlope = this.map.slopeTiles && this.map.slopeTiles[ty * this.map.width + tx] > 0;
    return hasSlope ? null : false;
  }

  /**
   * 円の外接矩形が重なるすべてのタイルが静的に安全か判定する（タイル境界をまたぐ位置の高速判定）。
   * タイルの範囲は areCornersBlocked と同じ除算で求め、境界付近の丸めを詳細判定と揃える。
   * @param wx 中心ワールドX座標
   * @param wy 中心ワールドY座標
   * @param radius 衝突半径（1.5m 以下）
   * @param currentZ 現在のZ高度（省略時は建物判定のみ）
   * @returns 詳細判定を省いて非遮蔽と確定できる場合は true
   */
  private areOverlappedTilesClear(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    // 旧タイル地形で標高 0m より 0.65m を超えて低い位置は、平地も段差として遮るため詳細判定へ回す
    if (!this.options.terrain && currentZ !== undefined && !(currentZ >= -0.65)) return false;
    // NaN の座標は 1 タイルも調べずに安全とみなさないよう、詳細判定（マップ外として遮る）へ回す
    if (Number.isNaN(wx + wy + radius)) return false;
    const ts = this.map.tileSize;
    const x1 = Math.floor((wx + radius) / ts);
    const y1 = Math.floor((wy + radius) / ts);
    for (let ty = Math.floor((wy - radius) / ts); ty <= y1; ty++) {
      for (let tx = Math.floor((wx - radius) / ts); tx <= x1; tx++) {
        if (!this.isTileStaticallyClear(tx, ty)) return false;
      }
    }
    return true;
  }

  /**
   * 矩形四隅遮蔽判定。
   * 中心座標と半径からなる4頂点について建物や段差による進入可否を判定する。
   * キャラクターや車両の平面移動時の壁・段差衝突を高速に判定するため。
   * @param wx 中心ワールドX座標
   * @param wy 中心ワールドY座標
   * @param radius 衝突半径
   * @param currentZ 現在のZ高度（省略時は建物判定のみ）
   * @returns いずれかの頂点が遮蔽されている場合は true
   */
  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    this.syncBuildingBuckets();
    const invTs = 1 / this.map.tileSize;
    const tx0 = Math.floor((wx - radius) * invTs);
    const tx1 = Math.floor((wx + radius) * invTs);
    const ty0 = Math.floor((wy - radius) * invTs);
    const ty1 = Math.floor((wy + radius) * invTs);
    const sameTile = tx0 === tx1 && ty0 === ty1;
    if (
      radius <= 1.5 &&
      (sameTile ? this.isTileStaticallyClear(tx0, ty0) : this.areOverlappedTilesClear(wx, wy, radius, currentZ))
    ) {
      return false;
    }
    if (this.hitsViaductOrBuildingBox(wx, wy, radius, currentZ)) {
      return true;
    }
    if (sameTile) {
      const single = this.checkSingleTileBlocked(tx0, ty0, wx, wy, radius, currentZ);
      if (single !== null) return single;
      return (
        this.isCornerBlocked(null, wx - radius, wy - radius, currentZ) ||
        this.isCornerBlocked(null, wx + radius, wy - radius, currentZ) ||
        this.isCornerBlocked(null, wx - radius, wy + radius, currentZ) ||
        this.isCornerBlocked(null, wx + radius, wy + radius, currentZ)
      );
    }
    return this.areCornersBlocked(wx, wy, radius, currentZ);
  }

  /**
   * 立入禁止の柵・高架の壁高欄・橋脚または連続建物矩形と重なるか判定する
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radius 半径
   * @param currentZ 現在 Z
   * @returns 衝突する場合 true
   */
  private hitsViaductOrBuildingBox(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    if (this.map.barriers?.blocks(wx, wy, radius)) return true;
    if (currentZ !== undefined) {
      const ws = this.options.walkSurface;
      if (ws?.isViaductBlocked?.(wx, wy, currentZ, radius) || ws?.isRetainingWallBlocked?.(wx, wy, currentZ, radius)) {
        return true;
      }
    }
    return this.hitsBuildingBox(wx, wy, radius, currentZ);
  }

  /**
   * 指定位置・高度がガードレールに遮られているか判定する
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radius 衝突半径
   * @param currentZ 現在 Z 高度
   * @returns ガードレールに衝突する場合 true
   */
  isGuardrailBlocked(wx: number, wy: number, radius: number, currentZ: number): boolean {
    return Boolean(this.options.walkSurface?.isGuardrailBlocked?.(wx, wy, currentZ, radius));
  }

  /**
   * 最寄りプレイヤー距離算出。
   * 指定座標から除外対象を除く全プレイヤーまでの最短水平距離を返す。
   * 可視範囲外判定や安全スポーン地点の評価に利用するため。
   * @param x 基準X座標
   * @param y 基準Y座標
   * @param excludePlayerId 除外するプレイヤーID
   * @returns 最短距離（対象がいない場合は Infinity）
   */
  minDistanceToPlayers(x: number, y: number, excludePlayerId?: string): number {
    let minDist = Infinity;
    for (const other of this.getPlayers()) {
      if (excludePlayerId && other.id === excludePlayerId) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      minDist = Math.min(minDist, d);
    }
    return minDist;
  }

  /**
   * 指定座標が特定プレイヤーの現在・先読みカメラ視界内に入っているか判定する
   * @param other 対象プレイヤー
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param rSq 基本可視半径の2乗
   * @returns 視界内であれば true
   */
  private isPointInPlayerView(other: PlayerActor, x: number, y: number, rSq: number): boolean {
    const dx = other.x - x;
    const dy = other.y - y;
    if (dx * dx + dy * dy <= rSq) return true;

    const vehVel = other.vehicleId ? this.options.getVehicleVelocity?.(other.vehicleId) : undefined;
    const vx = vehVel ? vehVel.vx : other.vx;
    const vy = vehVel ? vehVel.vy : other.vy;
    const speed = Math.hypot(vx, vy);
    if (!vehVel && speed <= 0.5) return false;

    const inVeh = Boolean(vehVel);
    const lookAhead = inVeh ? 0.45 : 0.15;
    const camX = other.x + vx * lookAhead;
    const camY = other.y + vy * lookAhead;
    const camH = Math.min(64, (inVeh ? 36 : 20.8) + speed * (inVeh ? 0.9 : 0.72));
    const viewRadius = Math.max(PLAYER_VISIBILITY_RADIUS, camH * 0.95);
    const cdx = camX - x;
    const cdy = camY - y;
    return cdx * cdx + cdy * cdy <= viewRadius * viewRadius;
  }

  /**
   * 全プレイヤー可視範囲外判定。
   * 指定座標がすべてのプレイヤー（生存・リスポーン待機中を含む）の可視範囲外か判定する。
   * NPCや車両の出現・消滅時にプレイヤーの視界内で突然発生しないようにするため。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param excludePlayerId 除外するプレイヤーID
   * @returns 全プレイヤーの可視範囲外であれば true
   */
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean {
    const rSq = PLAYER_VISIBILITY_RADIUS * PLAYER_VISIBILITY_RADIUS;
    for (const other of this.getPlayers()) {
      if (excludePlayerId && other.id === excludePlayerId) continue;
      if (this.isPointInPlayerView(other, x, y, rSq)) return false;
    }
    return true;
  }

  /**
   * 座標が建物・段差・境界外と重ならずアクターのリスポーンに安全か判定する
   * @param x 候補 X 座標
   * @param y 候補 Y 座標
   * @returns 安全なら true
   */
  private isSafeForActorSpawn(x: number, y: number): boolean {
    const pb = this.map.playableBounds;
    if (pb?.hasBorder && (x < pb.minX + 0.6 || x > pb.maxX - 0.6 || y < pb.minY + 0.6 || y > pb.maxY - 0.6)) {
      return false;
    }
    return !this.isPointBlocked(x, y, 0.6, this.getGroundElevationAt(x, y));
  }

  /**
   * スポーン候補点の安全度評価更新。
   * 候補座標と他プレイヤーの最短距離を算出し、可視範囲外・フォールバックの最適候補を更新する。
   * 固定スポーンと歩道タイルの両方で同一の評価ロジックを共有し重複を防ぐため切り出している。
   * @param x 候補X座標
   * @param y 候補Y座標
   * @param excludePlayerId 除外するプレイヤーID
   * @param state 現在の最適候補状態
   */
  private evaluateSpawnCandidate(
    x: number,
    y: number,
    excludePlayerId: string | undefined,
    state: SpawnSearchState,
  ): void {
    if (!this.isSafeForActorSpawn(x, y)) return;
    const minDist = this.minDistanceToPlayers(x, y, excludePlayerId);
    if (!state.bestFallback || minDist > state.bestFallback.minDist) {
      state.bestFallback = { x, y, minDist };
    }
    if (minDist > PLAYER_VISIBILITY_RADIUS) {
      state.outsideCandidates.push({ x, y });
    }
  }

  /**
   * 歩道・公園タイルからの安全スポーン探索。
   * 固定スポーン地点がすべて可視範囲内の場合にマップ内の歩行可能タイルを走査する。
   * selectSafeSpawnPoint の二重ループを分離して複雑度を抑えるため切り出している。
   * @param excludePlayerId 除外するプレイヤーID
   * @param state 現在の最適候補状態
   */
  private searchWalkableTilesForSpawn(excludePlayerId: string | undefined, state: SpawnSearchState): void {
    const { width, height, tileSize, tiles } = this.map;
    for (let ty = 2; ty < height - 2; ty++) {
      for (let tx = 2; tx < width - 2; tx++) {
        const tile = tiles[ty * width + tx];
        if (tile !== TileType.SIDEWALK && tile !== TileType.PARK) continue;
        this.evaluateSpawnCandidate((tx + 0.5) * tileSize, (ty + 0.5) * tileSize, excludePlayerId, state);
      }
    }
  }

  /**
   * 候補配列からランダムに1つの座標を選択する。
   * @param candidates 候補座標配列
   * @returns ランダムに選ばれた座標
   */
  private pickRandomSpawn(candidates: ReadonlyArray<{ x: number; y: number }>): { x: number; y: number } {
    const idx = Math.floor(this.options.random() * candidates.length);
    return candidates[idx] ?? candidates[0];
  }

  /**
   * 安全スポーン地点選択。
   * 初回スポーンを含め、すべての他プレイヤーの可視範囲外（> PLAYER_VISIBILITY_RADIUS）の安全スポーン地点からランダムに選択する。
   * 固定地点への偏りやリスポーン直後の不意打ち・視界内出現を防ぐため。
   * @param excludePlayerId 除外するプレイヤーID
   * @returns 選択されたスポーン座標
   */
  selectSafeSpawnPoint(excludePlayerId?: string): { x: number; y: number } {
    // 安全でない固定地点は evaluateSpawnCandidate が除外する。
    // 他プレイヤーがいなければ全候補の最短距離が Infinity となり、安全な固定地点がそのまま可視範囲外候補になる
    const state: SpawnSearchState = {
      outsideCandidates: [],
      bestFallback: null,
    };

    for (const sp of this.map.spawnPoints) {
      this.evaluateSpawnCandidate(sp.x, sp.y, excludePlayerId, state);
    }

    if (state.outsideCandidates.length > 0) {
      return this.pickRandomSpawn(state.outsideCandidates);
    }

    // 固定スポーン候補がすべて可視範囲内または建物内の場合はマップ内の歩道・公園タイルから探索
    this.searchWalkableTilesForSpawn(excludePlayerId, state);

    if (state.outsideCandidates.length > 0) {
      return this.pickRandomSpawn(state.outsideCandidates);
    }
    if (state.bestFallback) {
      return { x: state.bestFallback.x, y: state.bestFallback.y };
    }
    // 安全な固定地点があれば bestFallback が必ず設定されるため、ここに来るのは安全な候補が 1 つも無いときだけ
    return this.pickRandomSpawn(this.map.spawnPoints);
  }
}
