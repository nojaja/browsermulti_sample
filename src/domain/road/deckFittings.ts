import { pointsBounds } from '../math/bounds';
/**
 * 高架道路の防音壁と照明柱の配置（road_geometry_and_junction §9.8）
 *
 * どちらも線ごとの指定で、壁高欄の上に立てる。
 */
import { evenPositions } from '../math/cellGrid';
import { pointInPolygon } from '../math/scalar';
import type { MapEdge } from '../schema/mapSchema';
import { type Vec2, pointAtDistance, polylineLength, shiftAlongTangent } from './centerline';
import { heightAt } from './expressway';
import { roadHalfWidth } from './profiles';
import { isOneway } from './roadLanes';
import type { LayoutNode } from './roadLayout';
import { VIADUCT_BARRIER_HEIGHT, VIADUCT_BARRIER_WIDTH, type ViaductDeckOutline } from './viaductStructure';

/** 壁高欄の天端から防音壁の上端までの高さ [m] */
export const SOUND_WALL_HEIGHT = 2;
/** 防音壁の支柱の最大の間隔 [m] */
export const SOUND_WALL_PANEL = 5;
/** 照明柱の高さ（路面から）・間隔・線の両端の空き [m] */
export const DECK_LIGHT_HEIGHT = 7;
export const DECK_LIGHT_SPACING = 30;
export const DECK_LIGHT_END_MARGIN = 12;
/** 照明が照らす範囲の、線に沿った長さの半分 [m] */
const DECK_LIGHT_POOL_REACH = 11;
/** 上に重なる床版の路面と、部材の上端との間に要る高さ（床版と桁の厚み）[m] */
const DECK_CLEARANCE = 2;
/** 同じ高さの床版とみなす高低差 [m] */
const SAME_LEVEL = 1;

/** 防音壁の板 1 枚（高さは路面の標高） */
export interface SoundWallPanel {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

/** 高架の照明柱 1 本 */
export interface DeckLight {
  edgeId: string;
  side: 'left' | 'right';
  /** 線の始まりからの距離 [m] */
  along: number;
  x: number;
  y: number;
  /** 路面の標高 [m] */
  z: number;
  /** 灯具の向き（車道側）[rad] */
  angle: number;
  /** 照らす路面の四隅 [x, y, 標高] */
  pool: [Vec3, Vec3, Vec3, Vec3];
}

type Vec3 = [number, number, number];

/** 高架道路の付属物 */
export interface DeckFittings {
  walls: SoundWallPanel[];
  lights: DeckLight[];
}

/** 付属物を付ける線と、その床版 */
export interface FittedDeck {
  edge: MapEdge;
  pts: Vec2[];
  centerZs: readonly number[];
  /** この線自身の床版（重なりの判定から除く） */
  own: ReadonlySet<ViaductDeckOutline>;
}

/**
 * 合流・分岐の口元（2 本の線の床版が離れるまでの、1 枚の路面）の外周
 *
 * 線の床版は口元の手前で終わるため、付属物が途切れないよう、外周の壁高欄に沿って続ける。
 */
export interface FittedRim {
  /** 壁高欄の線（枝 0 の口元から枝 1 の口元へ。路面は線の向きの +n 側にある） */
  line: Vec2[];
  zAt: (p: Vec2) => number;
  arms: [RimArm, RimArm];
}

/** 外周の端につながる線 */
interface RimArm {
  edge: MapEdge;
  /** 線のどちらの端がこの接続点か */
  end: 'from' | 'to';
}

/**
 * 高架の接続点の隅から、付属物を続ける外周を集める
 * @param ln レイアウトノード
 * @param edgeMap 線 ID → 線
 * @param zAt 路面の標高
 * @returns 外周
 */
export function collectFittedRims(
  ln: LayoutNode,
  edgeMap: ReadonlyMap<string, MapEdge>,
  zAt: FittedRim['zAt'],
): FittedRim[] {
  const arms = ln.arms.map(({ edgeId, end }): RimArm => ({ edge: edgeMap.get(edgeId) as MapEdge, end }));
  const isDeck = arms.every(({ edge }) => canHaveDeckLights(edge)) && arms.some(({ edge }) => canHaveSoundWall(edge));
  if (!isDeck || !arms.some(({ edge }) => edge.soundWall || edge.deckLights)) return [];
  return ln.sidewalkCorners.map(({ inner }, i) => ({
    line: inner,
    zAt,
    arms: [arms[i], arms[(i + 1) % arms.length]],
  }));
}

/**
 * 防音壁を付けられる線か（高架の道路だけ。取付道路は地面に近づくため付けない）
 * @param edge 線
 * @returns 付けられるなら true
 */
export function canHaveSoundWall(edge: Pick<MapEdge, 'kind' | 'elevationMode'>): boolean {
  return edge.kind === 'road' && edge.elevationMode === 'viaduct';
}

/**
 * 照明柱を付けられる線か（高架の道路と取付道路）
 * @param edge 線
 * @returns 付けられるなら true
 */
export function canHaveDeckLights(edge: Pick<MapEdge, 'kind' | 'elevationMode'>): boolean {
  return canHaveSoundWall(edge) || (edge.kind === 'road' && edge.elevationMode === 'ramp');
}

/**
 * 点に、ほかの床版が重なるか（同じ高さか、部材の上端の近くまでにある床版）
 * @param decks 床版
 * @param own この線自身の床版
 * @param at 位置と路面の標高
 * @param height 路面から部材の上端までの高さ [m]
 * @returns 重なるなら true
 */
function hitsOtherDeck(
  decks: readonly ViaductDeckOutline[],
  own: FittedDeck['own'],
  at: Vec3,
  height: number,
): boolean {
  const [x, y, z] = at;
  return decks.some((deck) => {
    if (own.has(deck)) return false;
    const { minX, minY, maxX, maxY } = deckBounds(deck);
    if (x < minX || x > maxX || y < minY || y > maxY) return false;
    return deck.left.slice(1).some((l1, i) => {
      const [l0, r0, r1] = [deck.left[i], deck.right[i], deck.right[i + 1]];
      const gap = (l0[2] + l1[2]) / 2 - z;
      const isNear = gap > -SAME_LEVEL && gap < height + DECK_CLEARANCE;
      return (
        isNear &&
        pointInPolygon(
          x,
          y,
          [l0, l1, r1, r0].map(([px, py]): Vec2 => [px, py]),
        )
      );
    });
  });
}

const boundsCache = new WeakMap<ViaductDeckOutline, ReturnType<typeof pointsBounds>>();

/**
 * 床版の外接矩形
 * @param deck 床版
 * @returns 外接矩形
 */
function deckBounds(deck: ViaductDeckOutline): ReturnType<typeof pointsBounds> {
  const cached = boundsCache.get(deck);
  if (cached) return cached;
  const bounds = pointsBounds([...deck.left, ...deck.right].map(([x, y]): Vec2 => [x, y]));
  boundsCache.set(deck, bounds);
  return bounds;
}

/** 壁高欄の線に沿って部材を並べるための、線と標高 */
interface Rail {
  pts: Vec2[];
  /** 線の始まりからの距離 → 路面の標高 */
  zAt: (s: number) => number;
}

/**
 * 線に沿って、防音壁の板を並べる
 * @param rail 線と標高
 * @param offset 線からの横のずれ [m]
 * @returns 板
 */
function planWallPanels(rail: Rail, offset: number): SoundWallPanel[] {
  const { pts, zAt } = rail;
  const length = polylineLength(pts);
  const count = Math.max(1, Math.ceil(length / SOUND_WALL_PANEL));
  const posts = Array.from({ length: count + 1 }, (_, i): Vec3 => {
    const s = (length * i) / count;
    const [x, y] = shiftAlongTangent(pointAtDistance(pts, s), 0, offset);
    return [x, y, zAt(s)];
  });
  return posts.slice(1).map(([x1, y1, z1], i): SoundWallPanel => {
    const [x0, y0, z0] = posts[i];
    return { x0, y0, z0, x1, y1, z1 };
  });
}

/** 照明柱 1 列の置き方 */
interface LightRow extends Rail {
  edgeId: string;
  side: DeckLight['side'];
  start: number;
  /** 線から柱までの横のずれと、照らす路面の両端の横のずれ [m] */
  post: number;
  across: [number, number];
}

/**
 * 照明柱を 1 列並べる
 * @param row 置き方
 * @returns 照明柱
 */
function planLightRow(row: LightRow): DeckLight[] {
  const { pts, zAt, edgeId, side, post, across } = row;
  const length = polylineLength(pts);
  const sign = side === 'left' ? 1 : -1;
  return evenPositions(row.start, length - DECK_LIGHT_END_MARGIN, DECK_LIGHT_SPACING).map((along): DeckLight => {
    const at = pointAtDistance(pts, along);
    const [x, y] = shiftAlongTangent(at, 0, post);
    /**
     * 照らす路面の隅
     * @param ds 線に沿ったずれ
     * @param offset 横のずれ
     * @returns 位置と標高
     */
    const corner = (ds: number, offset: number): Vec3 => {
      const s = Math.max(0, Math.min(length, along + ds));
      return [...shiftAlongTangent(pointAtDistance(pts, s), 0, offset), zAt(s)];
    };
    const reach = DECK_LIGHT_POOL_REACH;
    const [low, high] = across;
    return {
      edgeId,
      side,
      along,
      x,
      y,
      z: zAt(along),
      angle: Math.atan2(-sign * at.tangent[0], sign * at.tangent[1]),
      pool: [corner(-reach, low), corner(reach, low), corner(reach, high), corner(-reach, high)],
    };
  });
}

/**
 * 照明柱を立てる側と、始まりの位置（一方通行は標識と反対の、進行方向の右側だけ。対面通行は左右で互い違い）
 * @param edge 線
 * @returns 側と始まりの位置 [m]
 */
function lightRows(edge: MapEdge): Array<[DeckLight['side'], number]> {
  if (!isOneway(edge)) {
    return [
      ['left', DECK_LIGHT_END_MARGIN],
      ['right', DECK_LIGHT_END_MARGIN + DECK_LIGHT_SPACING / 2],
    ];
  }
  // 横オフセットの正の側（left）は、線の向きに進む車から見て右にある
  return [[edge.onewayDirection === 'backward' ? 'right' : 'left', DECK_LIGHT_END_MARGIN]];
}

/** 並べた部材と、重なりの判定から除く床版 */
interface FittingGroup extends DeckFittings {
  own: FittedDeck['own'];
}

/**
 * 線 1 本の左右に、防音壁と照明柱を並べる
 * @param fitted 線
 * @returns 部材
 */
function planEdgeFittings(fitted: FittedDeck): FittingGroup {
  const { edge, pts, centerZs, own } = fitted;
  /**
   * 路面の標高
   * @param s 線の始まりからの距離
   * @returns 標高
   */
  const zAt = (s: number): number => heightAt(pts, centerZs, s);
  const rail: Rail = { pts, zAt };
  const half = roadHalfWidth(edge.roadProfile);
  const offset = half + VIADUCT_BARRIER_WIDTH / 2;
  const hasWall = edge.soundWall && canHaveSoundWall(edge);
  const rows = edge.deckLights && canHaveDeckLights(edge) ? lightRows(edge) : [];
  return {
    own,
    walls: hasWall ? [offset, -offset].flatMap((o) => planWallPanels(rail, o)) : [],
    lights: rows.flatMap(([side, start]) =>
      planLightRow({
        ...rail,
        edgeId: edge.id,
        side,
        start,
        post: side === 'left' ? offset : -offset,
        across: [-half, half],
      }),
    ),
  };
}

/**
 * 合流・分岐の口元の外周に、防音壁と照明柱を続ける（照明柱は、走る車の右側にある外周だけ）
 * @param rim 外周
 * @param own 両端の線の床版（重なりの判定から除く）
 * @returns 部材
 */
function planRimFittings(rim: FittedRim, own: FittedDeck['own']): FittingGroup {
  const { line, arms } = rim;
  /**
   * 路面の標高
   * @param s 外周の始まりからの距離
   * @returns 標高
   */
  const zAt = (s: number): number => rim.zAt(pointAtDistance(line, s).point);
  const rail: Rail = { pts: line, zAt };
  const edges = arms.map((a) => a.edge);
  const [{ edge, end }] = arms;
  // 枝 0 が接続点から離れる向きに走るとき、この外周は進行方向の右側にある
  const isRightSide = !isOneway(edge) || (end === 'from') === (edge.onewayDirection !== 'backward');
  const hasLights = isRightSide && edges.some((e) => e.deckLights && canHaveDeckLights(e));
  const width = Math.min(...edges.map((e) => roadHalfWidth(e.roadProfile))) * 2;
  const row: LightRow = {
    ...rail,
    edgeId: edge.id,
    side: 'right',
    start: DECK_LIGHT_END_MARGIN,
    post: 0,
    across: [0, width],
  };
  return {
    own,
    walls: edges.some((e) => e.soundWall && canHaveSoundWall(e)) ? planWallPanels(rail, 0) : [],
    lights: hasLights ? planLightRow(row) : [],
  };
}

/**
 * 高架道路の防音壁と照明柱を計画する
 *
 * ほかの床版に当たる板と柱は置かない（立体交差で、相手の車道や床版を突き抜けないようにする）。
 * @param fitted 付属物を付ける線
 * @param rims 合流・分岐の口元の外周
 * @param decks 全部の床版
 * @returns 付属物（1 つも無ければ undefined）
 */
export function planDeckFittings(
  fitted: readonly FittedDeck[],
  rims: readonly FittedRim[],
  decks: readonly ViaductDeckOutline[],
): DeckFittings | undefined {
  const wallTop = VIADUCT_BARRIER_HEIGHT + SOUND_WALL_HEIGHT;
  const decksOf = new Map(fitted.map((f) => [f.edge.id, f.own]));
  const groups = [
    ...fitted.map(planEdgeFittings),
    ...rims.map((rim) => {
      const own = new Set(rim.arms.flatMap(({ edge }) => [...(decksOf.get(edge.id) ?? [])]));
      return planRimFittings(rim, own);
    }),
  ];
  const walls = groups.flatMap((g) =>
    g.walls.filter(({ x0, y0, z0, x1, y1, z1 }) => {
      const points: Vec3[] = [
        [x0, y0, z0],
        [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
        [x1, y1, z1],
      ];
      return !points.some((p) => hitsOtherDeck(decks, g.own, p, wallTop));
    }),
  );
  const lights = groups.flatMap((g) =>
    g.lights.filter((l) => !hitsOtherDeck(decks, g.own, [l.x, l.y, l.z], DECK_LIGHT_HEIGHT)),
  );
  return walls.length + lights.length > 0 ? { walls, lights } : undefined;
}
