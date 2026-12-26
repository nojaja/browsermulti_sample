/**
 * 格子にそろえない建物の、屋上の配置の回転（roppongi_plateau_map §6.2）
 *
 * 屋上設備は軸に平行な矩形として配置するため、回した建物は、いったん向きを戻して配置してから出力を回す。
 */
import type { ProceduralBuildingDescriptor } from './proceduralStructures';

type Vec2 = [number, number];

/** 屋上の回転（中心と角度） */
export interface RoofTurn {
  x: number;
  y: number;
  angle: number;
}

/** 回す対象の三角形（屋上の三角形のうち、回転に使う項目） */
interface TurnableTriangles {
  /** 頂点 [x, 高さ, y]（三角形ごとに 9 個） */
  positions: number[];
  details?: Array<{ first: number; angle?: number }>;
}

/** 回す対象の影（足元の多角形と、影を留める矩形） */
interface TurnableShadow {
  poly: Vec2[];
  clip: { cx: number; cy: number; ux: number; uy: number };
}

/**
 * 点を中心のまわりに回す
 * @param turn 回転（無ければそのまま返す）
 * @param p 点
 * @param direction 1 = 配置からワールドへ、-1 = ワールドから配置へ
 * @returns 回した点
 */
export function turnPoint(turn: RoofTurn | undefined, p: Readonly<Vec2>, direction: 1 | -1 = 1): Vec2 {
  if (!turn) return [p[0], p[1]];
  const [cos, sin] = [Math.cos(turn.angle), Math.sin(turn.angle) * direction];
  const [dx, dy] = [p[0] - turn.x, p[1] - turn.y];
  return [turn.x + dx * cos - dy * sin, turn.y + dx * sin + dy * cos];
}

/**
 * 回した建物を、軸に平行な向きへ戻す
 * @param b 建物
 * @returns 戻した建物と、元に戻す回転（回していない建物はそのまま）
 */
export function straighten(b: ProceduralBuildingDescriptor): { b: ProceduralBuildingDescriptor; turn?: RoofTurn } {
  if (!b.rotationRad || !b.footprintPolygon) return { b };
  const turn: RoofTurn = { x: b.x, y: b.y, angle: b.rotationRad };
  return {
    b: {
      ...b,
      facingRad: b.facingRad - turn.angle,
      footprintPolygon: b.footprintPolygon.map((p) => turnPoint(turn, p, -1)),
    },
    turn,
  };
}

/**
 * 三角形の出力のうち、ある位置から後ろを回す
 * @param turn 回転（無ければ何もしない）
 * @param out 出力先
 * @param first 回し始める座標の番号（positions の添字）
 */
export function turnTriangles(turn: RoofTurn | undefined, out: TurnableTriangles, first: number): void {
  if (!turn) return;
  const { positions } = out;
  for (let i = first; i < positions.length; i += 3) {
    [positions[i], positions[i + 2]] = turnPoint(turn, [positions[i], positions[i + 2]]);
  }
  for (const detail of out.details ?? []) {
    if (detail.first * 9 >= first) detail.angle = turn.angle;
  }
}

/**
 * 屋上の影のうち、ある番号から後ろを回す
 * @param turn 回転（無ければ何もしない）
 * @param shadows 影
 * @param first 回し始める番号
 */
export function turnShadows(turn: RoofTurn | undefined, shadows: TurnableShadow[], first: number): void {
  if (!turn) return;
  for (const shadow of shadows.slice(first)) {
    const { clip } = shadow;
    const [cx, cy] = turnPoint(turn, [clip.cx, clip.cy]);
    const [ux, uy] = turnPoint({ x: 0, y: 0, angle: turn.angle }, [clip.ux, clip.uy]);
    shadow.poly = shadow.poly.map((p) => turnPoint(turn, p));
    // 矩形は 1 つの屋上のほかの影と共有しているため、書き換えずに差し替える
    shadow.clip = { ...clip, cx, cy, ux, uy };
  }
}
