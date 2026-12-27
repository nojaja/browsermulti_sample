import type { BlueprintSlot } from '../schema/mapSchema';

/**
 * 32bit Mulberry32 決定論的擬似乱数生成器
 * @param seed 整数シード値
 * @returns 0 以上 1 未満の乱数を返す関数
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * すべての候補に共通する座標とシードのハッシュを計算する（FNV-1a）。
 * @param worldX ワールド X 座標
 * @param worldY ワールド Y 座標
 * @param seed マップシード
 * @returns 座標とシードを混ぜた 32bit 整数
 */
function hashPosition(worldX: number, worldY: number, seed: number): number {
  let h = 2166136261 ^ (seed >>> 0);
  const xi = Math.round(worldX * 100);
  const yi = Math.round(worldY * 100);
  h = Math.imul(h ^ (xi & 0xffff), 16777619);
  h = Math.imul(h ^ ((xi >>> 16) & 0xffff), 16777619);
  h = Math.imul(h ^ (yi & 0xffff), 16777619);
  return Math.imul(h ^ ((yi >>> 16) & 0xffff), 16777619);
}

/**
 * 座標とシードのハッシュに候補 ID を混ぜ、0〜1 に正規化する（FNV-1a + Murmur mix）。
 * @param positionHash 座標とシードのハッシュ
 * @param key 候補識別子
 * @returns 0〜1 の正規化浮動小数点数
 */
function hashToUnitFloat(positionHash: number, key: string): number {
  let h = positionHash;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) + 0.5) / 4294967296;
}

/**
 * 重み付き Rendezvous Hashing による決定論的ブループリント選定
 * 候補リストへ新規追加しても既存候補間の相対順位が変わらないため、街並みの局所安定性を保つ。
 * @param candidates 候補ブループリント配列
 * @param worldX ワールド X 座標
 * @param worldY ワールド Y 座標
 * @param seed シード値
 * @returns 選定されたブループリントスロット
 */
export function selectBlueprintRendezvous(
  candidates: BlueprintSlot[],
  worldX: number,
  worldY: number,
  seed: number,
): BlueprintSlot {
  if (candidates.length === 0) {
    throw new Error('selectBlueprintRendezvous: candidates must not be empty');
  }
  let best = candidates[0];
  let bestScore = Infinity;
  const positionHash = hashPosition(worldX, worldY, seed);
  for (const candidate of candidates) {
    const u = hashToUnitFloat(positionHash, candidate.assetId);
    const weight = Math.max(1e-6, candidate.weight);
    const score = -Math.log(u) / weight;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}
