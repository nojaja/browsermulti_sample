/**
 * 赤白の鉄塔のメッシュ（roppongi_plateau_map §6.2 の lattice_tower）
 */
import * as THREE from 'three';
import {
  type LatticeMember,
  type LatticeSolid,
  latticeTowerDecks,
  latticeTowerHull,
  latticeTowerMembers,
} from '../../domain/placement/latticeTower';
import type { LatticeTowerDescriptor } from '../../domain/placement/structures/StructureTypes';
import { type Sink, pushQuad, pushTri, sinkToMesh } from '../environment/StreetDressingMesh';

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
 * 立体を、側面と上の面で書く
 * @param sink 書き込み先
 * @param solid 立体
 * @param wall 側面の色
 * @param roof 上の面の色
 */
function pushSolid(sink: Sink, solid: LatticeSolid, wall: THREE.Color, roof: THREE.Color): void {
  const low = solid.low.map(([x, y]): Point3 => [x, y, solid.z0]);
  const high = solid.high.map(([x, y]): Point3 => [x, y, solid.z1]);
  for (const [i, corner] of high.entries()) {
    const next = (i + 1) % high.length;
    pushQuad(sink, low[i], low[next], high[next], corner, wall);
    if (i >= 2) pushTri(sink, [high[0], high[i - 1], corner], roof);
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
    for (const deck of latticeTowerDecks(tower)) {
      pushSolid(sink, deck, new THREE.Color(deck.colorHex), new THREE.Color(deck.roofHex));
    }
  }
  return sinkToMesh(sink, 'latticeTower');
}

/** 遮蔽判定だけに使うマテリアル（描かない。塔の中にあるカメラからも当たるよう両面） */
const hullMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false });

/**
 * 鉄塔の外形を包む、描かれないメッシュ。透かし窓の遮蔽判定（視線が鋼材の隙間を抜けて開かないのを防ぐ）に使う
 * @param towers 塔
 * @returns メッシュ（塔が無ければ null）
 */
export function buildLatticeTowerHullMesh(towers: readonly LatticeTowerDescriptor[]): THREE.Mesh | null {
  if (towers.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  const color = new THREE.Color(0xffffff);
  for (const solid of towers.flatMap(latticeTowerHull)) pushSolid(sink, solid, color, color);
  const mesh = sinkToMesh(sink, 'latticeTowerHull');
  mesh.material = hullMaterial;
  // 描かないので、透かしのシェーダも付けない
  mesh.userData.noSeeThrough = true;
  return mesh;
}
