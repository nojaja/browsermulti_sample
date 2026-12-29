/**
 * 鉄道路線データ構造・スポーン位置決定・複数車両編成の軌道サンプリング純粋関数群。
 */

/** 描画と走行音が共有する先頭からの車両順と中心間隔 [m] */
export const TRAIN_CONSIST = ['train', 'train_middle', 'train_middle', 'train'] as const;
export const TRAIN_CAR_SPACING = 20.4;

/** 軌道上の 1 点（z 省略時は地面標高をランタイムで補完） */
export interface RailTrackPoint {
  x: number;
  y: number;
  z?: number;
}

/** 線路を支える・覆う構造（走行音の響きに使う） */
export interface RailStructure {
  /** 高架橋の上か */
  viaduct: boolean;
  /** 周りを覆われているか（トンネル・人工地盤の下） */
  tunnel: boolean;
}

/** 地上の線路 */
const GROUND_RAIL_STRUCTURE: RailStructure = { viaduct: false, tunnel: false };

/** 運行対象の鉄道路線定義 */
export interface RailTrack {
  id: string;
  points: RailTrackPoint[];
  /** 環状線の場合は true、始点・終点を持つ開放線の場合は false */
  closed: boolean;
  /** 上り・下りの組になる相手の線路 ID（1 本だけの路線には無い。列車は points の順に走る） */
  pairedTrackId?: string;
  /** 点 i から次の点までの構造（省略時は地上） */
  segmentStructures?: RailStructure[];
}

/** プレイ可能境界（セーフエリア）の判定情報 */
export interface RailPlayableBounds {
  hasBorder: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** 路線の初期スポーン情報 */
export interface RailSpawnState {
  startIndex: number;
  nextWaypointIndex: number;
  direction: 1 | -1;
}

/** 軌道上でサンプリングされた車両 1 両分の姿勢 */
export interface RailCarPose {
  x: number;
  y: number;
  z?: number;
  angle: number;
  /** 開放線の有効範囲内にあるか（範囲外ならトンネル/境界外として非表示にできる） */
  inBounds: boolean;
}

/**
 * 座標がセーフエリア（プレイ可能境界）の外側にあるか判定する。
 * @param x ワールド X 座標 [m]
 * @param y ワールド Y 座標 [m]
 * @param bounds プレイ可能境界
 * @returns 外側にある場合は true
 */
export function isOutsideSafeArea(x: number, y: number, bounds: RailPlayableBounds | undefined): boolean {
  if (!bounds?.hasBorder) return false;
  return x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY;
}

/**
 * 線路とセーフエリア境界から列車の初期スポーン位置・次目標・進行方向を決定する。
 * - 上り・下りの組になる開放線は、線路ごとに走る向きが決まっているため、必ず始点からスポーンする。
 * - 1 本だけの開放線で片端のみセーフエリア外の場合は、外側の端末からスポーンして内側へ向かう。
 * - 開放線で両端とも外／両端とも内の場合は始点（index 0）からスポーンする。
 * - 環状線の場合は外側のウェイポイントがあればそこからスポーンする。
 * @param track 路線定義
 * @param bounds プレイ可能境界
 * @returns 初期スポーン状態
 */
export function resolveRailSpawn(track: RailTrack, bounds: RailPlayableBounds | undefined): RailSpawnState {
  const n = track.points.length;
  if (n < 2) {
    return { startIndex: 0, nextWaypointIndex: 0, direction: 1 };
  }

  if (track.closed) {
    const outside = track.points.findIndex((p) => isOutsideSafeArea(p.x, p.y, bounds));
    const startIndex = Math.max(outside, 0);
    return {
      startIndex,
      nextWaypointIndex: (startIndex + 1) % n,
      direction: 1,
    };
  }

  const startOut = isOutsideSafeArea(track.points[0].x, track.points[0].y, bounds);
  const endOut = isOutsideSafeArea(track.points[n - 1].x, track.points[n - 1].y, bounds);
  if (!track.pairedTrackId && !startOut && endOut) {
    return {
      startIndex: n - 1,
      nextWaypointIndex: n - 2,
      direction: -1,
    };
  }
  return {
    startIndex: 0,
    nextWaypointIndex: 1,
    direction: 1,
  };
}

/**
 * 路線上の折れ線累積距離テーブルを構築する。
 * @param points 軌道点列
 * @param closed 環状線か
 * @returns 各点までの累積距離（長さは closed なら points.length + 1、それ以外は points.length）と全長
 */
export function buildRailArcLengths(
  points: readonly RailTrackPoint[],
  closed: boolean,
): { cumulative: number[]; totalLength: number } {
  const cumulative: number[] = [0];
  const n = points.length;
  const segCount = closed ? n : Math.max(0, n - 1);
  let total = 0;
  for (let i = 0; i < segCount; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cumulative.push(total);
  }
  return { cumulative, totalLength: total };
}

/**
 * 列車が走っている線分の番号を返す（線分 i は点 i から次の点まで）
 * @param track 路線定義（点は 2 つ以上）
 * @param nextWaypointIndex 次に目指すウェイポイントインデックス
 * @param direction 進行方向 (+1 / -1)
 * @returns 線分の番号
 */
function currentSegmentIndex(track: RailTrack, nextWaypointIndex: number, direction: 1 | -1): number {
  const n = track.points.length;
  // 順方向なら目指す点の手前、逆方向なら目指す点から始まる線分にいる
  const seg = direction === 1 ? nextWaypointIndex - 1 : nextWaypointIndex;
  return track.closed ? (seg + n) % n : Math.max(0, Math.min(n - 2, seg));
}

/**
 * 列車が走っている線路の構造（高架・トンネル）を返す
 * @param track 路線定義（無ければ地上とみなす）
 * @param nextWaypointIndex 次に目指すウェイポイントインデックス
 * @param direction 進行方向 (+1 / -1)
 * @returns 線路の構造
 */
export function railStructureAt(track: RailTrack | null, nextWaypointIndex: number, direction: 1 | -1): RailStructure {
  if (!track?.segmentStructures) return GROUND_RAIL_STRUCTURE;
  return track.segmentStructures[currentSegmentIndex(track, nextWaypointIndex, direction)] ?? GROUND_RAIL_STRUCTURE;
}

/**
 * 現在位置と目標ウェイポイントから、先頭車両の路線上での累積距離 [m] を求める。
 * @param track 路線定義
 * @param cumulative 累積距離テーブル
 * @param x 先頭車両 X
 * @param y 先頭車両 Y
 * @param nextWaypointIndex 次に目指すウェイポイントインデックス
 * @param direction 進行方向 (+1 / -1)
 * @returns 始点からの累積距離 [m]
 */
export function projectTrainArcDistance(
  track: RailTrack,
  cumulative: readonly number[],
  x: number,
  y: number,
  nextWaypointIndex: number,
  direction: 1 | -1,
): number {
  const n = track.points.length;
  if (n < 2) return 0;

  const segIdx = currentSegmentIndex(track, nextWaypointIndex, direction);
  const a = track.points[segIdx];
  const b = track.points[(segIdx + 1) % n];
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const segLenSq = vx * vx + vy * vy;
  if (segLenSq < 1e-6) return cumulative[segIdx];
  const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / segLenSq));
  return cumulative[segIdx] + t * Math.sqrt(segLenSq);
}

/**
 * 路線一覧（またはフォールバック環状線）から ID に一致する路線を解決する。
 * @param tracks 路線一覧
 * @param fallbackLoop フォールバック環状線点列
 * @param trackId 路線 ID
 * @returns 解決した路線（見つからない場合は null）
 */
export function findRailTrackById(
  tracks: readonly RailTrack[] | undefined,
  fallbackLoop: readonly RailTrackPoint[],
  trackId: string | null,
): RailTrack | null {
  if (tracks && tracks.length > 0) {
    const matched = tracks.find((t) => t.id === trackId);
    const candidate = matched && matched.points.length >= 2 ? matched : tracks[0];
    return candidate.points.length >= 2 ? candidate : null;
  }
  if (fallbackLoop.length >= 2) {
    return { id: 'loop_main', points: [...fallbackLoop], closed: fallbackLoop.length >= 4 };
  }
  return null;
}

/**
 * 累積距離テーブル上で距離 d が属する線分インデックスを求める。
 * @param cumulative 累積距離テーブル
 * @param segCount 線分数
 * @param d 始点からの距離
 * @returns 線分インデックス
 */
function findArcSegmentIndex(cumulative: readonly number[], segCount: number, d: number): number {
  for (let i = 0; i < segCount; i++) {
    if (d <= cumulative[i + 1]) return i;
  }
  return segCount - 1;
}

/**
 * 始点からの累積距離に対応する軌道上の姿勢を線形補間で返す。
 * @param track 路線定義
 * @param cumulative 累積距離テーブル
 * @param totalLength 路線全長
 * @param arcDist 始点からの累積距離 [m]
 * @param direction 車両の進行方向 (+1 / -1)
 * @returns サンプリングした姿勢
 */
export function sampleRailTrackAtDistance(
  track: RailTrack,
  cumulative: readonly number[],
  totalLength: number,
  arcDist: number,
  direction: 1 | -1,
): RailCarPose {
  const n = track.points.length;
  if (n === 0) return { x: 0, y: 0, angle: 0, inBounds: false };
  if (n === 1 || totalLength <= 1e-6) {
    const p = track.points[0];
    return { x: p.x, y: p.y, z: p.z, angle: 0, inBounds: true };
  }

  const inBounds = track.closed || (arcDist >= 0 && arcDist <= totalLength);
  const d = track.closed
    ? ((arcDist % totalLength) + totalLength) % totalLength
    : Math.max(0, Math.min(totalLength, arcDist));
  const segIdx = findArcSegmentIndex(cumulative, track.closed ? n : n - 1, d);
  const a = track.points[segIdx];
  const b = track.points[(segIdx + 1) % n];
  const segLen = Math.max(1e-6, cumulative[segIdx + 1] - cumulative[segIdx]);
  const t = (d - cumulative[segIdx]) / segLen;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const baseAngle = Math.atan2(dy, dx);
  const z = a.z !== undefined && b.z !== undefined ? a.z + (b.z - a.z) * t : (a.z ?? b.z);

  return { x: a.x + dx * t, y: a.y + dy * t, z, angle: direction === 1 ? baseAngle : baseAngle + Math.PI, inBounds };
}
