import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment, buildRoadNetworkGeometry } from '../../src/domain/index';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { drawEditor2D } from '../../src/editor/Editor2DRenderer';
import { AudioEngine } from '../../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../../src/game-app/game/WorldState';
import { buildPreviewSceneDescriptor } from '../../src/map/V3RuntimeBridge';
import { populateV3SceneGroup } from '../../src/map/V3SceneBuilder';
import { installFakeAudio } from '../helpers/fakeAudio';

/**
 * テスト用ベースプロジェクトを生成する
 * @param overrides 上書きプロパティ
 * @returns マッププロジェクト
 */
function makeProject(overrides?: Partial<MapProject>): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'spec-alignment-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    ...overrides,
  };
}

describe('docs/spec 準拠の8項目修正 (TDD)', () => {
  it('1. ドリフト時のスリップし過ぎを抑え、制御可能な横滑り範囲(2〜11m/s)に収まる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Drifter', false);
    const car = world.spawnVehicle('sports', 300, 300, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 28;
    car.vy = 0;

    let maxLat = 0;
    for (let i = 0; i < 25; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const lat = Math.abs(car.vx * -Math.sin(car.angle) + car.vy * Math.cos(car.angle));
      maxLat = Math.max(maxLat, lat);
    }
    expect(maxLat).toBeGreaterThanOrEqual(2.0);
    expect(maxLat).toBeLessThan(11.0);
  });

  it('2. 箱ビルの袖看板は低層階(lower)に配置され、縦に並んで複数生成される', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'commercial';
      }
    }
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 0, y: 105, z: 0 },
        { id: 'n2', x: 200, y: 105, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      tileRoles,
    });
    const env = buildProceduralEnvironment(project);
    const withSigns = env.buildings.filter((b) => (b.projectingSigns?.length ?? 0) > 0);
    expect(withSigns.length).toBeGreaterThan(0);

    // 袖看板が低層階 (lower) の高さ範囲に配置され、縦並び複数看板 (同一 x, y で異なる zBottom) が存在すること
    let hasLowerSign = false;
    let hasVerticalStack = false;
    for (const b of withSigns) {
      const lower = b.layers.find((l) => l.role === 'lower');
      const signs = b.projectingSigns!;
      if (lower && signs.some((s) => s.zBottom >= lower.zBottom - 0.1 && s.zBottom <= lower.zBottom + lower.height)) {
        hasLowerSign = true;
      }
      if (signs.length >= 2 && Math.abs(signs[0].x - signs[1].x) < 0.05 && Math.abs(signs[0].y - signs[1].y) < 0.05) {
        hasVerticalStack = true;
      }
    }
    expect(hasLowerSign).toBe(true);
    expect(hasVerticalStack).toBe(true);
  });

  it('3. 駅ビル(station)は線路部分が四角いトンネル構造で、外側がビルの壁(wall_side等)になっている', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'station';
      }
    }
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 105, z: 0 },
        { id: 'r2', x: 200, y: 105, z: 0 },
      ],
      edges: [
        {
          id: 'rail1',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      tileRoles,
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex');
    expect(station).toBeDefined();
    expect(station!.collisionParts.length).toBeGreaterThan(0);
    // トンネル外壁としてビル壁モジュール(mid_office / mid_commercial)の側壁パーツが含まれること
    const sideWalls = station!.layers.filter((l) => l.moduleId === 'mid_office' || l.moduleId === 'mid_commercial');
    expect(sideWalls.length).toBeGreaterThanOrEqual(2);
  });

  it('4. グラフ線(railway)は線の太さ(roadProfile)の車線数に合わせて線路本数・道床幅が変わる', () => {
    const nodes = [
      { id: 'r1', x: 20, y: 100, z: 0 },
      { id: 'r2', x: 140, y: 100, z: 0 },
    ];
    /**
     * テスト用鉄道エッジ配列を生成する
     * @param roadProfile 道路断面プロファイル
     * @returns 鉄道エッジ配列
     */
    const makeRailEdge = (roadProfile: 'R1_1L' | 'R1_2L' | 'R2_4L') => [
      {
        id: 'rail1',
        kind: 'rail' as const,
        from: 'r1',
        to: 'r2',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'viaduct' as const,
        roadProfile,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
    ];
    const g1 = buildRoadNetworkGeometry(nodes, makeRailEdge('R1_1L'));
    const g2 = buildRoadNetworkGeometry(nodes, makeRailEdge('R1_2L'));
    const g4 = buildRoadNetworkGeometry(nodes, makeRailEdge('R2_4L'));

    expect(g2.railTrackVertices!.length).toBeGreaterThan(g1.railTrackVertices!.length);
    expect(g4.railTrackVertices!.length).toBeGreaterThan(g2.railTrackVertices!.length);
  });

  it('5. 歩道(S2_BOULEVARD 4.5m)とビルの間に2.0m以上のマージンがあり、建物が歩道に重ならない', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'office';
      }
    }
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 0, y: 100, z: 0 },
        { id: 'n2', x: 200, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S2_BOULEVARD',
          sidewalkRight: 'S2_BOULEVARD',
        },
      ],
      tileRoles,
    });
    const env = buildProceduralEnvironment(project);
    // R2_4L 半幅 6.5m + S2_BOULEVARD 歩道幅 4.5m = 歩道外縁は y=100 ± 11.0m
    // さらに 2.0m マージンで、建物はいずれの端も y=100 ± 13.0m より内側に入らないこと
    for (const b of env.buildings) {
      const distFromRoadCenter = Math.abs(b.y - 100) - b.d * 0.5;
      expect(distFromRoadCenter).toBeGreaterThanOrEqual(12.9);
    }
  });

  it('6. 警察車両は非緊急時は一般車両と同じ通常巡回(aggression=false, patrol)で車道を走る', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const copCar = world.npcManager.spawnNpcVehicle('police', 300, 300, 0, 'police');
    expect(copCar.aiDriver?.aggression).toBe(false);
    expect(copCar.aiDriver?.state).toBe('patrol');
  });

  it('7. ブレーキ・スキッド音が十分な音圧(skidGain >= 0.25)で鳴動する', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        braking: true,
        skidding: true,
        latSpeed: 8,
        maxSpeed: 48,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidGain!.gain.value).toBeGreaterThanOrEqual(0.25);
      expect(internals.skidSquealGain!.gain.value).toBeGreaterThanOrEqual(0.08);
    } finally {
      fake.restore();
    }
  });

  it('8. 高架橋の橋脚(column/portal)はX-Ray透過時でも位置が分かるようプレイヤー高さ付近のキャップメッシュが透過除外で生成される', async () => {
    const project = makeProject({
      nodes: [
        { id: 'v1', x: 20, y: 100, z: 0 },
        { id: 'v2', x: 160, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e_v',
          kind: 'road',
          from: 'v1',
          to: 'v2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const desc = buildPreviewSceneDescriptor(project);
    expect(desc.viaductPillarCapVertices?.length ?? 0).toBeGreaterThan(0);

    const group = new THREE.Group();
    await populateV3SceneGroup(group, project);
    let foundCapMesh = false;
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData.noSeeThrough === true) {
        foundCapMesh = true;
      }
    });
    expect(foundCapMesh).toBe(true);
  });

  it('9. スポーツ車の発進時ブリッピング音は過度な高音域にならず中低域に収まる', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      // 発進前のアイドル状態
      audio.updateEngine(true, 1.0, 1, 0.016, 'sports', {
        airborne: false,
        throttleActive: false,
        maxSpeed: 48,
      });
      const internals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
      };
      const idleFreq = internals.engineOsc!.frequency.value;

      // アクセル踏み込み直後のブリッピングピーク付近 (0.12s)
      let peakFreq = idleFreq;
      for (let i = 0; i < 8; i++) {
        audio.updateEngine(true, 2.0, 1, 0.016, 'sports', {
          airborne: false,
          throttleActive: true,
          maxSpeed: 48,
        });
        peakFreq = Math.max(peakFreq, internals.engineOsc!.frequency.value);
      }
      // 発進ブリッピングはアイドルより上がるが、甲高い高回転(> 74Hz)にはならず中低域に収まる
      expect(peakFreq).toBeGreaterThan(idleFreq * 1.05);
      expect(peakFreq).toBeLessThanOrEqual(74);
    } finally {
      fake.restore();
    }
  });

  it('10. ジャンプ（滞空）時は高速走行中からでも物理throttleActiveがfalseでも負荷抜け高回転エンジン音が明確に鳴る', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      for (let i = 0; i < 5; i++) {
        audio.updateEngine(true, 35, 3, 0.016, 'sports', {
          airborne: false,
          throttleActive: true,
          maxSpeed: 48,
        });
      }
      const internals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
        engineGain: { gain: { value: number } } | null;
      };
      const groundFreq = internals.engineOsc!.frequency.value;
      const groundGain = internals.engineGain!.gain.value;

      // 滞空状態（VehiclePhysicsSystemによりthrottleActive=falseになる）へ移行
      for (let i = 0; i < 12; i++) {
        audio.updateEngine(true, 35, 3, 0.016, 'sports', {
          airborne: true,
          throttleActive: false,
          maxSpeed: 48,
        });
      }
      const airFreq = internals.engineOsc!.frequency.value;
      const airGain = internals.engineGain!.gain.value;
      // 負荷抜けにより速度上限キャップを超えて高回転(+25%以上の周波数上昇かつ音量増加)になる
      expect(airFreq).toBeGreaterThanOrEqual(groundFreq * 1.25);
      expect(airGain).toBeGreaterThan(groundGain * 1.15);
    } finally {
      fake.restore();
    }
  });

  it('11. 斜め道路に面した箱ビルの袖看板は斜め壁面と直角・隙間ゼロで接続される', () => {
    const project = makeProject({
      nodes: [
        { id: 'd1', x: 10, y: 10, z: 0 },
        { id: 'd2', x: 90, y: 90, z: 0 },
      ],
      edges: [
        {
          id: 'e_diag',
          kind: 'road',
          from: 'd1',
          to: 'd2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_diag',
          biome: 'downtown',
          density: 0.8,
          seed: 1,
          archetype: 'commercial',
          polygon: [
            [0, 0],
            [100, 0],
            [100, 100],
            [0, 100],
          ],
          priority: 1,
          heightMultiplier: 1.4,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const diagWithSign = env.buildings.find(
      (b) => b.footprintPolygon && b.projectingSigns && b.projectingSigns.length > 0,
    );
    expect(diagWithSign).toBeDefined();
    const sign = diagWithSign!.projectingSigns![0] as { angleRad?: number };
    expect(sign.angleRad).toBeDefined();
    // 45度斜め道路の法線方向（45度または135度系）に向いており、0/90度丸めになっていないこと
    const mod90 = Math.abs((((sign.angleRad ?? 0) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2));
    expect(mod90).toBeGreaterThan(0.2);
    expect(mod90).toBeLessThan(Math.PI / 2 - 0.2);
  });

  it('12. 駅(station_complex)のトンネル開口幅と中心位置は通過線路(roadProfile)の道床幅・中心線と一致する', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 52, z: 0 },
        { id: 'r2', x: 100, y: 52, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail4',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st',
          biome: 'downtown',
          density: 0.8,
          seed: 2,
          archetype: 'station',
          polygon: [
            [20, 30],
            [80, 30],
            [80, 70],
            [20, 70],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex' && b.layers.some((l) => l.customBox));
    expect(station).toBeDefined();
    const walls = station!.layers.filter((l) => l.customBox);
    expect(walls).toHaveLength(2);
    const boxA = walls[0].customBox!;
    const boxB = walls[1].customBox!;
    const innerGap = Math.abs(boxA.y - boxB.y) - (boxA.d + boxB.d) * 0.5;
    const tunnelCenterY = (boxA.y + boxB.y) * 0.5;
    // R2_4L は 4線 (道床半幅 6.8m + 高架壁高欄・余裕 1.2m = 8.0m 半幅 -> 全幅 16.0m) かつ中心 y=52 と一致
    expect(innerGap).toBeCloseTo(16.0, 1);
    expect(tunnelCenterY).toBeCloseTo(52, 1);
  });

  it('13. 取付道路(ramp)のスカートは地上から5.0m以上で打ち切り反対側スカートと接続壁で閉じる', () => {
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 10, y: 50, z: 0 },
        { id: 'n2', x: 90, y: 50, z: 0 },
        { id: 'n3', x: 140, y: 50, z: 0 },
      ],
      edges: [
        {
          id: 'e_ramp',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ramp',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_viaduct',
          kind: 'road',
          from: 'n2',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const roadMesh = buildRoadNetworkGeometry(project.nodes, project.edges);
    // 5.0m以上の高架下区間 (x > 55m付近) にはスカートバリアが存在しないこと
    const highZoneBarriers = roadMesh.viaductBarriers.filter(
      (b) => Math.min(b.x0, b.x1) > 58 && Math.abs(b.y0 - b.y1) < 0.5 && b.zBottom < 1.0,
    );
    expect(highZoneBarriers).toHaveLength(0);

    // 5.0m打ち切り地点 (x ≈ 50m) に左右スカートを接続する横断方向の閉鎖バリアが存在すること
    const crossClosure = roadMesh.viaductBarriers.find(
      (b) => Math.abs(b.x0 - b.x1) < 1.0 && Math.abs(b.y0 - b.y1) > 4.0 && b.zBottom < 1.0,
    );
    expect(crossClosure).toBeDefined();
  });

  it('14. 低速発進時のホイールスピンでは高音タイヤスキール(skidSquealGain)が鳴らない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 3.0, 1, 0.016, 'sports', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 0.1,
        maxSpeed: 48,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidSquealGain?.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('15. 駅ビル(station)は隣接タイルがすべて1つの統合された建物(station_complex)として生成される', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 25, z: 0 },
        { id: 'r2', x: 100, y: 25, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st_merge',
          biome: 'downtown',
          density: 0.8,
          seed: 3,
          archetype: 'station',
          polygon: [
            [10, 10],
            [50, 10],
            [50, 40],
            [10, 40],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const stations = env.buildings.filter((b) => b.kind === 'station_complex');
    expect(stations).toHaveLength(1);
    expect(stations[0].w).toBeGreaterThanOrEqual(25);
    expect(stations[0].d).toBeGreaterThanOrEqual(15);
  });

  it('16. 取付道路(ramp)の5.0m以上区間にはスロープ勾配に合わせた橋脚が設置される', () => {
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 10, y: 50, z: 0 },
        { id: 'n2', x: 110, y: 50, z: 0 },
        { id: 'n3', x: 160, y: 50, z: 0 },
      ],
      edges: [
        {
          id: 'e_ramp_p',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ramp',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_via_p',
          kind: 'road',
          from: 'n2',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const roadMesh = buildRoadNetworkGeometry(project.nodes, project.edges);
    // ramp 区間 (x < 105) かつ 5m以上 (x > 60) に橋脚が存在し、橋脚天端がスロープ標高と一致する
    const rampPillars = roadMesh.viaductPillars.filter((p) => p.x < 105);
    expect(rampPillars.length).toBeGreaterThan(0);
    for (const p of rampPillars) {
      // 取付道路はトリム後の区間（n1 = 10 〜 n2 の口元 = 108。度数 2 の継ぎ目で 2m トリム）で z が 0->10m へ線形上昇する（road_geometry_and_junction §9.1）
      const expectedTop = ((p.x - 10) / 98) * 10 - 0.85;
      expect(p.zTop).toBeGreaterThanOrEqual(4.0);
      expect(Math.abs(p.zTop - expectedTop)).toBeLessThan(0.15);
    }
  });

  it('17. エディタでの1車線道路は進行方向をオートシェイプの矢印線方式（シャフト+先端矢じり）で描画する', () => {
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 10, y: 50, z: 0 },
        { id: 'n2', x: 90, y: 50, z: 0 },
      ],
      edges: [
        {
          id: 'e_1l',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_1L',
          onewayDirection: 'forward',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const strokes: Array<{ lineWidth: number; ops: number }> = [];
    let moveCount = 0;
    let lineCount = 0;
    const noop = vi.fn();
    const mockCtx = {
      save: noop,
      restore: noop,
      beginPath: vi.fn(() => {
        moveCount = 0;
        lineCount = 0;
      }),
      closePath: noop,
      moveTo: vi.fn(() => {
        moveCount++;
      }),
      lineTo: vi.fn(() => {
        lineCount++;
      }),
      quadraticCurveTo: noop,
      stroke: vi.fn(function (this: { lineWidth: number }) {
        strokes.push({ lineWidth: this.lineWidth, ops: moveCount + lineCount });
      }),
      fill: noop,
      fillRect: noop,
      arc: noop,
      translate: noop,
      rotate: noop,
      setLineDash: noop,
      fillText: noop,
      strokeStyle: '#000',
      fillStyle: '#000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
    } as unknown as CanvasRenderingContext2D;

    drawEditor2D({
      ctx: mockCtx,
      width: 800,
      height: 600,
      project,
      layerCtrl: {
        activeLayer: 'graph',
        getActiveLayer: vi.fn(() => 'graph'),
        getSelectedItem: vi.fn(() => null),
        isVisible: vi.fn(() => false),
        getOpacity: vi.fn(() => 1),
      } as unknown as Parameters<typeof drawEditor2D>[0]['layerCtrl'],
      camX: 50,
      camY: 50,
      zoom: 2,
      subTool: 'select',
      dragMode: 'none',
      dragStartWorld: { x: 0, y: 0 },
      dragCurrWorld: { x: 0, y: 0 },
      hoverWx: 0,
      hoverWy: 0,
      hoverTarget: null,
    });
    // オートシェイプ矢印線方式では、道路本体のstrokeとは別に矢印線のstroke（moveTo+lineTo複数回）が呼ばれる
    const arrowStroke = strokes.find((s) => s.lineWidth <= 3 && s.ops >= 4);
    expect(arrowStroke).toBeDefined();
  });

  it('18. 1車線道路は交差点で入り口側には停止線を描画せず、出口側のみ道路真ん中に停止線を描画する', () => {
    const project = makeProject({
      nodes: [
        { id: 'w', x: 0, y: 50, z: 0 },
        { id: 'c', x: 50, y: 50, z: 0 },
        { id: 'e', x: 100, y: 50, z: 0 },
        { id: 'n', x: 50, y: 0, z: 0 },
        { id: 's', x: 50, y: 100, z: 0 },
      ],
      edges: [
        // w -> c: cの交差点へ向かう（1車線道路の出口）
        {
          id: 'e_in',
          kind: 'road',
          from: 'w',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_1L',
          onewayDirection: 'forward',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        // c -> e: cの交差点から出ていく（1車線道路の入り口）
        {
          id: 'e_out',
          kind: 'road',
          from: 'c',
          to: 'e',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_1L',
          onewayDirection: 'forward',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_n',
          kind: 'road',
          from: 'n',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_s',
          kind: 'road',
          from: 'c',
          to: 's',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const roadMesh = buildRoadNetworkGeometry(project.nodes, project.edges);
    // layer3DecalVertices (stride 3: x, z, y) から停止線候補（yが48〜52付近でx幅が0.6m未満の細い帯）を抽出
    const verts = roadMesh.layer3DecalVertices;
    const stopCentersWest: number[] = [];
    const stopCentersEast: number[] = [];
    for (let i = 0; i < verts.length; i += 18) {
      // 1 quad = 6 vertices = 18 floats
      const xs = [verts[i], verts[i + 3], verts[i + 6], verts[i + 9], verts[i + 12], verts[i + 15]];
      const ys = [verts[i + 2], verts[i + 5], verts[i + 8], verts[i + 11], verts[i + 14], verts[i + 17]];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      // 停止線は進行方向(X)の厚みが約0.45m、幅(Y)が1.0m超、中心Yが道路真ん中(50±0.3)付近
      if (maxX - minX < 0.7 && maxY - minY > 1.2 && Math.abs(cy - 50) < 2.0) {
        if (cx < 44) stopCentersWest.push(cy);
        if (cx > 56) stopCentersEast.push(cy);
      }
    }
    // 出口側(西 x<44)には道路真ん中(y≈50)に停止線があり、入り口側(東 x>56)には停止線がないこと
    expect(stopCentersWest.length).toBeGreaterThan(0);
    expect(Math.abs(stopCentersWest[0] - 50)).toBeLessThan(0.25);
    expect(stopCentersEast).toHaveLength(0);
  });

  it('19. 駅ビルは箱ビルと同じ基礎部(base)と1階部分(ground)を共有し、その上に高架トンネルと駅ビルが生成される', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 25, z: 0 },
        { id: 'r2', x: 100, y: 25, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail_g',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st_ground',
          biome: 'downtown',
          density: 0.8,
          seed: 5,
          archetype: 'station',
          polygon: [
            [10, 10],
            [50, 10],
            [50, 40],
            [10, 40],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex');
    expect(station).toBeDefined();
    const baseLayer = station!.layers.find((l) => l.role === 'base');
    const groundLayer = station!.layers.find((l) => l.role === 'ground');
    expect(baseLayer).toBeDefined();
    expect(groundLayer).toBeDefined();
    expect(groundLayer!.moduleId).toBe('ground_shop');
    expect(groundLayer!.height).toBeCloseTo(4.0, 1);

    // 2線(R1_2L)のトンネル開口幅は (3.6 + 1.2) * 2 = 9.6m で余裕を持って接続されること
    const walls = station!.layers.filter((l) => l.customBox);
    expect(walls).toHaveLength(2);
    const innerGap =
      Math.abs(walls[0].customBox!.y - walls[1].customBox!.y) - (walls[0].customBox!.d + walls[1].customBox!.d) * 0.5;
    expect(innerGap).toBeCloseTo(9.6, 1);
  });

  it('20. バス(truck系)はsfx/engine_sedanにフォールバックし鋸波高音を鳴らさず、通常旋回時も高音スキールを鳴らさない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      const internals = audio as unknown as {
        buffers: Map<string, AudioBuffer>;
        engineBufSource: AudioBufferSourceNode | null;
        engineOsc: OscillatorNode | null;
      };
      // sfx/engine_sedan のみロードされた状態を模擬
      internals.buffers.set('sfx/engine_sedan', { duration: 1.0 } as AudioBuffer);

      audio.updateEngine(true, 15, 2, 0.016, 'bus', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 2.2,
        maxSpeed: 30,
      });
      expect(internals.engineBufSource).not.toBeNull();
      expect(internals.engineOsc).toBeNull();
      expect(audio['skidVoice']?.skidSquealGain.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('21. 通常のカーブ(非ドリフト・非ブレーキ)ではskiddingフラグが立っていてもタイヤスキール音が鳴らない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 18, 2, 0.016, 'taxi', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 2.8,
        maxSpeed: 40,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidGain?.gain.value ?? 0).toBe(0);
      expect(internals.skidSquealGain?.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('22. ドリフト時のタイヤスキール音はデュアル高QフォルマントとLFO変調でリアルに合成される', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        throttleActive: true,
        braking: false,
        handbraking: false,
        drifting: true,
        skidding: true,
        latSpeed: 4.5,
        maxSpeed: 48,
      } as Parameters<AudioEngine['updateEngine']>[5]);
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
        skidFormantA: { Q: { value: number } } | null;
        skidFormantB: { Q: { value: number } } | null;
        skidLfo: OscillatorNode | null;
      };
      expect(internals.skidGain!.gain.value).toBeGreaterThanOrEqual(0.2);
      expect(internals.skidSquealGain!.gain.value).toBeGreaterThanOrEqual(0.08);
      expect(internals.skidFormantA?.Q.value ?? 0).toBeGreaterThanOrEqual(6);
      expect(internals.skidFormantB?.Q.value ?? 0).toBeGreaterThanOrEqual(8);
      expect(internals.skidLfo).not.toBeNull();
    } finally {
      fake.restore();
    }
  });

  it('23. タイヤスキール音は純粋オシレータ直接出力を排しローパスダンピングと動的Q値でゴム摩擦感を出す', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      // 軽いブレーキ (低スリップ)
      audio.updateEngine(true, 10, 1, 0.016, 'taxi', {
        airborne: false,
        braking: true,
        latSpeed: 0.5,
        maxSpeed: 40,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidDampingFilter: { type: string; frequency: { value: number } } | null;
        skidFormantA: { Q: { value: number } } | null;
        skidCoreGain: { gain: { value: number } } | null;
        skidSquealOsc: OscillatorNode | null;
      };
      const lowSlipQ = internals.skidFormantA?.Q.value ?? 0;

      // 強いドリフト (高スリップ)
      audio.updateEngine(true, 26, 2, 0.016, 'sports', {
        airborne: false,
        drifting: true,
        handbraking: true,
        latSpeed: 8.5,
        maxSpeed: 48,
      });
      const highSlipQ = audio['skidVoice']?.skidFormantA?.Q.value ?? 0;

      // 電子音オシレータの直接出力を行わない
      expect(internals.skidSquealOsc).toBeUndefined();
      expect(internals.skidCoreGain).toBeUndefined();
      // ローパスダンピングフィルタによるゴム質感制御がある
      expect(internals.skidDampingFilter?.type).toBe('lowpass');
      expect(internals.skidDampingFilter?.frequency.value ?? 0).toBeLessThanOrEqual(3800);
      // スリップ強度に応じてQ値が動的に上昇する
      expect(highSlipQ).toBeGreaterThan(lowSlipQ + 1.5);
    } finally {
      fake.restore();
    }
  });
});
