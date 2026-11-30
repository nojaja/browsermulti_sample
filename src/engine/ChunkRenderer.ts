import * as THREE from 'three';
import {
  type CityMapData,
  ELEVATION_STEP_METERS,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../map/MapData';
import { computeBuildingLidShading, getTimeOfDayPalette, RENDER_LAYERS, type TimeOfDay } from './LightingShadowSystem';
import { TerrainAssets } from './TerrainAssets';

let sharedTerrainAssets: TerrainAssets | null = null;
/**
 * 共有地形アセット取得
 *
 * シングルトンの TerrainAssets インスタンスを遅延生成して返す。
 * 複数のチャンクレンダラーやテスト間で地形テクスチャの二重ロードを防ぐため。
 * @returns 共有 TerrainAssets インスタンス
 */
function getDefaultTerrainAssets(): TerrainAssets {
  if (!sharedTerrainAssets) {
    sharedTerrainAssets = new TerrainAssets();
  }
  return sharedTerrainAssets;
}

interface ChunkBuildContext {
  map: CityMapData;
  ts: number;
  assets: TerrainAssets;
  palette: ReturnType<typeof getTimeOfDayPalette>;
  lidLevels: Uint8Array;
  dummy: THREE.Object3D;
  color: THREE.Color;
}

interface TileBuckets {
  sidewalk: number[];
  road: number[];
  slope: number[];
  park: number[];
  water: number[];
  rail: number[];
  shop: number[];
  crusher: number[];
  building: number[];
  median: number[];
  crosswalk: number[];
  stopLine: number[];
  elevated: number[];
}

interface RoadMarkingPlacement {
  idx: number;
  rotZ: number;
  offsetX?: number;
  offsetZ?: number;
}

const LID_SHADE_FACTORS = [1.0, 0.84, 0.68, 0.54] as const;
const MEDIAN_HEIGHTS: Record<number, number> = { 1: 1.2, 3: 3.5 };
const MEDIAN_COLORS: Record<number, number> = { 1: 0x15803d, 3: 0x475569 };
const ELEVATED_COLORS: Record<number, number> = { 1: 0x334155, 2: 0x52525b };

const BIOME_PALETTE: ReadonlyArray<[number, number, number]> = [
  [0.85, 0.88, 0.85], // 0: imperial_moat
  [0.72, 0.74, 0.78], // 1: marunouchi_cbd
  [0.78, 0.65, 0.85], // 2: shibuya_neon
  [0.62, 0.75, 0.92], // 3: shinjuku_west
  [0.78, 0.68, 0.62], // 4: akiba_rail
  [0.82, 0.78, 0.7], // 5: bunkyo_hill
  [0.82, 0.72, 0.65], // 6: ueno_shitamachi
  [0.68, 0.72, 0.75], // 7: bay_warehouse
];

/**
 * Three.js 3D チャンク・ブロック地形レンダラ
 * - 仕様 1.2 / 2.2節: LID Shading (4段階静的影 + 時間帯 LUT)
 * - 仕様 2.3節: Bayer 4x4 ディザ・カットアウトシェーダ（建物裏の自機透視）
 */
export class ChunkRenderer {
  readonly group = new THREE.Group();
  private bldgUniforms = {
    uPlayerScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
    uPlayerDepth: { value: 1.0 },
    uCutoutRadiusPx: { value: 64.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uOccludedFactor: { value: 0.0 },
  };
  private readonly terrainAssets: TerrainAssets;
  private bldgMat: THREE.MeshLambertMaterial | null = null;
  private lampBulbMat: THREE.MeshBasicMaterial | null = null;

  /**
   * チャンクレンダラー初期化
   *
   * 都市マップデータと時間帯を受け取り、地面・道路・スロープ・擁壁・建物・標識・街灯の全メッシュを構築する。
   * マップ全体の静的ジオメトリを InstancedMesh 等へバッチングして描画負荷を最小化するため。
   * @param map 都市マップデータ
   * @param timeOfDay 時間帯モード
   * @param terrainAssets 地形テクスチャアセット（省略時は共有インスタンスを使用）
   */
  constructor(map: CityMapData, timeOfDay: TimeOfDay = 'noon', terrainAssets?: TerrainAssets) {
    this.terrainAssets = terrainAssets ?? getDefaultTerrainAssets();
    const ctx: ChunkBuildContext = {
      map,
      ts: map.tileSize,
      assets: this.terrainAssets,
      palette: getTimeOfDayPalette(timeOfDay),
      lidLevels: computeBuildingLidShading(map, { x: 1, y: 1 }),
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
    };

    this.buildBaseGround(ctx);
    const buckets = this.collectTileBuckets(map);
    this.buildRoadLayer(ctx, buckets.road);
    this.buildSlopeLayer(ctx, buckets.slope);
    this.buildElevationWalls(ctx);
    this.buildFlatLayers(ctx, buckets);
    this.buildBuildingLayer(ctx, buckets.building, timeOfDay);
    this.buildRoadMarkings(ctx, buckets.road);
    this.buildMedianLayer(ctx, buckets.median);
    this.buildCrosswalksAndStopLines(ctx, buckets.crosswalk, buckets.stopLine);
    this.buildElevatedLayer(ctx, buckets.elevated);
    this.buildStreetProps(ctx, timeOfDay);
  }

  /**
   * タイル種別・属性別のインデックス収集
   * @param map 都市マップデータ
   * @returns 各種別ごとのタイルインデックス配列バケット
   * @description マップ全タイルを1パスで走査し、InstancedMesh生成用の種別バケットへ振り分ける。
   */
  private collectTileBuckets(map: CityMapData): TileBuckets {
    const buckets: TileBuckets = {
      sidewalk: [],
      road: [],
      slope: [],
      park: [],
      water: [],
      rail: [],
      shop: [],
      crusher: [],
      building: [],
      median: [],
      crosswalk: [],
      stopLine: [],
      elevated: [],
    };
    const tileMap: Record<number, number[]> = {
      [TileType.SIDEWALK]: buckets.sidewalk,
      [TileType.PARK]: buckets.park,
      [TileType.WATER]: buckets.water,
      [TileType.RAIL]: buckets.rail,
      [TileType.PAINT_SHOP]: buckets.shop,
      [TileType.CRUSHER]: buckets.crusher,
      [TileType.BUILDING]: buckets.building,
    };

    for (let i = 0; i < map.tiles.length; i++) {
      const t = map.tiles[i];
      if (t === TileType.ROAD) {
        const isSlope = Boolean(map.slopeTiles && map.slopeTiles[i] > 0);
        (isSlope ? buckets.slope : buckets.road).push(i);
      } else {
        tileMap[t]?.push(i);
      }
      this.collectTileOverlays(map, i, buckets);
    }
    return buckets;
  }

  /**
   * オーバーレイ属性タイル（中央分離帯・横断歩道・停止線・高架）の収集
   * @param map 都市マップデータ
   * @param idx タイルインデックス
   * @param buckets 出力先バケット
   * @description 各種オーバーレイ配列のフラグを確認し、該当バケットへインデックスを追加する。
   */
  private collectTileOverlays(map: CityMapData, idx: number, buckets: TileBuckets): void {
    if (map.medianTiles && map.medianTiles[idx] > 0) buckets.median.push(idx);
    if (map.crosswalks && map.crosswalks[idx] > 0) buckets.crosswalk.push(idx);
    if (map.stopLines && map.stopLines[idx] > 0) buckets.stopLine.push(idx);
    if (map.elevatedTiles && map.elevatedTiles[idx] > 0) buckets.elevated.push(idx);
  }

  /**
   * タイル標高（m）取得
   * @param map 都市マップデータ
   * @param idx タイルインデックス
   * @returns 基準標高（m）
   * @description baseElevations が存在する場合にステップ標高をメートル換算して返す。
   */
  private getElevY(map: CityMapData, idx: number): number {
    return map.baseElevations ? map.baseElevations[idx] * ELEVATION_STEP_METERS : 0;
  }

  /**
   * LID 陰影ティント適用
   * @param ctx チャンク構築コンテキスト
   * @param baseHex 基本色（16進）
   * @param tileIdx タイルインデックス
   * @param outColor 出力先カラー
   * @description 事前ベイクされた建物の静的陰影レベルと時間帯シャドウティントを乗算する。
   */
  private applyLidTint(ctx: ChunkBuildContext, baseHex: number, tileIdx: number, outColor: THREE.Color): void {
    outColor.setHex(baseHex);
    const lvl = ctx.lidLevels[tileIdx];
    if (lvl <= 0) return;

    const factor = LID_SHADE_FACTORS[lvl] ?? 0.54;
    const [tr, tg, tb] = ctx.palette.shadowTintRgb;
    outColor.r *= factor * (0.5 + 0.5 * tr);
    outColor.g *= factor * (0.5 + 0.5 * tg);
    outColor.b *= factor * (0.5 + 0.5 * tb);
  }

  /**
   * ベース地面プレーン構築
   * @param ctx チャンク構築コンテキスト
   * @description マップ全体を覆う最下層の地面プレーンメッシュを生成してグループへ追加する。
   */
  private buildBaseGround(ctx: ChunkBuildContext): void {
    const { map, ts, assets } = ctx;
    const totalW = map.width * ts;
    const totalH = map.height * ts;
    const baseGroundTex = assets.getTexture('ground_base');
    const groundTex = baseGroundTex ? baseGroundTex.clone() : undefined;
    if (groundTex) {
      groundTex.repeat.set(map.width, map.height);
      groundTex.needsUpdate = true;
    }
    const groundMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xffffff });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(totalW, totalH), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(totalW / 2, RENDER_LAYERS.TERRAIN.yOffset, totalH / 2);
    ground.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    this.group.add(ground);
  }

  /**
   * 平面タイル InstancedMesh 構築共通ヘルパー
   * @param ctx チャンク構築コンテキスト
   * @param indices 対象タイルインデックス配列
   * @param material 適用マテリアル
   * @param baseHex 基本色（16進）
   * @param yOffset 基準Yオフセット
   * @description 指定タイル群を単一の平面 InstancedMesh として配置し、LID陰影を適用する。
   */
  private addFlatInstancedLayer(
    ctx: ChunkBuildContext,
    indices: number[],
    material: THREE.Material,
    baseHex: number,
    yOffset: number,
  ): void {
    if (indices.length === 0) return;
    const { map, ts, dummy, color } = ctx;
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(ts, ts), material, indices.length);
    mesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    indices.forEach((idx, k) => {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      dummy.position.set((tx + 0.5) * ts, yOffset + this.getElevY(map, idx), (ty + 0.5) * ts);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
      this.applyLidTint(ctx, baseHex, idx, color);
      mesh.setColorAt(k, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.group.add(mesh);
  }

  /**
   * 道路タイルレイヤー構築
   * @param ctx チャンク構築コンテキスト
   * @param roadIndices 道路タイルインデックス配列
   * @description アスファルトテクスチャ付き道路タイルを InstancedMesh として構築する。
   */
  private buildRoadLayer(ctx: ChunkBuildContext, roadIndices: number[]): void {
    const roadTex = ctx.assets.getTexture('road_asphalt');
    this.addFlatInstancedLayer(
      ctx,
      roadIndices,
      new THREE.MeshLambertMaterial({ map: roadTex, color: 0xffffff }),
      0xffffff,
      0.01,
    );
  }

  /**
   * 各種フラット地形レイヤー構築
   * @param ctx チャンク構築コンテキスト
   * @param buckets タイル種別バケット
   * @description 歩道・公園・水面・線路・塗装ショップ・クラッシャーを順次構築する。
   */
  private buildFlatLayers(ctx: ChunkBuildContext, buckets: TileBuckets): void {
    const layers: Array<[number[], number, number]> = [
      [buckets.sidewalk, 0x3b4252, 0.005],
      [buckets.park, 0x2d6a4f, 0.015],
      [buckets.water, 0x0284c7, 0.012],
      [buckets.rail, 0x71717a, 0.02],
      [buckets.shop, 0xf59e0b, 0.02],
      [buckets.crusher, 0x9333ea, 0.02],
    ];
    for (const [indices, hex, yOffset] of layers) {
      this.addFlatInstancedLayer(ctx, indices, new THREE.MeshLambertMaterial({ color: 0xffffff }), hex, yOffset);
    }
  }

  /**
   * スロープ（坂道）メッシュ構築
   * @param ctx チャンク構築コンテキスト
   * @param slopeIndices スロープタイルインデックス配列
   * @description スロープ方向に応じた4隅の高さを持つ傾斜三角形メッシュを構築する。
   */
  private buildSlopeLayer(ctx: ChunkBuildContext, slopeIndices: number[]): void {
    if (slopeIndices.length === 0) return;
    const { map, ts } = ctx;
    const positions: number[] = [];
    const normals: number[] = [];
    for (const idx of slopeIndices) {
      this.appendSlopeQuad(map, ts, idx, positions, normals);
    }
    const slopeGeo = new THREE.BufferGeometry();
    slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    slopeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const slopeMesh = new THREE.Mesh(
      slopeGeo,
      new THREE.MeshLambertMaterial({ color: 0x334155, side: THREE.DoubleSide }),
    );
    slopeMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    this.group.add(slopeMesh);
  }

  /**
   * 単一スロープタイル頂点追加
   * @param map 都市マップデータ
   * @param ts タイルサイズ（m）
   * @param idx タイルインデックス
   * @param positions 頂点座標出力配列
   * @param normals 法線出力配列
   * @description スロープ方向コード（1..4）に応じた4隅の高さを算出し、2枚の三角形頂点を追加する。
   */
  private appendSlopeQuad(map: CityMapData, ts: number, idx: number, positions: number[], normals: number[]): void {
    const tx = idx % map.width;
    const ty = Math.floor(idx / map.width);
    const x0 = tx * ts;
    const x1 = (tx + 1) * ts;
    const z0 = ty * ts;
    const z1 = (ty + 1) * ts;
    const lowY = this.getElevY(map, idx) + 0.015;
    const highY = lowY + ELEVATION_STEP_METERS;
    const s = map.slopeTiles[idx];
    const y00 = s === 1 || s === 4 ? highY : lowY;
    const y10 = s === 1 || s === 2 ? highY : lowY;
    const y01 = s === 3 || s === 4 ? highY : lowY;
    const y11 = s === 3 || s === 2 ? highY : lowY;

    positions.push(x0, y00, z0, x0, y01, z1, x1, y10, z0, x1, y10, z0, x0, y01, z1, x1, y11, z1);
    for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
  }

  /**
   * 高低差境界の崖・擁壁メッシュ構築
   * @param ctx チャンク構築コンテキスト
   * @description 隣接タイルとの標高差がある境界に垂直ウォール面を生成する。
   */
  private buildElevationWalls(ctx: ChunkBuildContext): void {
    const { map, ts } = ctx;
    if (!map.baseElevations) return;

    const wallPos: number[] = [];
    const wallNorm: number[] = [];
    /**
     * 擁壁クワッド頂点追加
     *
     * 2点間の高低差を結ぶ垂直壁面（2三角形）の頂点座標と法線ベクトルをバッファへ追加する。
     * 4方向の擁壁生成処理で頂点配列へのプッシュ記述を共通化するため。
     * @param ax 始点 X 座標
     * @param az 始点 Z 座標
     * @param bx 終点 X 座標
     * @param bz 終点 Z 座標
     * @param lowY 低地側 Y 座標
     * @param highY 高地側 Y 座標
     * @param nx 法線 X 成分
     * @param nz 法線 Z 成分
     */
    const pushWall = (
      ax: number,
      az: number,
      bx: number,
      bz: number,
      lowY: number,
      highY: number,
      nx: number,
      nz: number,
    ) => {
      wallPos.push(ax, lowY, az, bx, lowY, bz, ax, highY, az, ax, highY, az, bx, lowY, bz, bx, highY, bz);
      for (let k = 0; k < 6; k++) wallNorm.push(nx, 0, nz);
    };

    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        this.appendTileElevationWalls(map, ts, tx, ty, pushWall);
      }
    }

    if (wallPos.length === 0) return;
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
    wallGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wallNorm, 3));
    const wallMesh = new THREE.Mesh(
      wallGeo,
      new THREE.MeshLambertMaterial({ color: 0x475569, side: THREE.DoubleSide }),
    );
    wallMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    this.group.add(wallMesh);
  }

  /**
   * 単一タイルの4方向擁壁頂点追加
   * @param map 都市マップデータ
   * @param ts タイルサイズ（m）
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param pushWall 擁壁クワッド追加コールバック
   * @description 東西南北の隣接タイルより高い辺（スロープ接続辺を除く）に擁壁を追加する。
   */
  private appendTileElevationWalls(
    map: CityMapData,
    ts: number,
    tx: number,
    ty: number,
    pushWall: (
      ax: number,
      az: number,
      bx: number,
      bz: number,
      lowY: number,
      highY: number,
      nx: number,
      nz: number,
    ) => void,
  ): void {
    const i = ty * map.width + tx;
    const elevs = map.baseElevations;
    if (!elevs) return;
    const e = elevs[i];
    if (e === 0) return;

    const highY = e * ELEVATION_STEP_METERS;
    const slopes = map.slopeTiles;
    const edges: Array<{
      cond: boolean;
      nIdx: number;
      skipSlope: number;
      ax: number;
      az: number;
      bx: number;
      bz: number;
      nx: number;
      nz: number;
    }> = [
      {
        cond: tx > 0,
        nIdx: i - 1,
        skipSlope: 2,
        ax: tx * ts,
        az: ty * ts,
        bx: tx * ts,
        bz: (ty + 1) * ts,
        nx: -1,
        nz: 0,
      },
      {
        cond: tx < map.width - 1,
        nIdx: i + 1,
        skipSlope: 4,
        ax: (tx + 1) * ts,
        az: (ty + 1) * ts,
        bx: (tx + 1) * ts,
        bz: ty * ts,
        nx: 1,
        nz: 0,
      },
      {
        cond: ty > 0,
        nIdx: i - map.width,
        skipSlope: 3,
        ax: (tx + 1) * ts,
        az: ty * ts,
        bx: tx * ts,
        bz: ty * ts,
        nx: 0,
        nz: -1,
      },
      {
        cond: ty < map.height - 1,
        nIdx: i + map.width,
        skipSlope: 1,
        ax: tx * ts,
        az: (ty + 1) * ts,
        bx: (tx + 1) * ts,
        bz: (ty + 1) * ts,
        nx: 0,
        nz: 1,
      },
    ];

    for (const edge of edges) {
      this.emitWallIfHigher(elevs, slopes, e, highY, edge, pushWall);
    }
  }

  /**
   * 隣接タイルとの高低差判定による単一擁壁出力
   * @param elevs 基準標高配列
   * @param slopes スロープ配列
   * @param e 現在タイルの標高レベル
   * @param highY 現在タイルのワールド高さ
   * @param edge 判定対象辺情報
   * @param edge.cond 隣接タイルがマップ境界内か
   * @param edge.nIdx 隣接タイルの1Dインデックス
   * @param edge.skipSlope 擁壁をスキップすべきスロープ方向コード
   * @param edge.ax 辺始点 X 座標
   * @param edge.az 辺始点 Z 座標
   * @param edge.bx 辺終点 X 座標
   * @param edge.bz 辺終点 Z 座標
   * @param edge.nx 壁面法線 X 成分
   * @param edge.nz 壁面法線 Z 成分
   * @param pushWall 擁壁クワッド追加コールバック
   * @description 隣接タイルが現在タイルより低く、かつスロープで接続されていない場合に擁壁頂点を出力する。
   */
  private emitWallIfHigher(
    elevs: Uint8Array,
    slopes: Uint8Array | undefined,
    e: number,
    highY: number,
    edge: {
      cond: boolean;
      nIdx: number;
      skipSlope: number;
      ax: number;
      az: number;
      bx: number;
      bz: number;
      nx: number;
      nz: number;
    },
    pushWall: (
      ax: number,
      az: number,
      bx: number,
      bz: number,
      lowY: number,
      highY: number,
      nx: number,
      nz: number,
    ) => void,
  ): void {
    if (!edge.cond || elevs[edge.nIdx] >= e) return;
    if (slopes && slopes[edge.nIdx] === edge.skipSlope) return;
    pushWall(edge.ax, edge.az, edge.bx, edge.bz, elevs[edge.nIdx] * ELEVATION_STEP_METERS, highY, edge.nx, edge.nz);
  }

  /**
   * 3D ビル群メッシュ構築（Bayer 4x4 ディザ・カットアウト対応）
   * @param ctx チャンク構築コンテキスト
   * @param buildingIndices 建物タイルインデックス配列
   * @param timeOfDay 時間帯
   * @description 窓テクスチャと自機透視用のカスタムシェーダを適用した建物 InstancedMesh を生成する。
   */
  private buildBuildingLayer(ctx: ChunkBuildContext, buildingIndices: number[], timeOfDay: TimeOfDay): void {
    if (buildingIndices.length === 0) return;
    const { map, ts, assets, dummy, color } = ctx;
    const bldgTex = assets.getTexture(timeOfDay === 'noon' ? 'building_window_noon' : 'building_window_night');
    const boxGeo = new THREE.BoxGeometry(ts * 0.96, 1, ts * 0.96);
    const bldgMat = new THREE.MeshLambertMaterial({ map: bldgTex });
    this.attachSeeThroughShader(bldgMat);
    this.bldgMat = bldgMat;

    const bldgMesh = new THREE.InstancedMesh(boxGeo, bldgMat, buildingIndices.length);
    bldgMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    buildingIndices.forEach((idx, k) => {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const h = Math.max(1, map.heights[idx]) * ts * 0.85;
      dummy.position.set((tx + 0.5) * ts, h / 2 + this.getElevY(map, idx), (ty + 0.5) * ts);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      bldgMesh.setMatrixAt(k, dummy.matrix);

      const shade = 0.75 + ((tx * 7 + ty * 13) % 5) * 0.06;
      const bIdx = map.biomes ? map.biomes[idx] : 1;
      const [br, bg, bb] = BIOME_PALETTE[bIdx] ?? BIOME_PALETTE[1];
      color.setRGB(shade * br, shade * bg, shade * bb);
      bldgMesh.setColorAt(k, color);
    });
    bldgMesh.instanceMatrix.needsUpdate = true;
    if (bldgMesh.instanceColor) bldgMesh.instanceColor.needsUpdate = true;
    this.group.add(bldgMesh);
  }

  /**
   * 建物マテリアルへ Bayer ディザ透視シェーダ注入
   * @param bldgMat 建物用 MeshLambertMaterial
   * @description プレイヤー背面にある建物のスクリーン領域を Bayer 4x4 ディザで透過する。
   */
  private attachSeeThroughShader(bldgMat: THREE.MeshLambertMaterial): void {
    /**
     * シェーダーコンパイル前フック
     *
     * 標準の MeshLambertMaterial フラグメントシェーダーへ Bayer 4x4 ディザ・カットアウト処理を注入する。
     * 建物に隠れたプレイヤー周囲を網点状に透視可能にするため。
     * @param shader Three.js シェーダーパラメータオブジェクト
     */
    bldgMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.bldgUniforms);
      shader.fragmentShader =
        `
        uniform vec2 uPlayerScreenPos;
        uniform float uPlayerDepth;
        uniform float uCutoutRadiusPx;
        uniform vec2 uResolution;
        uniform float uOccludedFactor;
        float bayer4x4(vec2 p) {
          int x = int(mod(p.x, 4.0));
          int y = int(mod(p.y, 4.0));
          int idx = y * 4 + x;
          if (idx == 0) return 0.0/16.0;
          if (idx == 1) return 8.0/16.0;
          if (idx == 2) return 2.0/16.0;
          if (idx == 3) return 10.0/16.0;
          if (idx == 4) return 12.0/16.0;
          if (idx == 5) return 4.0/16.0;
          if (idx == 6) return 14.0/16.0;
          if (idx == 7) return 6.0/16.0;
          if (idx == 8) return 3.0/16.0;
          if (idx == 9) return 11.0/16.0;
          if (idx == 10) return 1.0/16.0;
          if (idx == 11) return 9.0/16.0;
          if (idx == 12) return 15.0/16.0;
          if (idx == 13) return 7.0/16.0;
          if (idx == 14) return 13.0/16.0;
          return 5.0/16.0;
        }
        ` +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `
          if (uOccludedFactor > 0.001 && gl_FragCoord.z < uPlayerDepth) {
            vec2 playerPx = uPlayerScreenPos * uResolution;
            float dist = distance(gl_FragCoord.xy, playerPx);
            if (dist < uCutoutRadiusPx) {
              float normDist = dist / uCutoutRadiusPx;
              float fade = (1.0 - smoothstep(0.35, 1.0, normDist)) * uOccludedFactor * 0.85;
              if (fade > bayer4x4(gl_FragCoord.xy)) {
                discard;
              }
            }
          }
          #include <dithering_fragment>
          `,
        );
    };
  }

  /**
   * 道路マーキングレイヤー追加
   * @param ctx チャンク構築コンテキスト
   * @param name レイヤー名
   * @param texKey テクスチャキー
   * @param placements 配置配列
   * @param yOffset Y座標オフセット
   * @description 路肩線・破線・横断歩道・停止線などの路面マーキングを InstancedMesh として配置する。
   */
  private addRoadMarkingLayer(
    ctx: ChunkBuildContext,
    name: string,
    texKey: string,
    placements: RoadMarkingPlacement[],
    yOffset: number,
  ): void {
    if (placements.length === 0) return;
    const { map, ts, assets, dummy } = ctx;
    const tex = assets.getTexture(texKey);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.1,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(ts, ts), mat, placements.length);
    mesh.name = name;
    mesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder + 1;
    placements.forEach((p, k) => {
      const tx = p.idx % map.width;
      const ty = Math.floor(p.idx / map.width);
      dummy.position.set(
        (tx + 0.5) * ts + (p.offsetX ?? 0),
        yOffset + this.getElevY(map, p.idx),
        (ty + 0.5) * ts + (p.offsetZ ?? 0),
      );
      dummy.rotation.set(-Math.PI / 2, 0, p.rotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  /**
   * 道路タイル判定
   *
   * 指定タイル座標がマップ範囲内かつ道路タイルであるかを判定する。
   * 境界外アクセスを防ぎつつ道路マーキングや横断歩道向き判定を安全に行うため。
   * @param map 都市マップデータ
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 道路タイルの場合は true
   */
  private isRoadAt(map: CityMapData, tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < map.width && ty < map.height && map.tiles[ty * map.width + tx] === TileType.ROAD;
  }

  /**
   * 横断歩道タイル判定
   *
   * 指定タイル座標がマップ範囲内かつ横断歩道フラグを持つかを判定する。
   * 横断歩道の縦横連結方向を判定してテクスチャ回転角を決定するため。
   * @param map 都市マップデータ
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 横断歩道タイルの場合は true
   */
  private isCrosswalkAt(map: CityMapData, tx: number, ty: number): boolean {
    return (
      tx >= 0 &&
      ty >= 0 &&
      tx < map.width &&
      ty < map.height &&
      Boolean(map.crosswalks && map.crosswalks[ty * map.width + tx] > 0)
    );
  }

  /**
   * 路肩実線・車線破線・コーナー隅切り構築
   * @param ctx チャンク構築コンテキスト
   * @param roadIndices 道路タイルインデックス配列
   * @description 道路タイルの隣接状況から路肩実線・車線破線・隅切りの配置を計算して描画する。
   */
  private buildRoadMarkings(ctx: ChunkBuildContext, roadIndices: number[]): void {
    const { map, ts } = ctx;
    const laneEdges: RoadMarkingPlacement[] = [];
    const laneDashed: RoadMarkingPlacement[] = [];
    const cornerCurbs: RoadMarkingPlacement[] = [];

    for (const idx of roadIndices) {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const rN = this.isRoadAt(map, tx, ty - 1);
      const rE = this.isRoadAt(map, tx + 1, ty);
      const rS = this.isRoadAt(map, tx, ty + 1);
      const rW = this.isRoadAt(map, tx - 1, ty);

      this.collectEdgeAndCornerMarkings(map, idx, tx, ty, rN, rE, rS, rW, laneEdges, cornerCurbs);
      this.collectDashedLaneMarkings(map, ts, idx, tx, ty, rN, rE, rS, rW, laneDashed);
    }

    this.addRoadMarkingLayer(ctx, 'road_lane_edge_layer', 'road_lane_edge', laneEdges, 0.018);
    this.addRoadMarkingLayer(ctx, 'road_lane_dashed_layer', 'road_lane_center_dashed', laneDashed, 0.019);
    this.addRoadMarkingLayer(ctx, 'road_corner_curb_layer', 'road_corner_curb', cornerCurbs, 0.02);
  }

  /**
   * 路肩実線・交差点コーナー隅切り配置収集
   * @param map 都市マップデータ
   * @param idx タイルインデックス
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param rN 北側道路フラグ
   * @param rE 東側道路フラグ
   * @param rS 南側道路フラグ
   * @param rW 西側道路フラグ
   * @param laneEdges 路肩実線出力配列
   * @param cornerCurbs コーナー隅切り出力配列
   * @description 4方向の隣接道路有無に応じて路肩線と隅切りカーブの回転配置を追加する。
   */
  private collectEdgeAndCornerMarkings(
    map: CityMapData,
    idx: number,
    tx: number,
    ty: number,
    rN: boolean,
    rE: boolean,
    rS: boolean,
    rW: boolean,
    laneEdges: RoadMarkingPlacement[],
    cornerCurbs: RoadMarkingPlacement[],
  ): void {
    this.collectLaneEdgeMarkings(idx, rN, rE, rS, rW, laneEdges);
    this.collectCornerCurbMarkings(map, idx, tx, ty, rN, rE, rS, rW, cornerCurbs);
  }

  /**
   * 路肩実線マーキング収集
   * @param idx タイルインデックス
   * @param rN 北側道路フラグ
   * @param rE 東側道路フラグ
   * @param rS 南側道路フラグ
   * @param rW 西側道路フラグ
   * @param laneEdges 路肩実線出力配列
   * @description 道路が途切れている辺に対して路肩実線の配置を追加する。
   */
  private collectLaneEdgeMarkings(
    idx: number,
    rN: boolean,
    rE: boolean,
    rS: boolean,
    rW: boolean,
    laneEdges: RoadMarkingPlacement[],
  ): void {
    const edgeChecks: Array<[boolean, number]> = [
      [rW, 0],
      [rS, Math.PI / 2],
      [rE, Math.PI],
      [rN, -Math.PI / 2],
    ];
    for (const [hasRoad, rotZ] of edgeChecks) {
      if (!hasRoad) laneEdges.push({ idx, rotZ });
    }
  }

  /**
   * 交差点コーナー隅切りマーキング収集
   * @param map 都市マップデータ
   * @param idx タイルインデックス
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param rN 北側道路フラグ
   * @param rE 東側道路フラグ
   * @param rS 南側道路フラグ
   * @param rW 西側道路フラグ
   * @param cornerCurbs コーナー隅切り出力配列
   * @description 直交2方向が道路で斜め方向が非道路の角に隅切りカーブ配置を追加する。
   */
  private collectCornerCurbMarkings(
    map: CityMapData,
    idx: number,
    tx: number,
    ty: number,
    rN: boolean,
    rE: boolean,
    rS: boolean,
    rW: boolean,
    cornerCurbs: RoadMarkingPlacement[],
  ): void {
    const cornerChecks: Array<[boolean, number, number, number]> = [
      [rN && rW, tx - 1, ty - 1, 0],
      [rW && rS, tx - 1, ty + 1, Math.PI / 2],
      [rS && rE, tx + 1, ty + 1, Math.PI],
      [rE && rN, tx + 1, ty - 1, -Math.PI / 2],
    ];
    for (const [adjPair, cx, cy, rotZ] of cornerChecks) {
      if (adjPair && !this.isRoadAt(map, cx, cy)) {
        cornerCurbs.push({ idx, rotZ });
      }
    }
  }

  /**
   * 車線境界破線配置収集
   * @param map 都市マップデータ
   * @param ts タイルサイズ（m）
   * @param idx タイルインデックス
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param rN 北側道路フラグ
   * @param rE 東側道路フラグ
   * @param rS 南側道路フラグ
   * @param rW 西側道路フラグ
   * @param out 出力先配置配列
   * @description 東西・南北道路の1車線中央および複数車線境界の破線配置を収集する。
   */
  private collectDashedLaneMarkings(
    map: CityMapData,
    ts: number,
    idx: number,
    tx: number,
    ty: number,
    rN: boolean,
    rE: boolean,
    rS: boolean,
    rW: boolean,
    out: RoadMarkingPlacement[],
  ): void {
    const isCw = this.isCrosswalkAt(map, tx, ty);
    const hasMed = Boolean(map.medianTiles && map.medianTiles[idx] > 0);
    if (isCw || hasMed) return;

    const arrow = map.roadArrows ? map.roadArrows[idx] : 0;
    this.collectDirectionalDashedMarking({
      map,
      ts,
      idx,
      rotZ: Math.PI / 2,
      isSingleLane: rE && rW && !rN && !rS,
      hasNeighborLane: rE && rW && rS,
      nx: tx,
      ny: ty + 1,
      arrow,
      arrowA: ROAD_ARROW_RIGHT,
      arrowB: ROAD_ARROW_LEFT,
      offsetAxis: 'z',
      out,
    });
    this.collectDirectionalDashedMarking({
      map,
      ts,
      idx,
      rotZ: 0,
      isSingleLane: rN && rS && !rE && !rW,
      hasNeighborLane: rN && rS && rE,
      nx: tx + 1,
      ny: ty,
      arrow,
      arrowA: ROAD_ARROW_UP,
      arrowB: ROAD_ARROW_DOWN,
      offsetAxis: 'x',
      out,
    });
  }

  /**
   * 方向別車線破線配置判定
   *
   * 単線中央または複数車線の境界に車線破線配置を追加する。
   * 東西・南北方向の車線境界判定ロジックを1つのヘルパーへ統合するため。
   * @param p 判定パラメータ
   * @param p.map 都市マップデータ
   * @param p.ts タイルサイズ（m）
   * @param p.idx 現在タイルインデックス
   * @param p.rotZ 破線テクスチャ回転角（ラジアン）
   * @param p.isSingleLane 単線道路かどうか
   * @param p.hasNeighborLane 隣接同方向車線が存在するか
   * @param p.nx 隣接タイル X 座標
   * @param p.ny 隣接タイル Y 座標
   * @param p.arrow 現在タイルの進行方向矢印ビット
   * @param p.arrowA 対象方向の矢印ビット A
   * @param p.arrowB 対象方向の矢印ビット B
   * @param p.offsetAxis 車線境界オフセット軸（'x' または 'z'）
   * @param p.out 配置結果追加先配列
   */
  private collectDirectionalDashedMarking(p: {
    map: CityMapData;
    ts: number;
    idx: number;
    rotZ: number;
    isSingleLane: boolean;
    hasNeighborLane: boolean;
    nx: number;
    ny: number;
    arrow: number;
    arrowA: number;
    arrowB: number;
    offsetAxis: 'x' | 'z';
    out: RoadMarkingPlacement[];
  }): void {
    if (p.isSingleLane) {
      p.out.push({ idx: p.idx, rotZ: p.rotZ });
      return;
    }
    const isValidArrow = p.arrow === p.arrowA || p.arrow === p.arrowB;
    if (!p.hasNeighborLane || p.map.crosswalks?.[p.ny * p.map.width + p.nx] || !isValidArrow) {
      return;
    }
    const nArrow = p.map.roadArrows ? p.map.roadArrows[p.ny * p.map.width + p.nx] : 0;
    if (nArrow === p.arrowA || nArrow === p.arrowB) {
      const placement: RoadMarkingPlacement = { idx: p.idx, rotZ: p.rotZ };
      if (p.offsetAxis === 'x') placement.offsetX = p.ts * 0.5;
      else placement.offsetZ = p.ts * 0.5;
      p.out.push(placement);
    }
  }

  /**
   * 中央分離帯メッシュ構築
   * @param ctx チャンク構築コンテキスト
   * @param medianIndices 中央分離帯タイルインデックス配列
   * @description 中央分離帯種別に応じた高さ・色の InstancedMesh を生成する。
   */
  private buildMedianLayer(ctx: ChunkBuildContext, medianIndices: number[]): void {
    if (medianIndices.length === 0) return;
    const { map, ts, dummy, color } = ctx;
    const medMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(ts * 0.45, 0.8, ts * 0.45),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      medianIndices.length,
    );
    medianIndices.forEach((idx, k) => {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const mType = map.medianTiles[idx];
      const mh = MEDIAN_HEIGHTS[mType] ?? 0.6;
      dummy.position.set((tx + 0.5) * ts, mh * 0.4 + this.getElevY(map, idx), (ty + 0.5) * ts);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, mh, 1);
      dummy.updateMatrix();
      medMesh.setMatrixAt(k, dummy.matrix);
      color.setHex(MEDIAN_COLORS[mType] ?? 0x94a3b8);
      medMesh.setColorAt(k, color);
    });
    medMesh.instanceMatrix.needsUpdate = true;
    if (medMesh.instanceColor) medMesh.instanceColor.needsUpdate = true;
    this.group.add(medMesh);
  }

  /**
   * 横断歩道・停止線レイヤー構築
   * @param ctx チャンク構築コンテキスト
   * @param crosswalkIndices 横断歩道タイルインデックス配列
   * @param stopLineIndices 停止線タイルインデックス配列
   * @description 道路の向きに応じた向き・オフセットで横断歩道と停止線を配置する。
   */
  private buildCrosswalksAndStopLines(
    ctx: ChunkBuildContext,
    crosswalkIndices: number[],
    stopLineIndices: number[],
  ): void {
    const { map, ts } = ctx;
    /**
     * 横断歩道・停止線タイル情報取得
     *
     * タイルインデックスから座標と左右・上下の横断歩道連続性を算出する。
     * 横断歩道と停止線の両レイヤーで共通の向き判定情報を再利用するため。
     * @param idx タイル 1D インデックス
     * @returns タイル座標および水平・垂直連結フラグ
     */
    const getInfo = (idx: number) => {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const cwHoriz = this.isCrosswalkAt(map, tx - 1, ty) || this.isCrosswalkAt(map, tx + 1, ty);
      const cwVert = this.isCrosswalkAt(map, tx, ty - 1) || this.isCrosswalkAt(map, tx, ty + 1);
      return { tx, ty, cwHoriz, cwVert };
    };

    if (crosswalkIndices.length > 0) {
      const cwPlacements = crosswalkIndices.map((idx) => {
        const { tx, ty, cwHoriz, cwVert } = getInfo(idx);
        const roadEW =
          !cwHoriz &&
          this.isRoadAt(map, tx - 1, ty) &&
          this.isRoadAt(map, tx + 1, ty) &&
          !this.isRoadAt(map, tx, ty - 1);
        const isEW = (cwVert && !cwHoriz) || roadEW;
        return { idx, rotZ: isEW ? Math.PI / 2 : 0 };
      });
      this.addRoadMarkingLayer(ctx, 'road_crosswalk_layer', 'road_crosswalk', cwPlacements, 0.024);
    }

    if (stopLineIndices.length > 0) {
      const slPlacements = stopLineIndices.map((idx) => {
        const { tx, ty, cwHoriz, cwVert } = getInfo(idx);
        const isEW = cwVert && !cwHoriz;
        if (!isEW) {
          const coreNorth =
            this.isRoadAt(map, tx, ty - 1) && this.isRoadAt(map, tx - 1, ty - 1) && this.isRoadAt(map, tx + 1, ty - 1);
          return { idx, rotZ: coreNorth ? Math.PI : 0, offsetZ: coreNorth ? ts * 0.28 : -ts * 0.28 };
        }
        const coreWest =
          this.isRoadAt(map, tx - 1, ty) && this.isRoadAt(map, tx - 1, ty - 1) && this.isRoadAt(map, tx - 1, ty + 1);
        return {
          idx,
          rotZ: coreWest ? -Math.PI / 2 : Math.PI / 2,
          offsetX: coreWest ? ts * 0.28 : -ts * 0.28,
        };
      });
      this.addRoadMarkingLayer(ctx, 'road_stop_line_layer', 'road_stop_line', slPlacements, 0.025);
    }
  }

  /**
   * 高架構造レイヤー構築
   * @param ctx チャンク構築コンテキスト
   * @param elevatedIndices 高架タイルインデックス配列
   * @description 高架道路・高架鉄道などの立体構造物を InstancedMesh として構築する。
   */
  private buildElevatedLayer(ctx: ChunkBuildContext, elevatedIndices: number[]): void {
    if (elevatedIndices.length === 0) return;
    const { map, ts, dummy, color } = ctx;
    const elevMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(ts * 0.96, 0.35, ts * 0.96),
      new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
      elevatedIndices.length,
    );
    elevatedIndices.forEach((idx, k) => {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const eType = map.elevatedTiles[idx];
      const eH = (map.elevatedHeights ? map.elevatedHeights[idx] : 3) * 1.4;
      dummy.position.set((tx + 0.5) * ts, eH + this.getElevY(map, idx), (ty + 0.5) * ts);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      elevMesh.setMatrixAt(k, dummy.matrix);
      color.setHex(ELEVATED_COLORS[eType] ?? 0x60a5fa);
      elevMesh.setColorAt(k, color);
    });
    elevMesh.instanceMatrix.needsUpdate = true;
    if (elevMesh.instanceColor) elevMesh.instanceColor.needsUpdate = true;
    this.group.add(elevMesh);
  }

  /**
   * ストリートプロップ（街灯・自販機）構築
   * @param ctx チャンク構築コンテキスト
   * @param timeOfDay 時間帯
   * @description 歩道タイル上に一定間隔で街灯と自動販売機を InstancedMesh として配置する。
   */
  private buildStreetProps(ctx: ChunkBuildContext, timeOfDay: TimeOfDay): void {
    const { lamps, vendings } = this.collectStreetPropPositions(ctx.map, ctx.ts);
    /**
     * プロップ配置標高取得
     *
     * ワールド座標に対応するタイルの地面標高（メートル）を返す。
     * 高台や低地にある街灯・自販機を地面に正しく接地させるため。
     * @param px ワールド X 座標
     * @param py ワールド Y 座標
     * @returns 地面標高（メートル）
     */
    const getPropElev = (px: number, py: number) => {
      const tx = Math.floor(px / ctx.ts);
      const ty = Math.floor(py / ctx.ts);
      return this.getElevY(ctx.map, Math.max(0, Math.min(ctx.map.tiles.length - 1, ty * ctx.map.width + tx)));
    };
    this.buildLampMeshes(ctx.dummy, lamps, timeOfDay, getPropElev);
    this.buildVendingMeshes(ctx.dummy, vendings, getPropElev);
  }

  /**
   * 街灯・自販機配置座標収集
   * @param map 都市マップデータ
   * @param ts タイルサイズ（m）
   * @returns 街灯座標配列と自販機座標配列
   * @description 歩道タイルを一定間隔で走査し、街灯・自動販売機のワールド配置座標を収集する。
   */
  private collectStreetPropPositions(
    map: CityMapData,
    ts: number,
  ): { lamps: Array<{ x: number; y: number }>; vendings: Array<{ x: number; y: number }> } {
    const lamps: Array<{ x: number; y: number }> = [];
    const vendings: Array<{ x: number; y: number }> = [];
    for (let ty = 6; ty < map.height - 6; ty += 14) {
      for (let tx = 6; tx < map.width - 6; tx += 14) {
        if (map.tiles[ty * map.width + tx] !== TileType.SIDEWALK) continue;
        lamps.push({ x: (tx + 0.25) * ts, y: (ty + 0.25) * ts });
        if ((tx + ty) % 28 === 12) {
          vendings.push({ x: (tx + 0.8) * ts, y: (ty + 0.25) * ts });
        }
      }
    }
    return { lamps, vendings };
  }

  /**
   * 街灯 InstancedMesh 構築
   * @param dummy 行列計算用ダミーオブジェクト
   * @param lamps 街灯座標配列
   * @param timeOfDay 時間帯
   * @param getPropElev 標高取得コールバック
   * @description 街灯の支柱と発光ヘッドの InstancedMesh を生成する。
   */
  private buildLampMeshes(
    dummy: THREE.Object3D,
    lamps: Array<{ x: number; y: number }>,
    timeOfDay: TimeOfDay,
    getPropElev: (px: number, py: number) => number,
  ): void {
    if (lamps.length === 0) return;
    const poleMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6),
      new THREE.MeshLambertMaterial({ color: 0x64748b }),
      lamps.length,
    );
    const bulbMat = new THREE.MeshBasicMaterial({ color: timeOfDay === 'noon' ? 0xcbd5e1 : 0xfef08a });
    this.lampBulbMat = bulbMat;
    const bulbMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.2, 0.45), bulbMat, lamps.length);
    lamps.forEach((p, k) => {
      const ez = getPropElev(p.x, p.y);
      dummy.position.set(p.x, 1.6 + ez, p.y);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleMesh.setMatrixAt(k, dummy.matrix);

      dummy.position.set(p.x, 3.25 + ez, p.y);
      dummy.updateMatrix();
      bulbMesh.setMatrixAt(k, dummy.matrix);
    });
    this.group.add(poleMesh, bulbMesh);
  }

  /**
   * 時間帯ライティングの即時切替
   * @param timeOfDay 新しい時間帯モード（noon / dusk / night）
   */
  setTimeOfDay(timeOfDay: TimeOfDay): void {
    if (this.bldgMat) {
      const nextTex = this.terrainAssets.getTexture(
        timeOfDay === 'noon' ? 'building_window_noon' : 'building_window_night',
      );
      if (nextTex) {
        this.bldgMat.map = nextTex;
        this.bldgMat.needsUpdate = true;
      }
    }
    if (this.lampBulbMat) {
      this.lampBulbMat.color.setHex(timeOfDay === 'noon' ? 0xcbd5e1 : 0xfef08a);
    }
  }

  /**
   * 自動販売機 InstancedMesh 構築
   * @param dummy 行列計算用ダミーオブジェクト
   * @param vendings 自販機座標配列
   * @param getPropElev 標高取得コールバック
   * @description 自動販売機ボックスの InstancedMesh を生成する。
   */
  private buildVendingMeshes(
    dummy: THREE.Object3D,
    vendings: Array<{ x: number; y: number }>,
    getPropElev: (px: number, py: number) => number,
  ): void {
    if (vendings.length === 0) return;
    const vendMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.85, 1.6, 0.6),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }),
      vendings.length,
    );
    vendings.forEach((p, k) => {
      const ez = getPropElev(p.x, p.y);
      dummy.position.set(p.x, 0.8 + ez, p.y);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      vendMesh.setMatrixAt(k, dummy.matrix);
    });
    this.group.add(vendMesh);
  }

  /**
   * 建物透視シェーダユニフォーム更新
   *
   * ビル裏に自機がいる場合の Bayer ディザ・カットアウト用ユニフォームを更新する。
   * プレイヤーのスクリーン座標と遮蔽状態に追従して滑らかにカットアウトをフェードさせるため。
   * @param screenU プレイヤーのスクリーン U 座標（0..1）
   * @param screenV プレイヤーのスクリーン V 座標（0..1）
   * @param playerFragZ プレイヤーのクリップ空間深度
   * @param resW ビューポート幅（ピクセル）
   * @param resH ビューポート高さ（ピクセル）
   * @param occluded 自機が建物に遮蔽されているか
   * @param dt 経過時間（秒）
   */
  updateSeeThrough(
    screenU: number,
    screenV: number,
    playerFragZ: number,
    resW: number,
    resH: number,
    occluded: boolean,
    dt: number,
  ): void {
    this.bldgUniforms.uPlayerScreenPos.value.set(screenU, screenV);
    this.bldgUniforms.uPlayerDepth.value = playerFragZ;
    this.bldgUniforms.uResolution.value.set(resW, resH);
    const target = occluded ? 1.0 : 0.0;
    const cur = this.bldgUniforms.uOccludedFactor.value;
    this.bldgUniforms.uOccludedFactor.value += (target - cur) * Math.min(1, dt * 12);
  }
}
