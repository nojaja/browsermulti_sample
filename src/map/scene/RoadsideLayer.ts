/**
 * 道路脇の斜面と、擁壁の上の白いガードレールの追加（terrain_elevation_and_road_draping §6.5・§6.6）
 */
import type * as THREE from 'three';
import { buildSurfaceKindGrid } from '../../domain/placement/proceduralStructures';
import { type GroundPatch, paintGroundTriangle } from '../../domain/placement/structures/GroundPatches';
import type { WallGuardrail } from '../../domain/road/network/WallGuardrails';
import type { MapProject } from '../../domain/schema/mapSchema';
import { compactStaticGeometry } from '../geometry/CompactGeometry';
import { buildRoadsideSlopeMesh } from '../geometry/ProceduralMeshBuilder';
import { buildGroundPatchMesh } from '../roads/GroundEdgeMesh';
import { buildWallGuardrailMeshes } from '../roads/WallGuardrailMesh';
import { ensureChunkEntry, markGround, markNoOcclusion, toChunkIdx } from './ChunkMeshes';
import { getPlazaTexture } from './SceneTextures';
import type { PreviewSceneDescriptor, V3ChunkRenderEntry } from './SceneTypes';

/** チャンク 1 つ分の道路脇 */
interface RoadsideBucket {
  cx: number;
  cy: number;
  /** 斜面の三角形（x, 高さ, y を 3 頂点） */
  slopes: Float32Array[];
  rails: WallGuardrail[];
}

/**
 * 斜面とガードレールをチャンクへ振り分ける
 * @param desc シーン記述子
 * @returns チャンクごとの道路脇
 */
function splitByChunk(desc: PreviewSceneDescriptor): Map<string, RoadsideBucket> {
  const buckets = new Map<string, RoadsideBucket>();
  /**
   * 位置のあるチャンク
   * @param x ワールド X
   * @param y ワールド Y
   * @returns チャンク
   */
  const bucketAt = (x: number, y: number): RoadsideBucket => {
    const [cx, cy] = [toChunkIdx(x), toChunkIdx(y)];
    const key = `${cx},${cy}`;
    const bucket = buckets.get(key) ?? { cx, cy, slopes: [], rails: [] };
    buckets.set(key, bucket);
    return bucket;
  };
  const slopes = desc.slopeVertices ?? new Float32Array(0);
  for (let i = 0; i < slopes.length; i += 9) {
    const vertices = slopes.subarray(i, i + 9);
    bucketAt(vertices[0], vertices[2]).slopes.push(vertices);
  }
  for (const rail of desc.wallGuardrails ?? []) {
    const middle = rail.line[Math.floor(rail.line.length / 2)];
    bucketAt(middle.x, middle.y).rails.push(rail);
  }
  return buckets;
}

/**
 * 斜面のメッシュを、隣の地面と同じ塗り分けで作る（公園と広場の境は、地面と同じ揺らぐ形でつながる）
 * @param patches 塗り分けた三角形
 * @returns 舗装・芝・境のメッシュ（無い物は null）
 */
function buildSlopeMeshes(patches: readonly GroundPatch[]): Array<THREE.Mesh | null> {
  const plain = patches.filter((patch) => !patch.cell);
  const [grass, paved] = [plain.filter((patch) => patch.isPark), plain.filter((patch) => !patch.isPark)];
  const edge = buildGroundPatchMesh(patches, getPlazaTexture());
  if (edge) edge.name = 'roadsideSlope';
  return [
    buildRoadsideSlopeMesh(
      paved.map(({ vertices, plazaColorHex }) => ({ vertices, colorHex: plazaColorHex })),
      getPlazaTexture(),
    ),
    buildRoadsideSlopeMesh(
      grass.map(({ vertices, parkColorHex }) => ({ vertices, colorHex: parkColorHex })),
      null,
    ),
    edge,
  ];
}

/**
 * 道路脇の斜面とガードレールをチャンクごとに追加する
 * @param worldGroup 追加先
 * @param desc シーン記述子
 * @param project マッププロジェクト（地面の種別と色を求める）
 * @param chunkEntries チャンクエントリ辞書
 * @param filter 構築対象チャンク（省略時は全チャンク）
 */
export function addRoadside(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  project: MapProject,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: ReadonlySet<string>,
): void {
  const paint = paintGroundTriangle(project, buildSurfaceKindGrid(project));
  for (const [key, bucket] of splitByChunk(desc)) {
    if (filter && !filter.has(key)) continue;
    const { group } = ensureChunkEntry(chunkEntries, worldGroup, bucket.cx, bucket.cy);
    const slopes = buildSlopeMeshes(bucket.slopes.flatMap(paint));
    const rails = buildWallGuardrailMeshes(bucket.rails).map(markNoOcclusion);
    for (const mesh of [...slopes.map(markGround), ...rails]) {
      if (!mesh) continue;
      compactStaticGeometry(mesh);
      group.add(mesh);
    }
  }
}
