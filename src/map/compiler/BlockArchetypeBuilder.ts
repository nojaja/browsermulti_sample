import type { MapId } from '../MapSpecs';
import {
  type BiomeId,
  type BlockArchetype,
  type BlockOverrides,
  type MapBlockInfo,
  TileType,
  type TopologyAnchor,
} from '../MapTypes';
import {
  BIOME_HEIGHT_RANGE,
  BIOME_LIST_ORDER,
  BIOME_PREFERRED_ARCHETYPES,
  type CompileContext,
  createRng,
} from './CompilerTypes';

interface ArchetypeTileContext {
  i: number;
  lx: number;
  ly: number;
  w: number;
  h: number;
  biome: BiomeId;
  heightBias: number;
  tiles: Uint8Array;
  heights: Uint8Array;
  elevatedTiles: Uint8Array;
  elevatedHeights: Uint8Array;
  pickH: (bias?: number) => number;
}

type ArchetypeTileFiller = (ctx: ArchetypeTileContext) => void;

/**
 * 街区建物・歩道タイル設定
 *
 * 街区内の指定タイルを建物または歩道として設定し、高さを更新する。
 * 各アーキタイプ充填処理でのタイル書き込み重複を削減するため。
 * @param ctx アーキタイプタイル充填コンテキスト
 * @param isBuilding 建物タイルとするか
 * @param buildingHeight 建物高さレベル
 */
function setBlockBuildingOrSidewalk(ctx: ArchetypeTileContext, isBuilding: boolean, buildingHeight: number): void {
  ctx.tiles[ctx.i] = isBuilding ? TileType.BUILDING : TileType.SIDEWALK;
  ctx.heights[ctx.i] = isBuilding ? buildingHeight : 0;
}

const ARCHETYPE_FILLERS: Record<BlockArchetype, ArchetypeTileFiller> = {
  /**
   * 公園・お堀街区充填
   *
   * 街区外周をお堀（皇居バイオーム時）または公園タイルとして充填する。
   * 緑地や水堀による都市景観の緩急を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  park_moat: (ctx) => {
    const isBorder = ctx.lx === 0 || ctx.ly === 0 || ctx.lx === ctx.w - 1 || ctx.ly === ctx.h - 1;
    ctx.tiles[ctx.i] = ctx.biome === 'imperial_moat' && isBorder ? TileType.WATER : TileType.PARK;
    ctx.heights[ctx.i] = 0;
  },
  /**
   * 中庭型街区充填
   *
   * 中央部を中庭・公園とし、周囲を建物で囲む街区パターンを充填する。
   * 都市中心部の標準的な囲み型ビル街区を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  courtyard: (ctx) => {
    const inCenter = ctx.lx >= 2 && ctx.lx <= ctx.w - 3 && ctx.ly >= 2 && ctx.ly <= ctx.h - 3;
    const midX = Math.floor(ctx.w / 2);
    if (inCenter) {
      ctx.tiles[ctx.i] = ctx.lx === midX && ctx.ly === Math.floor(ctx.h / 2) ? TileType.PARK : TileType.SIDEWALK;
      ctx.heights[ctx.i] = 0;
    } else if (ctx.lx === midX && ctx.ly === 0) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
    } else {
      setBlockBuildingOrSidewalk(ctx, true, ctx.pickH());
    }
  },
  /**
   * 駐車場街区充填
   *
   * 隅の精算所建物以外は開放的な歩道・舗装スペースとして充填する。
   * 車両の逃げ場や視界が開けたエリアを都市内に確保するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  parking_lot: (ctx) => {
    setBlockBuildingOrSidewalk(ctx, ctx.lx === 0 && ctx.ly === 0, 2);
  },
  /**
   * 密集路地街区充填
   *
   * 十字の路地とアーケード屋根を残して低〜中層建物を密に配置する。
   * 繁華街や秋葉原・渋谷の裏路地的な密度感を再現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  dense_alley: (ctx) => {
    const midX = Math.floor(ctx.w / 2);
    const isAlley = ctx.lx === midX || ctx.ly === Math.floor(ctx.h / 2);
    if (isAlley) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      if (ctx.lx === midX) {
        ctx.elevatedTiles[ctx.i] = 3; // アーケード屋根
        ctx.elevatedHeights[ctx.i] = 2;
      }
    } else {
      setBlockBuildingOrSidewalk(ctx, true, ctx.pickH(-1));
    }
  },
  /**
   * 高層タワーデッキ街区充填
   *
   * 中央部に超高層コアを配置し、周囲を歩行者デッキ付き広場として充填する。
   * 西新宿や丸の内のような現代的再開発ビル群を表現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  tower_deck: (ctx) => {
    const isTowerCore =
      ctx.lx >= Math.floor(ctx.w * 0.25) &&
      ctx.lx <= Math.floor(ctx.w * 0.75) &&
      ctx.ly >= Math.floor(ctx.h * 0.25) &&
      ctx.ly <= Math.floor(ctx.h * 0.75);
    if (isTowerCore) {
      setBlockBuildingOrSidewalk(ctx, true, Math.max(7, ctx.pickH(2)));
    } else {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      ctx.elevatedTiles[ctx.i] = 3; // 歩行者デッキ
      ctx.elevatedHeights[ctx.i] = 2;
    }
  },
  /**
   * 駅前広場街区充填
   *
   * 北端のみ駅舎建物を配置し、残りを広い駅前ロータリー・広場として充填する。
   * 駅周辺に大きな空間と視認性の高いランドマークを作るため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  station_plaza: (ctx) => {
    setBlockBuildingOrSidewalk(ctx, ctx.lx >= 1 && ctx.lx <= ctx.w - 2 && ctx.ly === 0, 3);
  },
  /**
   * 埠頭倉庫街区充填
   *
   * 湾岸側の水面と規則的に並んだ低層倉庫群を充填する。
   * 東京湾岸エリア特有の倉庫街と水辺の景観を再現するため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  pier_warehouse: (ctx) => {
    if (ctx.ly >= ctx.h - 2 && ctx.biome === 'bay_warehouse') {
      ctx.tiles[ctx.i] = TileType.WATER;
      ctx.heights[ctx.i] = 0;
      return;
    }
    const isWarehouse = ctx.lx >= 1 && ctx.lx <= ctx.w - 2 && ctx.ly >= 1 && ctx.ly <= ctx.h - 3 && ctx.lx % 3 !== 0;
    setBlockBuildingOrSidewalk(ctx, isWarehouse, 2);
  },
  /**
   * 屋上連絡群街区充填
   *
   * 中央通路で分割された建物群を渡り廊下で繋ぐ街区パターンを充填する。
   * 立体的な構造と路地空間のバリエーションを増やすため。
   * @param ctx アーキタイプタイル充填コンテキスト
   */
  rooftop_cluster: (ctx) => {
    const isGap = ctx.lx === Math.floor(ctx.w / 2);
    if (isGap) {
      setBlockBuildingOrSidewalk(ctx, false, 0);
      if (ctx.ly === Math.floor(ctx.h / 2)) {
        ctx.elevatedTiles[ctx.i] = 3; // 渡り廊下
        ctx.elevatedHeights[ctx.i] = 3;
      }
    } else {
      setBlockBuildingOrSidewalk(ctx, true, 3 + Math.max(0, ctx.heightBias));
    }
  },
};

/**
 * 街区アーキタイプ充填
 *
 * 街区アーキタイプ 8 種のプロシージャル充填を実行し、建物・歩道・高架構造を生成する。
 * 単調な矩形ブロックではなくバイオームと役割に応じた立体的な街並みを作るため。
 * @param block 街区メタ情報
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param tiles 基本タイル種別配列
 * @param heights 建物高さ配列
 * @param sidewalkStyles 歩道スタイル配列
 * @param elevatedTiles 高架種別配列
 * @param elevatedHeights 高架高さ配列
 */
function fillBlockWithArchetype(
  block: MapBlockInfo,
  width: number,
  height: number,
  tiles: Uint8Array,
  heights: Uint8Array,
  sidewalkStyles: Uint8Array,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
): void {
  const { tileRect, archetype, biome, seed, heightBias } = block;
  const rng = createRng(seed);
  const [minH, maxH] = BIOME_HEIGHT_RANGE[biome];
  const filler = ARCHETYPE_FILLERS[archetype];

  /**
   * 建物高さ決定
   *
   * バイオームの高さ範囲・乱数・バイアスから 1..10 の建物高さを算出する。
   * 各建物に自然な高さのばらつきを持たせるため。
   * @param bias 追加高さバイアス
   * @returns クランプされた建物高さ（1..10）
   */
  const pickH = (bias = 0) => {
    const raw = minH + Math.floor(rng() * (maxH - minH + 1)) + heightBias + bias;
    return Math.max(1, Math.min(10, raw));
  };

  const xStart = Math.max(0, tileRect.x);
  const yStart = Math.max(0, tileRect.y);
  const xEnd = Math.min(width, tileRect.x + tileRect.w);
  const yEnd = Math.min(height, tileRect.y + tileRect.h);

  for (let ty = yStart; ty < yEnd; ty++) {
    for (let tx = xStart; tx < xEnd; tx++) {
      const i = ty * width + tx;
      if (tiles[i] === TileType.ROAD || sidewalkStyles[i] > 0 || tiles[i] === TileType.RAIL) {
        continue;
      }
      filler({
        i,
        lx: tx - tileRect.x,
        ly: ty - tileRect.y,
        w: tileRect.w,
        h: tileRect.h,
        biome,
        heightBias,
        tiles,
        heights,
        elevatedTiles,
        elevatedHeights,
        pickH,
      });
    }
  }
}

/**
 * 軸範囲縮小
 *
 * 開始・終了座標から道路や歩道で塞がれている端を内側に縮めて有効範囲を返す。
 * 街区矩形から道路・歩道領域を正確に除外するため。
 * @param start 開始座標
 * @param end 終了座標
 * @param isBlocked 指定座標が道路・歩道で塞がれているかの判定関数
 * @returns 縮小後の開始・終了座標ペア
 */
function shrinkAxisRange(start: number, end: number, isBlocked: (coord: number) => boolean): [number, number] {
  let a = start;
  let b = end;
  while (a < b && isBlocked(a)) a++;
  while (b > a && isBlocked(b)) b--;
  return [a, b];
}

/**
 * 街区矩形縮小
 *
 * アンカー間の矩形から道路・歩道タイルを除いた正味の街区矩形を算出する。
 * 最小サイズ（3x3）未満の狭小セルを除外し、建物配置可能な街区のみを抽出するため。
 * @param x0 初期左端 X 座標
 * @param x1 初期右端 X 座標
 * @param y0 初期上端 Y 座標
 * @param y1 初期下端 Y 座標
 * @param isRoadOrSw 道路または歩道タイルの判定関数
 * @returns 縮小後の街区矩形、または最小サイズ未満の場合 null
 */
function shrinkBlockRect(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  isRoadOrSw: (tx: number, ty: number) => boolean,
): { x: number; y: number; w: number; h: number } | null {
  const midY = Math.floor((y0 + y1) / 2);
  const midX = Math.floor((x0 + x1) / 2);
  const [bx0, bx1] = shrinkAxisRange(x0, x1, (x) => isRoadOrSw(x, midY));
  const [by0, by1] = shrinkAxisRange(y0, y1, (y) => isRoadOrSw(midX, y));

  const w = bx1 - bx0 + 1;
  const h = by1 - by0 + 1;
  if (w < 3 || h < 3) return null;
  return { x: bx0, y: by0, w, h };
}

/**
 * アーキタイプ連続重複判定
 *
 * 候補の街区アーキタイプが直前や過去の街区と連続しすぎていないか判定する。
 * 同じ見た目の街区が連続して景観が単調になるのを防ぐため。
 * @param archetype 判定対象のアーキタイプ
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param blocks これまでに生成された街区配列
 * @returns 連続制限に抵触する場合は true
 */
function hasArchetypeRepeat(
  archetype: BlockArchetype,
  prevArch: BlockArchetype | null,
  sameRun: number,
  blocks: MapBlockInfo[],
): boolean {
  if (archetype === prevArch && sameRun >= 1) return true;
  const lastBlockArch = blocks.length > 0 ? blocks[blocks.length - 1].archetype : null;
  const last2BlockArch = blocks.length > 1 ? blocks[blocks.length - 2].archetype : null;
  return archetype === lastBlockArch && archetype === last2BlockArch;
}

/**
 * 街区アーキタイプ選択
 *
 * オーバーライド設定や近傍・連続性制約を考慮して街区のアーキタイプを決定する。
 * バイオームらしさを保ちつつ多様な街区バリエーションを配置するため。
 * @param candidates バイオーム推奨アーキタイプ候補
 * @param overrideArch 手動オーバーライド指定
 * @param c セル列インデックス
 * @param r セル行インデックス
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param prevRow 前行同列セルのアーキタイプ
 * @param blocks 生成済み街区配列
 * @returns 選択されたアーキタイプ
 */
function pickBlockArchetype(
  candidates: BlockArchetype[],
  overrideArch: BlockArchetype | undefined,
  c: number,
  r: number,
  prevArch: BlockArchetype | null,
  sameRun: number,
  prevRow: BlockArchetype | undefined,
  blocks: MapBlockInfo[],
): BlockArchetype {
  if (overrideArch) return overrideArch;
  const archetype = candidates[(c + r) % candidates.length];
  if (!hasArchetypeRepeat(archetype, prevArch, sameRun, blocks)) return archetype;

  const lastBlockArch = blocks.length > 0 ? blocks[blocks.length - 1].archetype : null;
  /**
   * 代替アーキタイプ適格判定
   *
   * 候補が直前・前行・直近ブロックのいずれとも重複しないかを判定する。
   * 単調な連続配置を回避する代替候補を簡潔に検索するため。
   * @param cand 候補アーキタイプ
   * @returns 重複しない場合は true
   */
  const isValidAlt = (cand: BlockArchetype) => cand !== prevArch && cand !== prevRow && cand !== lastBlockArch;
  return candidates.find(isValidAlt) ?? candidates.find((cand) => cand !== lastBlockArch) ?? candidates[0];
}

/**
 * セルから都市街区構築
 *
 * 1つの格子セル矩形に対してバイオーム・アーキタイプを決定し、街区タイルを充填する。
 * 街区メタデータの生成とタイル充填処理を1セル単位にまとめるため。
 * @param ctx コンパイルコンテキスト
 * @param rect 街区タイル矩形
 * @param rect.x 街区左上タイル X 座標
 * @param rect.y 街区左上タイル Y 座標
 * @param rect.w 街区幅（タイル数）
 * @param rect.h 街区高さ（タイル数）
 * @param c セル列インデックス
 * @param r セル行インデックス
 * @param blockOverrides 街区オーバーライド設定
 * @param specSeed マップ基準シード
 * @param resolvedMapId 解決済みマップ ID
 * @param prevArch 直前セルのアーキタイプ
 * @param sameRun 現在の連続数
 * @param prevRow 前行同列セルのアーキタイプ
 * @param blocks 生成済み街区配列
 * @returns 生成された街区メタ情報
 */
function buildCityBlockFromCell(
  ctx: CompileContext,
  rect: { x: number; y: number; w: number; h: number },
  c: number,
  r: number,
  blockOverrides: BlockOverrides,
  specSeed: number,
  resolvedMapId: MapId,
  prevArch: BlockArchetype | null,
  sameRun: number,
  prevRow: BlockArchetype | undefined,
  blocks: MapBlockInfo[],
): MapBlockInfo {
  const { width, height, tiles, heights, sidewalkStyles, biomes, elevatedTiles, elevatedHeights } = ctx;
  const centerI = Math.floor(rect.y + rect.h / 2) * width + Math.floor(rect.x + rect.w / 2);
  const biome = BIOME_LIST_ORDER[biomes[centerI]] ?? 'shibuya_neon';
  const blockId = `blk_${resolvedMapId}_${c}_${r}`;
  const override = blockOverrides.blocks[blockId];
  const candidates = BIOME_PREFERRED_ARCHETYPES[override?.biome ?? biome];
  const archetype = pickBlockArchetype(candidates, override?.archetype, c, r, prevArch, sameRun, prevRow, blocks);
  const blockInfo: MapBlockInfo = {
    id: blockId,
    biome: override?.biome ?? biome,
    archetype,
    seed: override?.seed ?? specSeed + c * 31 + r * 97,
    heightBias: override?.heightBias ?? 0,
    tileRect: rect,
  };
  fillBlockWithArchetype(blockInfo, width, height, tiles, heights, sidewalkStyles, elevatedTiles, elevatedHeights);
  return blockInfo;
}

/**
 * 街区抽出・アーキタイプ充填
 * @param ctx コンパイルコンテキスト
 * @param anchors トポロジーアンカー配列
 * @param blockOverrides 街区オーバーライド設定
 * @param specSeed マップ基準シード
 * @param resolvedMapId 解決済みマップID
 * @returns 生成された街区情報配列
 * @description アンカー格子から街区矩形を抽出し、同一アーキタイプ3連続を避けつつ各街区を充填する。
 */
export function compileCityBlocks(
  ctx: CompileContext,
  anchors: TopologyAnchor[],
  blockOverrides: BlockOverrides,
  specSeed: number,
  resolvedMapId: MapId,
): MapBlockInfo[] {
  const { width, tiles, sidewalkStyles } = ctx;
  /**
   * 道路・歩道タイル判定
   *
   * 指定タイルが道路または装飾歩道であるかを判定する。
   * 街区矩形縮小時の境界判定コールバックとして使用するため。
   * @param tx タイル X 座標
   * @param ty タイル Y 座標
   * @returns 道路または歩道の場合は true
   */
  const isRoadOrSw = (tx: number, ty: number) => {
    const i = ty * width + tx;
    return tiles[i] === TileType.ROAD || sidewalkStyles[i] > 0;
  };

  const uniqueXs = Array.from(new Set(anchors.map((a) => a.gridPos.x))).sort((a, b) => a - b);
  const uniqueYs = Array.from(new Set(anchors.map((a) => a.gridPos.y))).sort((a, b) => a - b);
  const blocks: MapBlockInfo[] = [];
  const prevRowArch: BlockArchetype[] = [];

  for (let r = 0; r < uniqueYs.length - 1; r++) {
    let prevArch: BlockArchetype | null = null;
    let sameRun = 0;

    for (let c = 0; c < uniqueXs.length - 1; c++) {
      const rect = shrinkBlockRect(
        uniqueXs[c] + 1,
        uniqueXs[c + 1] - 1,
        uniqueYs[r] + 1,
        uniqueYs[r + 1] - 1,
        isRoadOrSw,
      );
      if (!rect) continue;

      const blockInfo = buildCityBlockFromCell(
        ctx,
        rect,
        c,
        r,
        blockOverrides,
        specSeed,
        resolvedMapId,
        prevArch,
        sameRun,
        prevRowArch[c],
        blocks,
      );
      blocks.push(blockInfo);
      sameRun = blockInfo.archetype === prevArch ? sameRun + 1 : 1;
      prevArch = blockInfo.archetype;
      prevRowArch[c] = blockInfo.archetype;
    }
  }
  return blocks;
}
