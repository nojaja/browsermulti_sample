/**
 * ワールドの境界の壁
 */
import * as THREE from 'three';
import { type MapProject, projectPlayableBounds } from '../../domain/schema/mapSchema';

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
 * プレイ可能境界（外周1チャンクの内側）にワールドエンドの半透明バリア壁を構築する
 * @param worldGroup 追加先ワールドグループ
 * @param project マッププロジェクト
 */
export function addWorldBorderWalls(worldGroup: THREE.Group, project: MapProject): void {
  const bounds = projectPlayableBounds(project);
  if (!bounds.hasBorder) return;
  const widthX = bounds.maxX - bounds.minX;
  const widthY = bounds.maxY - bounds.minY;
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cy = (bounds.minY + bounds.maxY) * 0.5;
  const wallH = 36;
  const wallCenterZ = 14;
  const tex = createWorldBorderTexture();
  if (tex) {
    tex.repeat.set(Math.max(4, Math.round(Math.max(widthX, widthY) / 8)), 4);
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
  const walls: Array<{ w: number; x: number; y: number; rotY: number }> = [
    { w: widthX, x: cx, y: bounds.minY, rotY: 0 },
    { w: widthX, x: cx, y: bounds.maxY, rotY: 0 },
    { w: widthY, x: bounds.minX, y: cy, rotY: Math.PI / 2 },
    { w: widthY, x: bounds.maxX, y: cy, rotY: Math.PI / 2 },
  ];
  for (const w of walls) {
    const geo = new THREE.PlaneGeometry(w.w, wallH);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w.x, wallCenterZ, w.y);
    mesh.name = 'worldBorderWall';
    mesh.rotation.y = w.rotY;
    mesh.userData.noOcclusion = true;
    worldGroup.add(mesh);
  }
}
