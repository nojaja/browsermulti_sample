/**
 * 配置ブロックと道路の位置関係（占有の有無・正面の向き）をチャンクごとに 1 度だけ求める
 *
 * 1 つのワールドを作る間に、地表の種別・当たり判定・通り沿いの配置がそれぞれ全チャンクを生成する。
 * 道路までの距離はその都度変わらないので、道路形状が同じ間は結果を使い回す。
 */
import { getCachedRoadLayout, type RoadLayout } from '../../road/roadLayout';
import { type MapNode, type MapProject, PLACEMENT_BLOCKS_PER_CHUNK } from '../../schema/mapSchema';
import { blockCenter, isWorldPointBlockedByGraph, snapAngleTo90Deg } from '../placement';
import { createChunkMemo } from './chunkMemo';

/** 1 チャンク分のブロックと道路の位置関係（行優先。共有するので書き換えない） */
export interface ChunkRoadBlocks {
  /** 道路・川に塞がれていれば 1 */
  readonly blocked: Uint8Array;
  /** 最寄り道路を向く角度（90 度単位）[rad] */
  readonly facings: Float32Array;
}

/** 道路形状ごとの結果。道路を編集すると形状が作り直され、古い結果は一緒に破棄される */
const blocksOf = createChunkMemo<RoadLayout, ChunkRoadBlocks>();

/**
 * チャンク内の全ブロックについて道路との位置関係を求める
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns 位置関係
 */
function computeChunkRoadBlocks(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
): ChunkRoadBlocks {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const blocked = new Uint8Array(N * N);
  const facings = new Float32Array(N * N);
  for (let i = 0; i < blocked.length; i++) {
    const [wx, wy] = blockCenter(cx, cy, i % N, Math.floor(i / N));
    const hit = isWorldPointBlockedByGraph(project, nodeMap, wx, wy);
    blocked[i] = hit.blocked ? 1 : 0;
    facings[i] = snapAngleTo90Deg(hit.bestNormal.nx, hit.bestNormal.ny);
  }
  return { blocked, facings };
}

/**
 * チャンク内の全ブロックと道路の位置関係を返す（同じ道路形状なら同じオブジェクト）
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns 位置関係
 */
export function getChunkRoadBlocks(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
): ChunkRoadBlocks {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  return blocksOf(layout, cx, cy, () => computeChunkRoadBlocks(project, nodeMap, cx, cy));
}
