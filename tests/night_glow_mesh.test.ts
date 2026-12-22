import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../src/domain/placement/proceduralStructures';
import { getProjectStreetFront } from '../src/domain/placement/streetFront';
import { planStreetLights } from '../src/domain/placement/streetLights';
import { poolQuad, shopFrontQuads, windowSpillPools } from '../src/domain/vfx/nightLights';
import {
  buildNightGlowMesh,
  collectNightGlowQuads,
  getNightGlowMaterial,
  getNightGlowUniforms,
  setNightGlowGains,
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
    expect(withoutRoof).toHaveLength(lamps + signs * 4);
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

  it('1 階の明かり（§10.11）も同じメッシュに入れる（日除けを描くなら日除けの下、描かないなら入口の前。1 か所 3 枚）', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const plan = getProjectStreetFront(project);
    expect(plan.awnings.length).toBeGreaterThan(0);
    const base = collectNightGlowQuads(project, env.buildings, () => 1, null);
    for (const underAwnings of [true, false]) {
      const shopFront = { awnings: plan.awnings, entrances: plan.entrances, underAwnings };
      const withShop = collectNightGlowQuads(project, env.buildings, () => 1, null, { shopFront });
      const shops = withShop.filter((q) => q.group === 'shop').length;
      expect(shops).toBe((underAwnings ? plan.awnings.length : plan.entrances.length) * 3);
      expect(withShop.length - base.length).toBe(shops);
    }
  });

  it('頂点属性 glowGroup で ネオン・街灯（0）・こぼれ光（1）・1 階の明かり（2）を区別し、共有 uniform の倍率を頂点の色に掛ける', () => {
    const ring: Array<[number, number]> = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ];
    const quads = [
      poolQuad(0, 0, 0, 2, [1, 1, 1]),
      windowSpillPools(ring, () => 0)[0],
      shopFrontQuads(0, 0, 0, 4, 2, 0)[0],
    ];
    const mesh = buildNightGlowMesh(quads);
    const g = mesh?.geometry.getAttribute('glowGroup');
    if (!g) throw new Error('glowGroup が無い');
    expect(g.count).toBe(18);
    expect([g.getX(0), g.getX(6), g.getX(12)]).toEqual([0, 1, 2]);
    setNightGlowGains(0.5, 1.5);
    const u = getNightGlowUniforms();
    expect(u.uGlowGains.value.x).toBeCloseTo(0.5, 9);
    expect(u.uGlowGains.value.y).toBeCloseTo(1.5, 9);
    const mat = getNightGlowMaterial();
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <color_vertex>\n',
      fragmentShader: '',
    };
    mat.onBeforeCompile(shader as never, {} as never);
    expect(shader.uniforms.uGlowGains).toBe(u.uGlowGains);
    expect(shader.vertexShader).toContain('attribute float glowGroup;');
    expect(shader.vertexShader).toContain('uGlowGains');
    expect(shader.vertexShader.indexOf('uGlowGains.x')).toBeGreaterThan(
      shader.vertexShader.indexOf('#include <color_vertex>'),
    );
    setNightGlowGains(1, 1);
  });

  it('平らな地面と一様な坂の光だまりは分割せず 1 枚（6 頂点）で、地面から持ち上げた高さに置く', () => {
    const flat = buildNightGlowMesh([poolQuad(10, 10, 1, 5, [1, 1, 1])], () => 1);
    const flatPos = flat?.geometry.getAttribute('position');
    expect(flatPos?.count).toBe(6);
    for (let i = 0; i < 6; i++) expect(flatPos?.getY(i)).toBeCloseTo(1.12, 5);
    /**
     * 一様な坂（x 方向 1/4・y 方向 1/2 の勾配）
     * @param x X 座標
     * @param y Y 座標
     * @returns 標高 [m]
     */
    const slope = (x: number, y: number) => x / 4 + y / 2;
    const sloped = buildNightGlowMesh([poolQuad(10, 10, slope(10, 10), 5, [1, 1, 1])], slope);
    const pos = sloped?.geometry.getAttribute('position');
    const uv = sloped?.geometry.getAttribute('uv');
    expect(pos?.count).toBe(6);
    for (let i = 0; i < 6; i++) {
      expect(pos?.getY(i)).toBeCloseTo(slope(pos?.getX(i) ?? 0, pos?.getZ(i) ?? 0) + 0.12, 5);
    }
    expect(Array.from(uv?.array ?? [])).toEqual([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  });

  it('起伏のある地面の光だまりは 8×8 に分割して地面に沿わせる', () => {
    /**
     * 光だまりの中ほどに尾根のある地面
     * @param x X 座標
     * @returns 標高 [m]
     */
    const ridge = (x: number) => Math.max(0, 2 - Math.abs(x - 10));
    const mesh = buildNightGlowMesh([poolQuad(10, 10, 0, 5, [1, 1, 1])], ridge);
    expect(mesh?.geometry.getAttribute('position').count).toBe(64 * 6);
  });

  it('強さは共有マテリアルの不透明度で、昼（0）は描かない', () => {
    setNightGlowStrength(0.6);
    expect(getNightGlowMaterial().opacity).toBeCloseTo(0.6, 9);
    expect(getNightGlowMaterial().visible).toBe(true);
    setNightGlowStrength(0);
    expect(getNightGlowMaterial().visible).toBe(false);
  });
});
