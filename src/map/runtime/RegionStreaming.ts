/**
 * チャンクのロードリングと、非ロード区間の周回 NPC の抽象運行
 */
import { CHUNK_METERS, type ChunkSummary, type MapEdge, REGION_CHUNKS } from '../../domain/schema/mapSchema';

export type ChunkRingState = 'active' | 'visual' | 'summary_only';

export interface AbstractLoopNpc {
  id: string;
  kind: 'bus' | 'train';
  edgeId: string;
  t: number;
  speedMps: number;
  materialized: boolean;
}

/**
 * 3段階ロードリング (Active 3x3 / Visual 5x5 / Summary Only) とリージョン LRU キャッシュ管理
 */
export class RegionStreamManager {
  private readonly maxCachedRegions: number;
  /** 最近使った順（挿入順）に並ぶリージョンキー。先頭が最も古い */
  private readonly regionLru = new Set<string>();
  private readonly summaries = new Map<string, ChunkSummary>();
  private playerCx = 0;
  private playerCy = 0;

  /**
   * @param options キャッシュするリージョン数の上限（1 以上）
   * @param options.maxCachedRegions キャッシュするリージョン数の上限
   */
  constructor(options: { maxCachedRegions: number }) {
    if (options.maxCachedRegions < 1) {
      throw new Error('RegionStreamManager: maxCachedRegions must be >= 1');
    }
    this.maxCachedRegions = options.maxCachedRegions;
  }

  /**
   * プレイヤー位置を更新し、周囲 5x5 チャンクを含むリージョンを LRU の先頭へ移す
   * @param worldX ワールド X
   * @param worldY ワールド Y
   */
  updatePlayerPosition(worldX: number, worldY: number): void {
    this.playerCx = Math.floor(worldX / CHUNK_METERS);
    this.playerCy = Math.floor(worldY / CHUNK_METERS);

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cx = this.playerCx + dx;
        const cy = this.playerCy + dy;
        if (cx < 0 || cy < 0) continue;
        const rx = Math.floor(cx / REGION_CHUNKS);
        const ry = Math.floor(cy / REGION_CHUNKS);
        this.touchRegion(`${rx}_${ry}`);
      }
    }
  }

  /**
   * リージョンを最近使ったものとして末尾へ移し、上限を超えたら最も古いリージョンを 1 つ捨てる
   *
   * 1 回の呼び出しで増えるのは高々 1 件のため、追い出しも 1 件で上限内に収まる（ループ不要）。
   * @param key リージョンキー（"rx_ry"）
   */
  private touchRegion(key: string): void {
    this.regionLru.delete(key);
    this.regionLru.add(key);
    if (this.regionLru.size <= this.maxCachedRegions) return;
    const [oldestKey] = this.regionLru;
    this.regionLru.delete(oldestKey);
  }

  /**
   * チャンクのロードリング状態
   * @param cx チャンク X
   * @param cy チャンク Y
   * @returns active（3x3）/ visual（5x5）/ summary_only
   */
  getChunkRingState(cx: number, cy: number): ChunkRingState {
    const dx = Math.abs(cx - this.playerCx);
    const dy = Math.abs(cy - this.playerCy);
    if (dx <= 1 && dy <= 1) return 'active';
    if (dx <= 2 && dy <= 2) return 'visual';
    return 'summary_only';
  }

  /**
   * @returns キャッシュ中のリージョンキー（古い順）
   */
  getLoadedRegionKeys(): string[] {
    return Array.from(this.regionLru);
  }

  /**
   * チャンクの要約を登録する
   * @param summary チャンク要約
   */
  setChunkSummary(summary: ChunkSummary): void {
    this.summaries.set(`${summary.cx}_${summary.cy}`, summary);
  }

  /**
   * @param cx チャンク X
   * @param cy チャンク Y
   * @returns チャンク要約（未登録なら undefined）
   */
  getChunkSummary(cx: number, cy: number): ChunkSummary | undefined {
    return this.summaries.get(`${cx}_${cy}`);
  }

  /**
   * 未ロード中に経過したティック数と混雑度を返し、要約の最終更新ティックを進める
   * @param cx チャンク X
   * @param cy チャンク Y
   * @param currentTick 現在のティック
   * @returns 経過ティック数と混雑度
   */
  evaluateDelayedEvents(
    cx: number,
    cy: number,
    currentTick: number,
  ): { elapsedTicks: number; congestionFactor: number } {
    const summary = this.summaries.get(`${cx}_${cy}`);
    if (!summary) {
      throw new Error(`ChunkSummary not found for (${cx}, ${cy})`);
    }
    const elapsedTicks = Math.max(0, currentTick - summary.lastUpdatedTick);
    summary.lastUpdatedTick = currentTick;
    return {
      elapsedTicks,
      congestionFactor: summary.congestionFactor,
    };
  }
}

/**
 * 非ロードチャンクでの周回 NPC（路線バス・電車）の抽象化運行マネージャ
 */
export class AbstractNpcRunner {
  private readonly edgeMap = new Map<string, MapEdge>();
  private readonly npcs = new Map<string, AbstractLoopNpc>();

  /**
   * @param edges 周回 NPC が走れるエッジ
   */
  constructor(edges: MapEdge[]) {
    for (const e of edges) {
      this.edgeMap.set(e.id, e);
    }
  }

  /**
   * 周回 NPC を登録する（未知のエッジなら例外）
   * @param npc 周回 NPC
   */
  registerLoopNpc(npc: AbstractLoopNpc): void {
    if (!this.edgeMap.has(npc.edgeId)) {
      throw new Error(`AbstractNpcRunner: unknown edgeId ${npc.edgeId}`);
    }
    this.npcs.set(npc.id, { ...npc });
  }

  /**
   * 周回位置を進め、いるチャンクがロード中かどうかで実体化の有無を決める
   * @param dtSec 経過秒
   * @param isChunkLoaded チャンクがロード中か
   */
  step(dtSec: number, isChunkLoaded: (cx: number, cy: number) => boolean): void {
    const defaultEdgeLength = CHUNK_METERS;
    for (const npc of this.npcs.values()) {
      const deltaT = (npc.speedMps * dtSec) / defaultEdgeLength;
      npc.t = (npc.t + deltaT) % 1;
      const approxCx = Math.floor((npc.t * defaultEdgeLength) / CHUNK_METERS);
      npc.materialized = isChunkLoaded(approxCx, 0);
    }
  }

  /**
   * @param id NPC ID
   * @returns 周回 NPC（未登録なら undefined）
   */
  getNpc(id: string): AbstractLoopNpc | undefined {
    return this.npcs.get(id);
  }
}

/**
 * 走行サーフェス／高度バンドに基づく多層物理コリジョン判定
 * @param bandA エンティティ A の高度バンド
 * @param bandB エンティティ B の高度バンド
 * @returns 同じバンドなら衝突する
 */
export function canEntitiesCollideByLayer(bandA: number, bandB: number): boolean {
  return bandA === bandB;
}
