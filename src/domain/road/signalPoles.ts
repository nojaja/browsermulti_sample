/**
 * 日本の信号機（車両用の横型灯器 + 歩行者用灯器）の配置（Phase 7 フィードバック）
 *
 * 信号交差点の各枝の口元の +n 側の歩道に柱を立て、車道の上へ腕を伸ばして車両用灯器（左から青・黄・赤）を吊る。
 * 柱には横断歩道を渡る人に向けて歩行者用灯器（上が赤・下が青）を付ける。
 * 灯火の周期は信号ゾーン（V3RuntimeBridge）と同じ collectTrafficSignalJunctions の位相を使う。
 */

import type { MapEdge, MapNode } from '../schema/mapSchema';
import { MEDIAN_PROFILES } from './roadLanes';
import { getCachedRoadLayout, type LayoutArm } from './roadLayout';
import { SCRAMBLE_SIGNAL_CYCLE_SEC, SIGNAL_CYCLE_SEC, type SignalTiming } from './signalTiming';
import { collectTrafficSignalJunctions } from './trafficSignals';

/** 柱の高さ [m] */
export const SIGNAL_POLE_HEIGHT = 5.6;
/** 腕の高さ [m] */
export const SIGNAL_ARM_HEIGHT = 5.3;
/** 車両用灯器の中心の高さ [m] */
export const SIGNAL_HEAD_HEIGHT = 5.0;
/** 腕の長さの範囲 [m] */
export const SIGNAL_ARM_MIN = 2;
export const SIGNAL_ARM_MAX = 6;
/** 歩行者用灯器の下の灯・上の灯の高さ [m] */
export const PED_HEAD_LOW = 2.45;
export const PED_HEAD_HIGH = 2.95;

/** 1 本の柱（1 つの枝） */
export interface SignalPole {
  /** 交差点のノード ID */
  nodeId: string;
  /** 灯火の周期（信号ゾーンと同じ） */
  timing: SignalTiming;
  /** 柱の位置と地面の高さ */
  x: number;
  y: number;
  z: number;
  /** 腕の向き（柱から車道の中央へ）[rad] */
  armAngle: number;
  armLength: number;
  /** 車両用灯器の位置（腕の先） */
  headX: number;
  headY: number;
  /** 灯器が向く向き（近づいてくる車両へ）[rad] */
  facing: number;
  /** この灯器が制御する車両の進行方向 [rad] */
  vehicleHeading: number;
  /** 横断歩道が横切る車道の向き [rad]（歩行者用の灯火の判定） */
  roadHeading: number;
}

/**
 * 枝の片側歩道に立つ信号柱を 1 本生成する
 * @param nodeId 交差点ノード ID
 * @param timing 信号周期
 * @param arm 枝レイアウト
 * @param sideSign +1 で +n 側歩道、-1 で -n 側歩道
 * @param groundAt 地面の高さ
 * @returns 信号柱
 */
function buildSidePole(
  nodeId: string,
  timing: SignalTiming,
  arm: LayoutArm,
  sideSign: 1 | -1,
  groundAt: (x: number, y: number) => number,
): SignalPole {
  const [dx, dy] = arm.dir;
  const nx = -dy * sideSign;
  const ny = dx * sideSign;
  const sidewalk = sideSign === 1 ? arm.sidewalkPlus : arm.sidewalkMinus;
  const off = arm.halfWidth + sidewalk * 0.5;
  const x = arm.mouth[0] + nx * off;
  const y = arm.mouth[1] + ny * off;
  const armLength = Math.min(SIGNAL_ARM_MAX, Math.max(SIGNAL_ARM_MIN, arm.halfWidth * 0.6 + sidewalk * 0.5));
  const outward = Math.atan2(dy, dx);
  return {
    nodeId,
    timing,
    x,
    y,
    z: groundAt(x, y),
    armAngle: Math.atan2(-ny, -nx),
    armLength,
    headX: x - nx * armLength,
    headY: y - ny * armLength,
    facing: outward,
    vehicleHeading: outward + Math.PI,
    roadHeading: outward,
  };
}

/**
 * 1 本の枝に設置する信号柱を配列へ追加する（中央分離帯付き道路は反対側歩道にも設置）
 * @param out 出力配列
 * @param nodeId 交差点ノード ID
 * @param timing 信号周期
 * @param arm 枝レイアウト
 * @param edgeById エッジ参照マップ
 * @param groundAt 地面の高さ
 */
function appendArmPoles(
  out: SignalPole[],
  nodeId: string,
  timing: SignalTiming,
  arm: LayoutArm,
  edgeById: Map<string, MapEdge>,
  groundAt: (x: number, y: number) => number,
): void {
  out.push(buildSidePole(nodeId, timing, arm, 1, groundAt));
  const profile = edgeById.get(arm.edgeId)?.roadProfile;
  if (profile && MEDIAN_PROFILES.has(profile) && arm.sidewalkMinus > 0) {
    out.push(buildSidePole(nodeId, timing, arm, -1, groundAt));
  }
}

/**
 * 信号交差点の柱を並べる（決定論的）
 * @param nodes ノード
 * @param edges エッジ
 * @param groundAt 地面の高さ
 * @returns 柱
 */
export function planSignalPoles(
  nodes: MapNode[],
  edges: MapEdge[],
  groundAt: (x: number, y: number) => number,
): SignalPole[] {
  const layout = getCachedRoadLayout(nodes, edges);
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const out: SignalPole[] = [];
  for (const sig of collectTrafficSignalJunctions(nodes, edges)) {
    const ln = layout.nodes.get(sig.nodeId);
    if (!ln) continue;
    const timing: SignalTiming = {
      cycleSec: sig.isScramble ? SCRAMBLE_SIGNAL_CYCLE_SEC : SIGNAL_CYCLE_SEC,
      phaseOffsetSec: sig.phaseOffsetSec,
      isScramble: sig.isScramble,
    };
    for (const arm of ln.arms) {
      appendArmPoles(out, sig.nodeId, timing, arm, edgeById, groundAt);
    }
  }
  return out;
}
