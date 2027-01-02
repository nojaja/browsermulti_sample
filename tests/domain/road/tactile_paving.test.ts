import { describe, expect, it } from 'vitest';
import {
  planTactilePaving,
  TACTILE_DOT_LENGTH,
  TACTILE_DOT_WIDTH,
  TACTILE_LINE_WIDTH,
  TACTILE_MAX_GAP,
  TACTILE_MIN_SIDEWALK,
} from '../../../src/domain/placement/tactilePaving';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { getProjectRoadSurfaces, getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import { buildAwningAndPoleMesh, TACTILE_COLOR } from '../../../src/map/environment/StreetDressingMesh';
import { readTestMapProject } from '../../helpers/map/testMaps';

describe('点字ブロック（Phase 7 フィードバック）', () => {
  const project = readTestMapProject('shibuya');
  const surfaces = getProjectRoadSurfaces(project);
  const tiles = planTactilePaving(project, surfaces, () => 1);

  it('歩道の中央に黄色の線状ブロックを道路に沿って並べ、すべて歩道の範囲に入る', () => {
    const fallbackSurfaces = {
      /**
       * 歩道かどうかを返す（高さ取得は省略してフォールバックを確認）
       * @param x X 座標
       * @param y Y 座標
       * @returns 歩道なら true
       */
      isSidewalk: (x: number, y: number) => surfaces.isSidewalk(x, y),
    };
    const fallbackTiles = planTactilePaving(project, fallbackSurfaces, () => 1);
    const lines = fallbackTiles.filter((t) => t.kind === 'line');
    expect(lines.length).toBeGreaterThan(500);
    for (const t of fallbackTiles) expect(surfaces.isSidewalk(t.x, t.y)).toBe(true);
    for (const t of lines) {
      expect(t.width).toBe(TACTILE_LINE_WIDTH);
      expect(t.length).toBeGreaterThan(0.05);
      // 曲線の外側は中心線より間隔が広がり、内側は狭まる
      expect(t.length).toBeLessThanOrEqual(TACTILE_MAX_GAP + 0.02);
      // 歩道高さ未指定時は地面高さ + SIDEWALK_SURFACE_OFFSET(0.12) + TACTILE_LIFT(0.012)
      expect(t.z).toBeCloseTo(1.132);
    }
  });

  it('並びの両端（交差点の手前）は点状ブロックで、線状ブロックの並びは途切れず続く', () => {
    const dots = tiles.filter((t) => t.kind === 'dot');
    expect(dots.length).toBeGreaterThan(20);
    for (const d of dots) expect(d).toMatchObject({ length: TACTILE_DOT_LENGTH, width: TACTILE_DOT_WIDTH });
    // 隣り合う線状ブロックの間隔は長さ以下（隙間が無い）
    let checked = 0;
    for (let i = 1; i < tiles.length && checked < 200; i++) {
      const a = tiles[i - 1];
      const b = tiles[i];
      if (a.kind !== 'line' || b.kind !== 'line') continue;
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      if (gap > 3) continue;
      expect(gap).toBeLessThanOrEqual(a.length);
      checked++;
    }
    expect(checked).toBe(200);
  });

  it('狭い歩道には置かず、同じマップなら同じ並びになる', () => {
    expect(TACTILE_MIN_SIDEWALK).toBeGreaterThanOrEqual(2);
    expect(planTactilePaving(project, surfaces, () => 1)).toEqual(tiles);
  });

  it('日除け・竿と同じ静的メッシュに黄色で描く（ドローコールを増やさない）', () => {
    const lines = tiles.filter((t) => t.kind === 'line').slice(0, 10);
    const mesh = buildAwningAndPoleMesh([], [], lines);
    if (!mesh) throw new Error('mesh');
    const pos = mesh.geometry.getAttribute('position');
    const col = mesh.geometry.getAttribute('color');
    expect(pos.count).toBe(10 * 6);
    expect(col.getX(0)).toBeCloseTo(TACTILE_COLOR[0]);
    expect(col.getZ(0)).toBeCloseTo(TACTILE_COLOR[2]);
    // 歩道面の高さ（three.js の Y）
    expect(pos.getY(0)).toBeCloseTo(lines[0].z);
    expect(mesh.name).toBe('sidewalkTactile');
    expect(buildAwningAndPoleMesh([], [], [])).toBeNull();
  });

  it('終端（点状ブロック）を含め、実際の歩道メッシュの上面に追従する（プレイヤー・NPCの接地面とズレない）', () => {
    const terrain = getProjectTerrainSurface(project);
    const walk = getProjectWalkSurface(project);
    const placed = planTactilePaving(project, surfaces, (x, y) => terrain.meshHeightAt(x, y));
    expect(placed.length).toBeGreaterThan(500);
    for (const t of placed) {
      const swZ = walk.heightAt(t.x, t.y);
      expect(swZ).not.toBeNull();
      // 実際の歩道上面からの浮きはちらつき防止の 0.012m だけ
      expect(t.z - (swZ ?? 0)).toBeCloseTo(0.012, 3);
      if (t.zCorners) {
        const ax = Math.cos(t.angle) * (t.length / 2);
        const ay = Math.sin(t.angle) * (t.length / 2);
        const nx = -Math.sin(t.angle) * (t.width / 2);
        const ny = Math.cos(t.angle) * (t.width / 2);
        const corners: Array<[number, number]> = [
          [t.x - ax - nx, t.y - ay - ny],
          [t.x + ax - nx, t.y + ay - ny],
          [t.x + ax + nx, t.y + ay + ny],
          [t.x - ax + nx, t.y - ay + ny],
        ];
        for (let i = 0; i < 4; i++) {
          const cz = walk.heightAt(corners[i][0], corners[i][1]);
          if (cz !== null) {
            expect(t.zCorners[i] - cz).toBeCloseTo(0.012, 3);
          }
        }
      }
    }
  });
});
