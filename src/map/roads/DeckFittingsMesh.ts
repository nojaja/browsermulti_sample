/**
 * 高架道路の防音壁と照明柱の描画（road_geometry_and_junction §9.8）
 *
 * 支柱・笠木・照明柱は頂点カラーの静的メッシュ、透光板は半透明の 1 枚のメッシュにまとめる。
 */
import * as THREE from 'three';
import { deckStreetLight } from '../../domain/placement/streetLights';
import { type DeckLight, type SoundWallPanel, SOUND_WALL_HEIGHT } from '../../domain/road/deckFittings';
import { VIADUCT_BARRIER_HEIGHT } from '../../domain/road/viaductStructure';
import { pushBox, pushStreetLight, type Sink, sinkToMesh } from '../environment/StreetDressingMesh';

const FRAME_COLOR = new THREE.Color(0x9aa5ad);
/** 支柱の太さ・笠木の幅と厚み [m] */
const POST_WIDTH = 0.14;
const RAIL_WIDTH = 0.16;
const RAIL_THICKNESS = 0.1;

let panelMaterial: THREE.MeshLambertMaterial | null = null;

/**
 * 透光板の材質（薄い青緑の半透明。奥の床版が見える）
 * @returns 材質
 */
function getPanelMaterial(): THREE.MeshLambertMaterial {
  panelMaterial ??= new THREE.MeshLambertMaterial({
    color: 0x9fd0d2,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return panelMaterial;
}

/**
 * 支柱と笠木を書く
 * @param sink 書き込み先
 * @param wall 防音壁の板
 */
function pushWallFrame(sink: Sink, wall: SoundWallPanel): void {
  const { x0, y0, z0, x1, y1, z1 } = wall;
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const bottom = z0 + VIADUCT_BARRIER_HEIGHT;
  const post = { x: x0, y: y0, z0: bottom, z1: bottom + SOUND_WALL_HEIGHT, angle };
  pushBox(sink, { ...post, length: POST_WIDTH, width: POST_WIDTH }, FRAME_COLOR);
  const top = (z0 + z1) / 2 + VIADUCT_BARRIER_HEIGHT + SOUND_WALL_HEIGHT;
  const rail = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z0: top - RAIL_THICKNESS, z1: top, angle };
  pushBox(sink, { ...rail, length: Math.hypot(x1 - x0, y1 - y0), width: RAIL_WIDTH }, FRAME_COLOR);
}

/**
 * 透光板をまとめたメッシュを作る
 * @param walls 防音壁の板
 * @returns メッシュ
 */
function buildPanelMesh(walls: readonly SoundWallPanel[]): THREE.Mesh {
  const positions = walls.flatMap(({ x0, y0, z0, x1, y1, z1 }) => {
    const [b0, b1] = [z0 + VIADUCT_BARRIER_HEIGHT, z1 + VIADUCT_BARRIER_HEIGHT];
    const [t0, t1] = [b0 + SOUND_WALL_HEIGHT, b1 + SOUND_WALL_HEIGHT];
    return [x0, b0, y0, x1, b1, y1, x1, t1, y1, x0, b0, y0, x1, t1, y1, x0, t0, y0];
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, getPanelMaterial());
  mesh.name = 'soundWallPanels';
  return mesh;
}

/**
 * チャンク内の防音壁を組み立てる
 * @param walls 防音壁の板
 * @returns グループ（0 件なら null）
 */
export function buildSoundWallsGroup(walls: readonly SoundWallPanel[]): THREE.Group | null {
  if (walls.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const wall of walls) pushWallFrame(sink, wall);
  const group = new THREE.Group();
  group.name = 'soundWalls';
  group.add(sinkToMesh(sink, 'soundWallFrames'), buildPanelMesh(walls));
  return group;
}

/**
 * チャンク内の高架の照明柱を組み立てる
 * @param lights 照明柱
 * @returns メッシュ（0 件なら null）
 */
export function buildDeckLightsMesh(lights: readonly DeckLight[]): THREE.Mesh | null {
  if (lights.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const light of lights) pushStreetLight(sink, deckStreetLight(light));
  return sinkToMesh(sink, 'deckLights');
}
