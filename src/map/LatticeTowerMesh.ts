/**
 * 赤白の鉄塔のメッシュ（roppongi_plateau_map §6.2 の lattice_tower）
 */
import * as THREE from 'three';
import {
  type LatticeMember,
  latticeDeckCorners,
  latticeTowerDecks,
  latticeTowerMembers,
} from '../domain/placement/latticeTower';
import type { LatticeTowerDescriptor } from '../domain/placement/structures/StructureTypes';
import { type Sink, pushQuad, sinkToMesh } from './StreetDressingMesh';

/** 平面の点と標高 */
type Point3 = [number, number, number];

/**
 * 鋼材を、断面が正方形の角材として書く
 * @param sink 書き込み先
 * @param member 鋼材
 */
function pushMember(sink: Sink, member: LatticeMember): void {
  const from = new THREE.Vector3(...member.from);
  const to = new THREE.Vector3(...member.to);
  const axis = to.clone().sub(from).normalize();
  const reference = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const side = reference.cross(axis).setLength(member.width / 2);
  const up = axis
    .clone()
    .cross(side)
    .setLength(member.width / 2);
  /**
   * 角材の端の四隅
   * @param end 端
   * @returns 四隅 [x, y, 標高]
   */
  const corners = (end: THREE.Vector3): Point3[] =>
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([s, u]) => {
      const p = end.clone().addScaledVector(side, s).addScaledVector(up, u);
      return [p.x, p.z, p.y];
    });
  const [a, b] = [corners(from), corners(to)];
  const color = new THREE.Color(member.colorHex);
  for (let i = 0; i < 4; i++) pushQuad(sink, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], color);
}

/**
 * 塔の展望台を書く
 * @param sink 書き込み先
 * @param tower 塔
 */
function pushDecks(sink: Sink, tower: LatticeTowerDescriptor): void {
  for (const { half, z0, z1, colorHex } of latticeTowerDecks(tower)) {
    const color = new THREE.Color(colorHex);
    const plan = latticeDeckCorners(tower, half);
    const low = plan.map(([x, y]): Point3 => [x, y, z0]);
    const high = plan.map(([x, y]): Point3 => [x, y, z1]);
    for (let i = 0; i < 4; i++) pushQuad(sink, low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], color);
    pushQuad(sink, high[0], high[1], high[2], high[3], color);
  }
}

/**
 * 鉄塔のメッシュを 1 つにまとめて作る
 * @param towers 塔
 * @returns メッシュ（塔が無ければ null）
 */
export function buildLatticeTowerMesh(towers: readonly LatticeTowerDescriptor[]): THREE.Mesh | null {
  if (towers.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const tower of towers) {
    for (const member of latticeTowerMembers(tower)) pushMember(sink, member);
    pushDecks(sink, tower);
  }
  return sinkToMesh(sink, 'latticeTower');
}
