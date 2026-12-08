import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../domain/placement/proceduralStructures';
import { planStreetLights } from '../domain/placement/streetLights';
import { poolQuad, windowSpillQuads } from '../domain/vfx/nightLights';
import {
  buildNightGlowMesh,
  collectNightGlowQuads,
  getNightGlowMaterial,
  setNightGlowStrength,
} from '../src/map/NightGlowMesh';
import { readTestMapProject } from './helpers/testMaps';

describe('ネオン看板・街灯の光（visual_update_daytime_tokyo_spec §10.3）', () => {
  it('街灯・袖看板・屋上広告塔の光る板をマップから集める', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const lamps = (project.objects ?? []).filter((o) => o.kind === 'lamp').length;
    expect(lamps).toBeGreaterThan(0);
    const withoutRoof = collectNightGlowQuads(project, env.buildings, () => 1, null);
    const pools = withoutRoof.filter((q) => q.pool).length;
    expect(pools).toBeGreaterThanOrEqual(lamps);
    const signs = env.buildings.reduce((n, b) => n + (b.projectingSigns?.length ?? 0), 0);
    expect(withoutRoof).toHaveLength(lamps + signs * 3);
    const withRoof = collectNightGlowQuads(
      project,
      env.buildings,
      () => 1,
      () => 'shibuya_neon',
    );
    expect(withRoof.length).toBeGreaterThanOrEqual(withoutRoof.length);
  });

  it('全部を 1 つのメッシュ（1 ドローコール）にし、加算合成・深度を書かない・霧を掛けない共有マテリアルで描く', () => {
    const quads = [poolQuad(0, 0, 1, 5, [1, 0.8, 0.5]), poolQuad(20, 0, 1, 3, [1, 0, 0.5])];
    const mesh = buildNightGlowMesh(quads);
    expect(mesh).not.toBeNull();
    if (!mesh) return;
    expect(mesh.geometry.getAttribute('position').count).toBe(quads.length * 6);
    expect(mesh.geometry.getAttribute('color')).toBeDefined();
    const mat = mesh.material as THREE.MeshBasicMaterial;
    expect(mat).toBe(getNightGlowMaterial());
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mat.fog).toBe(false);
    expect(buildNightGlowMesh([])).toBeNull();
  });

  it('光だまりは中心が明るく縁へ消え（UV で光だまりのテクスチャを引く）、発光面は一様に光る', () => {
    const face = {
      corners: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [0, 0, 1],
      ] as const,
      rgb: [1, 0, 0] as const,
      pool: false,
    };
    const mesh = buildNightGlowMesh([poolQuad(0, 0, 0, 2, [1, 1, 1]), face as never]);
    const uv = mesh?.geometry.getAttribute('uv');
    expect(uv).toBeDefined();
    if (!uv) return;
    const poolUs = new Set(Array.from({ length: 6 }, (_, i) => uv.getX(i)));
    expect(poolUs.has(0)).toBe(true);
    expect(poolUs.has(1)).toBe(true);
    for (let i = 6; i < 12; i++) {
      expect(uv.getX(i)).toBeCloseTo(0.5, 9);
      expect(uv.getY(i)).toBeCloseTo(0.5, 9);
    }
  });

  it('道路沿いの街灯（§10.8）と窓明かりのこぼれ光（§10.10）も同じメッシュに入れる', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const base = collectNightGlowQuads(project, env.buildings, () => 1, null);
    const lights = planStreetLights(project, () => 1);
    const withLights = collectNightGlowQuads(project, env.buildings, () => 1, null, { streetLights: lights });
    expect(withLights.length - base.length).toBe(lights.length * 2);
    const withSpill = collectNightGlowQuads(project, env.buildings, () => 1, null, { windowSpill: true });
    expect(withSpill.length).toBeGreaterThan(base.length + env.buildings.length * 4);
  });

  it('こぼれ光は頂点ごとの強さ（壁際 1・外側 0）を頂点の色に掛ける', () => {
    const mesh = buildNightGlowMesh(
      windowSpillQuads(
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        ],
        true,
        () => 0,
      ),
    );
    const col = mesh?.geometry.getAttribute('color');
    if (!col) throw new Error('色が無い');
    const values = Array.from({ length: col.count }, (_, i) => col.getX(i));
    expect(Math.max(...values)).toBeGreaterThan(0.3);
    expect(Math.min(...values)).toBe(0);
  });

  it('強さは共有マテリアルの不透明度で、昼（0）は描かない', () => {
    setNightGlowStrength(0.6);
    expect(getNightGlowMaterial().opacity).toBeCloseTo(0.6, 9);
    expect(getNightGlowMaterial().visible).toBe(true);
    setNightGlowStrength(0);
    expect(getNightGlowMaterial().visible).toBe(false);
  });
});
