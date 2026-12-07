import { describe, expect, it } from 'vitest';
import { isWorldPointBlockedByGraph } from '../../domain/placement/placement';
import {
  evaluateEdgeCenterline,
  filletPolyline,
  offsetPolyline,
  pointAtDistance,
  polylineLength,
  trimPolyline,
  type Vec2,
} from '../../domain/road/centerline';
import { resolveRoadLayout } from '../../domain/road/roadLayout';
import { buildRoadNetworkGeometry } from '../../domain/road/roadNetwork';
import type { MapEdge, MapNode, MapProject, RoadProfileId } from '../../domain/schema/mapSchema';

/** road_geometry_and_junction_spec.md の単体テスト */

/**
 * テスト用ノード生成
 * @param id ノード ID
 * @param x X 座標
 * @param y Y 座標
 * @param extra 追加プロパティ
 * @returns 指定座標のノード
 */
const node = (id: string, x: number, y: number, extra: Partial<MapNode> = {}): MapNode => ({
  id,
  x,
  y,
  z: 0,
  ...extra,
});
/**
 * テスト用エッジ生成
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @param extra 追加プロパティ
 * @returns 指定ノード間の直線エッジ
 */
const edge = (id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge => ({
  id,
  kind: 'road',
  from,
  to,
  geometryType: 'line',
  controlPoints: [],
  elevationMode: 'ground',
  roadProfile: 'R2_4L',
  medianStyle: 'none',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'S1_STANDARD',
  ...extra,
});

/**
 * 中心 (0,0) から角度 deg（0=東, 90=南）方向へ長さ len の放射状グラフ
 * @param angles 放射角度配列（度）
 * @param len エッジ長
 * @param profiles 道路プロファイル配列
 * @returns 放射状グラフのノードとエッジ
 */
function radial(angles: number[], len = 70, profiles?: RoadProfileId[]): { nodes: MapNode[]; edges: MapEdge[] } {
  const nodes = [node('c', 0, 0)];
  const edges: MapEdge[] = [];
  angles.forEach((deg, i) => {
    const r = (deg * Math.PI) / 180;
    nodes.push(node(`a${i}`, Math.cos(r) * len, Math.sin(r) * len));
    edges.push(edge(`e${i}`, 'c', `a${i}`, profiles ? { roadProfile: profiles[i] } : {}));
  });
  return { nodes, edges };
}

/**
 * ラジアンから度への変換
 * @param rad 角度（ラジアン）
 * @returns 度数
 */
const deg = (rad: number) => (rad * 180) / Math.PI;
/**
 * 2 角度の差（0〜180°）
 * @param a 角度 A（ラジアン）
 * @param b 角度 B（ラジアン）
 * @returns 角度差（度）
 */
const angleDiffDeg = (a: number, b: number) => {
  let d = Math.abs(deg(a) - deg(b)) % 360;
  if (d > 180) d = 360 - d;
  return d;
};
/**
 * ポリライン頂点の折れ角
 * @param pts 頂点配列
 * @param i 頂点インデックス
 * @returns 頂点 i で進行方向が変わる角度（度）
 */
const turnDeg = (pts: Vec2[], i: number) => {
  const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
  const b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
  return angleDiffDeg(a, b);
};
/**
 * 多角形の面積
 * @param poly 多角形頂点配列
 * @returns 多角形の面積 (m²)
 */
const polygonArea = (poly: Vec2[]) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
};

describe('§2 中心線の単一ソース', () => {
  it('spline は弧長 2m 以下・接線変化 5° 以下で分割し、両端はノードと一致する', () => {
    const a = node('a', 0, 0);
    const b = node('b', 60, 0);
    const pts = evaluateEdgeCenterline(
      edge('s', 'a', 'b', { geometryType: 'spline', controlPoints: [[30, -60]] }),
      a,
      b,
    );
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([60, 0]);
    for (let i = 1; i < pts.length; i++) {
      expect(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])).toBeLessThanOrEqual(2.0001);
      if (i < pts.length - 1) expect(turnDeg(pts, i)).toBeLessThanOrEqual(5.0001);
    }
  });

  it('制御点付きの折れ線は折れ点を丸め、隣接区間の向きの変化が小さい', () => {
    const a = node('a', -70, 0);
    const b = node('b', 50, -50);
    const pts = evaluateEdgeCenterline(edge('p', 'a', 'b', { controlPoints: [[0, 0]] }), a, b);
    expect(pts[0]).toEqual([-70, 0]);
    expect(pts[pts.length - 1]).toEqual([50, -50]);
    expect(pts.some((p) => p[0] === 0 && p[1] === 0)).toBe(false);
    for (let i = 1; i < pts.length - 1; i++) expect(turnDeg(pts, i)).toBeLessThanOrEqual(15);
  });

  it('filletPolyline の丸め半径は隣接区間長の 1/2 を超えない', () => {
    const pts = filletPolyline(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      50,
    );
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([10, 10]);
    for (const p of pts) expect(p[0]).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.min(...pts.map((p) => Math.hypot(p[0] - 10, p[1])))).toBeGreaterThan(1);
  });

  it('offsetPolyline は円弧の内部点で一定距離を保つ（マイター結合）', () => {
    const arc: Vec2[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI;
      arc.push([Math.cos(t) * 50, Math.sin(t) * 50]);
    }
    const off = offsetPolyline(arc, 6);
    for (let i = 1; i < off.length - 1; i++) {
      expect(Math.abs(Math.hypot(off[i][0], off[i][1]) - 50)).toBeCloseTo(6, 1);
    }
  });

  it('pointAtDistance / trimPolyline / polylineLength が弧長で動作する', () => {
    const pts: Vec2[] = [
      [0, 0],
      [10, 0],
      [10, 10],
    ];
    expect(polylineLength(pts)).toBeCloseTo(20);
    const p = pointAtDistance(pts, 15);
    expect(p.point[0]).toBeCloseTo(10);
    expect(p.point[1]).toBeCloseTo(5);
    expect(p.tangent[1]).toBeCloseTo(1);
    const t = trimPolyline(pts, 5, 5);
    expect(t[0]).toEqual([5, 0]);
    expect(t[t.length - 1][1]).toBeCloseTo(5);
    expect(polylineLength(t)).toBeCloseTo(10);
  });
});

describe('§4 道路レイアウト', () => {
  it('ノード種別: 度数1=dead_end、度数2=pedestrian_crossing、_wp_ を含む度数2=waypoint、度数3以上=junction', () => {
    const nodes = [
      node('a', 0, 0),
      node('b', 100, 0),
      node('x_wp_1', 200, 0),
      node('c', 300, 0),
      node('d', 300, 100),
      node('e', 400, 0),
    ];
    const edges = [
      edge('ab', 'a', 'b'),
      edge('bw', 'b', 'x_wp_1'),
      edge('wc', 'x_wp_1', 'c'),
      edge('cd', 'c', 'd'),
      edge('ce', 'c', 'e'),
    ];
    const layout = resolveRoadLayout(nodes, edges);
    expect(layout.nodes.get('a')?.kind).toBe('dead_end');
    expect(layout.nodes.get('b')?.kind).toBe('pedestrian_crossing');
    expect(layout.nodes.get('x_wp_1')?.kind).toBe('waypoint');
    expect(layout.nodes.get('c')?.kind).toBe('junction');
    expect(layout.nodes.get('a')?.arms[0].trim).toBe(0);
    expect(layout.nodes.get('a')?.carriageway).toHaveLength(0);
  });

  it('直交十字: 各枝は相手半幅＋縁石角丸半径以上トリムされ、交差点舗装は車道幅の正方形より広い', () => {
    const { nodes, edges } = radial([0, 90, 180, 270]);
    const layout = resolveRoadLayout(nodes, edges);
    const c = layout.nodes.get('c');
    expect(c?.arms).toHaveLength(4);
    for (const arm of c?.arms ?? []) {
      expect(arm.trim).toBeGreaterThanOrEqual(6.5 + 5 - 1e-6);
      expect(arm.trim).toBeLessThanOrEqual(35);
    }
    expect(polygonArea(c?.carriageway ?? [])).toBeGreaterThan(13 * 13);
    expect(c?.sidewalkCorners).toHaveLength(4);
    for (const corner of c?.sidewalkCorners ?? []) expect(corner.inner).toHaveLength(corner.outer.length);
  });

  it('スプライン枝の向きはノード間の弦ではなく実接線から求める', () => {
    const nodes = [node('c', 0, 0), node('e', 70, 0), node('w', -70, 0), node('n', 55, -65)];
    const edges = [
      edge('ee', 'c', 'e'),
      edge('ew', 'c', 'w'),
      edge('en', 'c', 'n', { geometryType: 'spline', controlPoints: [[0, -55]] }),
    ];
    const arm = resolveRoadLayout(nodes, edges)
      .nodes.get('c')
      ?.arms.find((a) => a.edgeId === 'en');
    expect(arm).toBeDefined();
    expect(angleDiffDeg(arm?.angle ?? 0, -Math.PI / 2)).toBeLessThan(1);
  });

  it('浅角度（20°）では車線数の少ない R1 側を L 字に曲げ、本線（R4）は曲げない', () => {
    const { nodes, edges } = radial([180, 0, -20], 70, ['R4_6L_MED', 'R4_6L_MED', 'R1_2L']);
    const layout = resolveRoadLayout(nodes, edges);
    const arms = layout.nodes.get('c')?.arms ?? [];
    const branch = arms.find((a) => a.edgeId === 'e2');
    const east = arms.find((a) => a.edgeId === 'e1');
    expect(branch?.bent).toBe(true);
    expect(east?.bent).toBe(false);
    expect(arms.find((a) => a.edgeId === 'e0')?.bent).toBe(false);
    expect(angleDiffDeg(branch?.angle ?? 0, east?.angle ?? 0)).toBeGreaterThanOrEqual(75);
    expect(layout.warnings.some((w) => w.code === 'SHALLOW_ARM_BENT' && w.edgeId === 'e2')).toBe(true);
    expect(layout.warnings.some((w) => w.code === 'ACUTE_INTERSECTION')).toBe(true);
    // 曲げた枝の中心線は遠端で元のノードへ戻る
    const cl = layout.edges.get('e2')?.centerline ?? [];
    const far = nodes.find((n) => n.id === 'a2');
    expect(cl[cl.length - 1][0]).toBeCloseTo(far?.x ?? 0);
    expect(cl[cl.length - 1][1]).toBeCloseTo(far?.y ?? 0);
  });

  it('同車線数の浅角度 Y 字では直進関係にある本線を曲げず分岐側を曲げる', () => {
    const { nodes, edges } = radial([180, 0, 25]);
    const arms = resolveRoadLayout(nodes, edges).nodes.get('c')?.arms ?? [];
    expect(arms.find((a) => a.edgeId === 'e2')?.bent).toBe(true);
    expect(arms.find((a) => a.edgeId === 'e1')?.bent).toBe(false);
    expect(arms.find((a) => a.edgeId === 'e0')?.bent).toBe(false);
  });

  it('60° 以上の交差では曲げない', () => {
    const { nodes, edges } = radial([0, 60, 180, 240]);
    const layout = resolveRoadLayout(nodes, edges);
    expect(layout.nodes.get('c')?.arms.every((a) => !a.bent)).toBe(true);
    expect(layout.warnings.some((w) => w.code === 'SHALLOW_ARM_BENT')).toBe(false);
  });
});

describe('§5〜§6 デカール・プロップ・出力', () => {
  /**
   * 指定地点付近の横断歩道デカール抽出
   * @param mesh 道路ネットワークジオメトリ
   * @param x 中心 X 座標
   * @param y 中心 Y 座標
   * @param r 抽出半径
   * @returns 中心 (x, y) から半径 r 未満の横断歩道デカール
   */
  const crosswalksNear = (mesh: ReturnType<typeof buildRoadNetworkGeometry>, x: number, y: number, r: number) =>
    mesh.layer3DecalPlacements.filter((d) => d.kind === 'crosswalk' && Math.hypot(d.x - x, d.y - y) < r);

  it('行き止まりには横断歩道・停止線を出さない', () => {
    const mesh = buildRoadNetworkGeometry([node('a', 0, 0), node('b', 100, 0)], [edge('ab', 'a', 'b')]);
    expect(mesh.layer3DecalPlacements.filter((d) => d.kind === 'crosswalk' || d.kind === 'stop_line')).toHaveLength(0);
  });

  it('直進する度数2ノードは歩行者横断: ノード中心に横断歩道1本、両側に停止線と歩行者用信号', () => {
    const mesh = buildRoadNetworkGeometry(
      [node('a', -80, 0), node('m', 0, 0), node('b', 80, 0)],
      [edge('am', 'a', 'm'), edge('mb', 'm', 'b')],
    );
    const cw = crosswalksNear(mesh, 0, 0, 20);
    expect(cw).toHaveLength(1);
    expect(Math.hypot(cw[0].x, cw[0].y)).toBeLessThan(0.01);
    const sl = mesh.layer3DecalPlacements.filter((d) => d.kind === 'stop_line');
    expect(sl).toHaveLength(2);
    for (const s of sl) expect(Math.abs(s.x)).toBeCloseTo(3.2, 1);
    expect(mesh.layer4PropPlacements.filter((p) => p.assetId === 'traffic-light-object-vertical')).toHaveLength(2);
  });

  it('屈曲する度数2ノード（L字）は歩行者横断: 両枝の口元に横断歩道を置く', () => {
    const mesh = buildRoadNetworkGeometry(
      [node('a', -80, 0), node('m', 0, 0), node('b', 0, -80)],
      [edge('am', 'a', 'm'), edge('mb', 'm', 'b')],
    );
    expect(crosswalksNear(mesh, 0, 0, 30)).toHaveLength(2);
    expect(mesh.layer4PropPlacements.filter((p) => p.assetId === 'traffic-light-object-vertical')).toHaveLength(2);
  });

  it('_wp_ 経由点と no_crosswalk ノードには横断歩道を出さない', () => {
    const wp = buildRoadNetworkGeometry(
      [node('a', -80, 0), node('r_wp_1', 0, 0), node('b', 60, -60)],
      [edge('am', 'a', 'r_wp_1'), edge('mb', 'r_wp_1', 'b')],
    );
    expect(wp.layer3DecalPlacements).toHaveLength(0);
    expect(wp.layer4PropPlacements).toHaveLength(0);
    const { nodes, edges } = radial([0, 90, 180, 270]);
    nodes[0].override = 'no_crosswalk';
    const nc = buildRoadNetworkGeometry(nodes, edges);
    expect(nc.layer3DecalPlacements.filter((d) => d.kind === 'crosswalk')).toHaveLength(0);
  });

  it('横断歩道は口元（トリム端）から 2m 先、停止線は 5.2m 先に置く', () => {
    const { nodes, edges } = radial([0, 90, 180, 270]);
    const layout = resolveRoadLayout(nodes, edges);
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    const east = layout.nodes.get('c')?.arms.find((a) => a.edgeId === 'e0');
    const cw = mesh.layer3DecalPlacements.filter(
      (d) => d.kind === 'crosswalk' && d.x > 0 && Math.abs(d.y) < 1 && d.x < 40,
    );
    expect(cw).toHaveLength(1);
    expect(cw[0].x).toBeCloseTo((east?.trim ?? 0) + 2, 1);
    const sl = mesh.layer3DecalPlacements.filter(
      (d) => d.kind === 'stop_line' && d.x > 0 && d.x < 40 && Math.abs(d.y) < 7,
    );
    expect(sl).toHaveLength(1);
    expect(sl[0].x).toBeCloseTo((east?.trim ?? 0) + 5.2, 1);
  });

  it('信号機は hasTrafficLight の交差点の各枝口元に置く', () => {
    const { nodes, edges } = radial([0, 90, 180]);
    nodes[0].hasTrafficLight = true;
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    expect(mesh.layer4PropPlacements.filter((p) => p.assetId === 'traffic_light_standard')).toHaveLength(3);
  });

  it('層の高さ: 車道 +0.05m、歩道 +0.12m（縁石段差を維持）', () => {
    const { nodes, edges } = radial([0, 90, 180, 270]);
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    for (let i = 1; i < mesh.layer1RoadVertices.length; i += 3) expect(mesh.layer1RoadVertices[i]).toBeCloseTo(0.05);
    for (let i = 1; i < mesh.layer1SidewalkVertices.length; i += 3)
      expect(mesh.layer1SidewalkVertices[i]).toBeCloseTo(0.12);
  });

  it('junctions と intersectionCores はレイアウトの交差点舗装と一致する', () => {
    const { nodes, edges } = radial([0, 90, 180]);
    const layout = resolveRoadLayout(nodes, edges);
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    const core = mesh.intersectionCores.find((c) => c.nodeId === 'c');
    expect(core?.polygon).toEqual(layout.nodes.get('c')?.carriageway);
    const j = mesh.junctions.find((x) => x.nodeId === 'c');
    expect(j?.kind).toBe('junction');
    expect(j?.arms).toHaveLength(3);
    expect(mesh.intersectionCores.some((c) => nodes.find((n) => n.id === c.nodeId && n.id !== 'c'))).toBe(false);
  });
});

describe('§1 占有判定は見た目と同じレイアウトを使う', () => {
  it('浅角度で曲げた枝の新しい経路上は建物配置不可になる', () => {
    const { nodes, edges } = radial([180, 0, -20], 70, ['R4_6L_MED', 'R4_6L_MED', 'R1_2L']);
    const project: MapProject = {
      version: '3.0',
      spec: {
        id: 'rgj',
        name: 'rgj',
        description: '',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
      },
      nodes: nodes.map((n) => ({ ...n, x: n.x + 100, y: n.y + 100 })),
      edges,
      zoningAreas: [],
      terrainCells: [],
    };
    const layout = resolveRoadLayout(project.nodes, project.edges);
    const cl = layout.edges.get('e2')?.centerline ?? [];
    // 元の直線（-20°）から十分離れた、曲げた経路上の点
    /**
     * 回転前座標系での道路中心線からの横方向距離
     * @param p 対象座標
     * @returns -20° 回転した中心線からの距離 (m)
     */
    const original = (p: Vec2) => {
      const r = (-20 * Math.PI) / 180;
      const dx = p[0] - 100;
      const dy = p[1] - 100;
      return Math.abs(-Math.sin(r) * dx + Math.cos(r) * dy);
    };
    const probe = cl.find((p) => original(p) > 12 && Math.abs(p[1] - 100) > 20);
    expect(probe).toBeDefined();
    const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
    expect(isWorldPointBlockedByGraph(project, nodeMap, probe?.[0] ?? 0, probe?.[1] ?? 0).blocked).toBe(true);
  });
});

describe('§5 車線・中央線の描画ルール', () => {
  it('停止線と横断歩道の間には車線・中央線が描画されず、停止線手前3mは実線になる', () => {
    const { nodes, edges } = radial([0, 90, 180, 270], 80, ['R1_2L', 'R1_2L', 'R1_2L', 'R1_2L']);
    const layout = resolveRoadLayout(nodes, edges);
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    const eastTrim = layout.nodes.get('c')?.arms.find((a) => a.edgeId === 'e0')?.trim ?? 0;

    // 東枝の車道中央付近 (|y| < 0.25) のライン頂点を収集
    const centerXs: number[] = [];
    for (let i = 0; i + 2 < mesh.layer2LineVertices.length; i += 3) {
      const x = mesh.layer2LineVertices[i];
      const y = mesh.layer2LineVertices[i + 2];
      if (x > eastTrim && x < 75 && Math.abs(y) < 0.25) centerXs.push(x);
    }
    // 口元〜停止線 (eastTrim .. eastTrim + 5.2) の間には中央線が存在しない
    expect(centerXs.some((x) => x < eastTrim + 5.15)).toBe(false);
    // 停止線手前 3m (eastTrim + 5.2 .. eastTrim + 8.2) には連続した実線頂点がある
    expect(centerXs.some((x) => x >= eastTrim + 5.15 && x <= eastTrim + 8.25)).toBe(true);
  });

  it('4車線道路 (R2_4L) の中央線は全区間が実線になる', () => {
    const mesh = buildRoadNetworkGeometry(
      [node('a', 0, 0), node('b', 100, 0)],
      [edge('ab', 'a', 'b', { roadProfile: 'R2_4L' })],
    );
    // 破線だと 3m ごとに 3m の空白が生じるため、1m 刻みの区間に全て頂点があれば実線
    const buckets = new Set<number>();
    for (let i = 0; i + 8 < mesh.layer2LineVertices.length; i += 9) {
      const x0 = mesh.layer2LineVertices[i];
      const y0 = mesh.layer2LineVertices[i + 2];
      const x1 = mesh.layer2LineVertices[i + 3];
      const x2 = mesh.layer2LineVertices[i + 6];
      if (Math.abs(y0) > 0.25) continue;
      const minB = Math.floor(Math.min(x0, x1, x2));
      const maxB = Math.floor(Math.max(x0, x1, x2));
      for (let b = minB; b <= maxB; b++) buckets.add(b);
    }
    for (let x = 10; x <= 90; x++) {
      expect(buckets.has(x)).toBe(true);
    }
  });
});
