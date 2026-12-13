import fs from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { planSignalPoles, SIGNAL_HEAD_HEIGHT } from '../src/domain/road/signalPoles';
import { pedestrianLampAt, vehicleLampAt } from '../src/domain/road/signalTiming';
import { collectTrafficSignalJunctions } from '../src/domain/road/trafficSignals';
import { getProjectRoadSurfaces } from '../src/domain/road/walkSurface';
import { SIGNAL_GLOW_GAIN, SIGNAL_VEHICLE_GLOW_RADIUS, SIGNAL_VEHICLE_GLOW_REACH } from '../src/domain/vfx/nightLights';
import {
  buildSignalPoleMesh,
  LAMP_GREEN,
  LAMP_OFF,
  LAMP_RED,
  LAMP_YELLOW,
  LAMPS_PER_POLE,
  lampPlacement,
  signalShadowCasters,
  TrafficSignalLights,
  VEHICLE_LAMP_SPACING,
} from '../src/map/TrafficSignalMesh';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { sliceProjectToChunks } from './helpers/testMapProject';
import { readTestMapProject } from './helpers/testMaps';

const project = readTestMapProject('shibuya');
const smallProject = sliceProjectToChunks(project, 1, 1, 2, 2);
const poles = planSignalPoles(project.nodes, project.edges, () => 1);

/**
 * インスタンスの色
 * @param mesh メッシュ
 * @param i 番号
 * @returns 色
 */
function colorAt(mesh: THREE.InstancedMesh, i: number): THREE.Color {
  const c = new THREE.Color();
  mesh.getColorAt(i, c);
  return c;
}

/**
 * 色がほぼ同じか（インスタンスの色は 32bit 浮動小数で持つ）
 * @param a 色
 * @param b 色
 * @returns ほぼ同じなら true
 */
function same(a: THREE.Color, b: THREE.Color): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-5;
}

describe('日本の信号機の配置（Phase 7 フィードバック）', () => {
  it('信号交差点の枝ごとに 1 本、歩道に柱を立て、腕の先の車両用灯器は車道の上にある', () => {
    const junctions = collectTrafficSignalJunctions(project.nodes, project.edges);
    expect(junctions.length).toBeGreaterThan(0);
    expect(poles.length).toBeGreaterThanOrEqual(junctions.length * 3);
    const surfaces = getProjectRoadSurfaces(project);
    const onRoad = poles.filter((p) => surfaces.isRoad(p.headX, p.headY));
    const poleOffRoad = poles.filter((p) => !surfaces.isRoad(p.x, p.y));
    expect(onRoad.length / poles.length).toBeGreaterThan(0.9);
    expect(poleOffRoad.length / poles.length).toBeGreaterThan(0.9);
    for (const p of poles) {
      expect(Math.hypot(p.headX - p.x, p.headY - p.y)).toBeCloseTo(p.armLength);
      // 灯器は近づいてくる車両（制御する進行方向の逆）を向く
      expect(Math.cos(p.facing - p.vehicleHeading)).toBeCloseTo(-1);
    }
  });

  it('車両用の灯は運転者から見て左から青・黄・赤、歩行者用は上が赤で下が青', () => {
    const p = poles[0];
    const [g, y, r] = [0, 1, 2].map((i) => lampPlacement(p, i));
    const rx = -Math.sin(p.vehicleHeading);
    const ry = Math.cos(p.vehicleHeading);
    /**
     * 灯が運転者から見て右へどれだけずれているか
     * @param q 灯
     * @param q.x X
     * @param q.y Y
     * @returns 右へのずれ [m]
     */
    const side = (q: { x: number; y: number }) => (q.x - p.headX) * rx + (q.y - p.headY) * ry;
    expect(side(g)).toBeCloseTo(-VEHICLE_LAMP_SPACING);
    expect(side(y)).toBeCloseTo(0);
    expect(side(r)).toBeCloseTo(VEHICLE_LAMP_SPACING);
    expect(g.z).toBeCloseTo(p.z + SIGNAL_HEAD_HEIGHT);
    expect(lampPlacement(p, 3).z).toBeGreaterThan(lampPlacement(p, 4).z);
    // 裏側 (5..7) にも車両用 3 灯が反対向きで配置される
    expect(LAMPS_PER_POLE).toBe(8);
    const [bg, by, br] = [5, 6, 7].map((i) => lampPlacement(p, i));
    expect(Math.cos(bg.facing - p.facing)).toBeCloseTo(-1);
    expect(Math.cos(by.facing - p.facing)).toBeCloseTo(-1);
    expect(Math.cos(br.facing - p.facing)).toBeCloseTo(-1);
  });

  it('中央分離帯付き道路の枝は両方の車線に信号柱が設置され、灯のレンズは円形 (CylinderGeometry) になる', () => {
    const medianEdge = project.edges.find((e) => e.roadProfile === 'R3_4L_MED' || e.roadProfile === 'R4_6L_MED');
    expect(medianEdge).toBeDefined();
    if (medianEdge) {
      const junctions = collectTrafficSignalJunctions(project.nodes, project.edges);
      const sigNode = junctions.find((j) => j.nodeId === medianEdge.from || j.nodeId === medianEdge.to);
      if (sigNode) {
        const nodePoles = poles.filter((p) => p.nodeId === sigNode.nodeId);
        expect(nodePoles.length).toBeGreaterThan(4);
      }
    }
    const lights = new TrafficSignalLights([poles[0]]);
    expect(lights.mesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    lights.dispose();
  });

  it('柱・腕・灯器の箱は 1 つの静的メッシュ、影は柱と宙に浮いた腕・灯器', () => {
    const mesh = buildSignalPoleMesh(poles);
    expect(mesh?.name).toBe('trafficSignalPoles');
    const casters = signalShadowCasters(poles[0]);
    expect(casters).toHaveLength(4);
    expect(casters[0].baseHeight).toBeUndefined();
    expect(casters[1].baseHeight).toBeGreaterThan(4);
    expect(buildSignalPoleMesh([])).toBeNull();
  });
});

describe('信号機の灯火（Phase 7 フィードバック）', () => {
  it('灯は 1 つの InstancedMesh で、周期に合わせて車両用・歩行者用の灯が点く', () => {
    const lights = new TrafficSignalLights(poles);
    expect(lights.mesh.count).toBe(poles.length * LAMPS_PER_POLE);
    const t = 1.3;
    lights.update(t);
    poles.slice(0, 12).forEach((p, i) => {
      const v = vehicleLampAt(p.timing, t, p.vehicleHeading);
      const ped = pedestrianLampAt(p.timing, t, p.roadHeading);
      const base = i * LAMPS_PER_POLE;
      expect(same(colorAt(lights.mesh, base), v === 'green' ? LAMP_GREEN : LAMP_OFF)).toBe(true);
      expect(same(colorAt(lights.mesh, base + 2), v === 'red' ? LAMP_RED : LAMP_OFF)).toBe(true);
      expect(same(colorAt(lights.mesh, base + 3), ped === 'stop' ? LAMP_RED : LAMP_OFF)).toBe(true);
      expect(same(colorAt(lights.mesh, base + 5), v === 'green' ? LAMP_GREEN : LAMP_OFF)).toBe(true);
      expect(same(colorAt(lights.mesh, base + 7), v === 'red' ? LAMP_RED : LAMP_OFF)).toBe(true);
    });
    lights.dispose();
  });

  it('灯火が変わらなければ色を書き換えない（毎フレームの更新を出さない）', () => {
    const lights = new TrafficSignalLights(poles);
    lights.update(1);
    const color = lights.mesh.instanceColor;
    if (!color) throw new Error('instanceColor');
    const version = color.version;
    lights.update(1.01);
    expect(color.version).toBe(version);
    lights.dispose();
  });

  it('灯りの光（§10.12）: 柱ごとに車両用・歩行者用の路面の板を 1 つのインスタンス描画（加算合成）にし、点いている灯の色 × 0.55 で照らす', () => {
    const lights = new TrafficSignalLights(poles);
    const glow = lights.glowMesh;
    expect(glow).toBeInstanceOf(THREE.InstancedMesh);
    expect(glow.count).toBe(poles.length * 2);
    const mat = glow.material as THREE.MeshBasicMaterial;
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mat.map).toBeInstanceOf(THREE.DataTexture);
    const t = 1.3;
    lights.update(t);
    poles.slice(0, 12).forEach((p, i) => {
      const v = vehicleLampAt(p.timing, t, p.vehicleHeading);
      const on = { green: LAMP_GREEN, yellow: LAMP_YELLOW, red: LAMP_RED }[v];
      expect(same(colorAt(glow, i * 2), on.clone().multiplyScalar(SIGNAL_GLOW_GAIN))).toBe(true);
      // 車両用の板は灯器の真下から灯の正面へ 1m、半径 5m（1 辺 10m）
      const m = new THREE.Matrix4();
      glow.getMatrixAt(i * 2, m);
      const pos = new THREE.Vector3();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      m.decompose(pos, q, s);
      // 行列は 32bit 浮動小数
      expect(pos.x).toBeCloseTo(p.headX + Math.cos(p.facing) * SIGNAL_VEHICLE_GLOW_REACH, 3);
      expect(pos.z).toBeCloseTo(p.headY + Math.sin(p.facing) * SIGNAL_VEHICLE_GLOW_REACH, 3);
      expect(pos.y).toBeGreaterThan(p.z);
      expect(pos.y).toBeLessThan(p.z + 0.2);
      expect(s.x).toBeCloseTo(SIGNAL_VEHICLE_GLOW_RADIUS * 2, 6);
    });
    lights.dispose();
  });

  it('灯りの光の強さは灯りの強さで、昼（0）は描かない', () => {
    const lights = new TrafficSignalLights(poles);
    lights.setGlowStrength(0);
    expect(lights.glowMesh.visible).toBe(false);
    lights.setGlowStrength(0.8);
    expect(lights.glowMesh.visible).toBe(true);
    expect((lights.glowMesh.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.8, 9);
    lights.dispose();
  });

  it('シーン構築で信号機を描き、従来の信号機のモデルは置かない', async () => {
    const group = new THREE.Group();
    await populateV3SceneGroup(group, smallProject, { includePickupMarkers: false, japaneseSignals: true });
    const names = new Set<string>();
    group.traverse((o) => names.add(o.name));
    expect(names.has('trafficSignalPoles')).toBe(true);
    expect(group.userData.trafficSignalLights).toBeInstanceOf(TrafficSignalLights);
    expect(names.has('trafficSignalGlow')).toBe(true);
  });
});

describe('信号機の灯りの光・店先の明かりの配線（visual_update_daytime_tokyo_spec §10.11・§10.12）', () => {
  it('ゲーム本体は灯りの強さを信号機の光へ渡し、シーン構築は通り沿いの配置を店先の明かりへ渡す', () => {
    const game = fs.readFileSync('src/game-app/app/GameApp.ts', 'utf8');
    expect(game).toContain('this.signalLights?.setGlowStrength(this.nightStrength)');
    const builder = fs.readFileSync('src/map/V3SceneBuilder.ts', 'utf8');
    expect(builder).toMatch(/shopFront: \{ awnings: front\.awnings, entrances: front\.entrances, underAwnings: /);
  });
});
