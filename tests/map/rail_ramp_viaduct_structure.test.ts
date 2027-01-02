import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildProceduralEnvironment, buildRoadNetworkGeometry } from '../../src/domain/index';
import { buildPreviewSceneDescriptor } from '../../src/map/V3RuntimeBridge';
import { populateV3SceneGroup } from '../../src/map/V3SceneBuilder';
import { makeProject } from '../helpers/map/specAlignmentProject';

describe('線路・歩道の余白・高架と取付道路の構造', () => {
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
});
