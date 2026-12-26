/**
 * ワールドの境界の壁と、立入禁止の柵
 */
import * as THREE from 'three';
import { buildBarrierZones } from '../../domain/road/barrierZones';
import { densifyPolyline, type Vec2 } from '../../domain/road/centerline';
import { type MapProject, projectPlayableBounds } from '../../domain/schema/mapSchema';

/** 壁の高さと、地面から中心までの高さ [m] */
const WALL_HEIGHT = 36;
const WALL_CENTER_Z = 14;
/** 縞の模様 1 つ分の幅 [m] と、壁の高さに並べる数 */
const STRIPE_METERS = 8;
const STRIPE_ROWS = 4;
/** 柵を地面の高さに合わせる間隔 [m] */
const BARRIER_STEP = 10;

/**
 * ワールドエンド（マイクラ風半透明ストライプ境界壁）用テクスチャを作成する
 * @returns テクスチャ（ブラウザ外では null）
 */
export function createWorldBorderTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.lineWidth = 10;
  for (let i = -64; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 立入禁止の柵の線を、地面に沿う縦の帯にする
 * @param lines 柵の線
 * @param groundAt 地面の高さ
 * @param repeatX テクスチャに設定した横の繰り返しの数（帯の座標はこれで割り、境界の壁と同じ縞の大きさにする）
 * @returns ジオメトリ
 */
function barrierGeometry(
  lines: ReadonlyArray<readonly Vec2[]>,
  groundAt: (x: number, y: number) => number,
  repeatX: number,
): THREE.BufferGeometry {
  const [positions, uvs, index]: [number[], number[], number[]] = [[], [], []];
  const bottom = WALL_CENTER_Z - WALL_HEIGHT / 2;
  for (const line of lines) {
    let along = 0;
    for (const [i, [x, y]] of densifyPolyline([...line], BARRIER_STEP).entries()) {
      const base = positions.length / 3;
      if (i > 0) {
        along += Math.hypot(x - positions[base * 3 - 3], y - positions[base * 3 - 1]);
        index.push(base - 2, base, base - 1, base - 1, base, base + 1);
      }
      const z = groundAt(x, y) + bottom;
      positions.push(x, z, y, x, z + WALL_HEIGHT, y);
      const u = along / STRIPE_METERS / repeatX;
      uvs.push(u, 0, u, 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

/**
 * プレイ可能境界（外周1チャンクの内側）の半透明の壁と、同じ見た目の立入禁止の柵を構築する
 * @param worldGroup 追加先ワールドグループ
 * @param project マッププロジェクト
 * @param groundAt 地面の高さ（柵の下端を合わせる。省略時は 0）
 */
export function addWorldBorderWalls(
  worldGroup: THREE.Group,
  project: MapProject,
  groundAt: (x: number, y: number) => number = () => 0,
): void {
  const bounds = projectPlayableBounds(project);
  const barriers = buildBarrierZones(project.nodes, project.edges);
  if (!bounds.hasBorder && !barriers) return;
  const widthX = bounds.maxX - bounds.minX;
  const widthY = bounds.maxY - bounds.minY;
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cy = (bounds.minY + bounds.maxY) * 0.5;
  const repeatX = Math.max(4, Math.round(Math.max(widthX, widthY) / STRIPE_METERS));
  const tex = createWorldBorderTexture();
  if (tex) {
    tex.repeat.set(repeatX, STRIPE_ROWS);
    worldGroup.userData.worldBorderTexture = tex;
  }
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    map: tex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  if (barriers) {
    const mesh = new THREE.Mesh(barrierGeometry(barriers.lines, groundAt, repeatX), mat);
    mesh.name = 'barrierWall';
    mesh.userData.noOcclusion = true;
    worldGroup.add(mesh);
  }
  if (!bounds.hasBorder) return;
  const walls: Array<{ w: number; x: number; y: number; rotY: number }> = [
    { w: widthX, x: cx, y: bounds.minY, rotY: 0 },
    { w: widthX, x: cx, y: bounds.maxY, rotY: 0 },
    { w: widthY, x: bounds.minX, y: cy, rotY: Math.PI / 2 },
    { w: widthY, x: bounds.maxX, y: cy, rotY: Math.PI / 2 },
  ];
  for (const w of walls) {
    const geo = new THREE.PlaneGeometry(w.w, WALL_HEIGHT);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w.x, WALL_CENTER_Z, w.y);
    mesh.name = 'worldBorderWall';
    mesh.rotation.y = w.rotY;
    mesh.userData.noOcclusion = true;
    worldGroup.add(mesh);
  }
}
