import { describe, expect, it, vi } from 'vitest';
import { distanceToPolyline } from '../../../src/domain/math/scalar';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import {
  collectStationSpans,
  PLATFORM_WIDTH,
  platformArea,
  resolveStationSites,
} from '../../../src/domain/rail/railStations';
import { buildStationStructure, DECK_HEIGHTS, type StationSolid } from '../../../src/domain/rail/stationStructure';
import { placeTrainStations } from '../../../src/domain/rail/trainStations';
import { splitEdgeAtPoint, splitEdgesAtCrossings } from '../../../src/domain/road/graphNormalize';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { buildViaductCatenaryVertices } from '../../../src/domain/road/viaductCatenary';
import type { MapEdge, MapProject, RailStationForm } from '../../../src/domain/schema/mapSchema';
import { TrainRailController } from '../../../src/game-app/game/systems/vehicle/TrainRailController';
import { RailVehicle } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../src/game-app/game/WorldTypes';
import { buildStationGroup, stationShadowCasters } from '../../../src/map/buildings/StationMesh';
import { buildRailEdgePaths, buildRailEdgeTracks } from '../../../src/map/runtime/RailNetworkRestore';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 線路に置く駅（中心は線路の始点からの距離） */
interface TestStation {
  name: string;
  center: number;
  length: number;
  form: RailStationForm;
}

/**
 * 線路に置く駅
 * @param over 変える項目
 * @returns 駅
 */
const station = (over: Partial<TestStation> = {}): TestStation => ({
  name: '試験',
  center: 180,
  length: 100,
  form: 'elevated',
  ...over,
});

/**
 * まっすぐな線路を引き、駅の範囲だけを駅の線にする
 * @param id 線路の ID
 * @param from 始点
 * @param to 終点
 * @param over 線路の項目
 * @param stop 駅（無ければ線路だけ）
 * @returns ノードとエッジ
 */
function railLine(
  id: string,
  from: [number, number],
  to: [number, number],
  over: Partial<MapEdge>,
  stop?: TestStation,
) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const cuts = stop ? [stop.center - stop.length / 2, stop.center + stop.length / 2] : [];
  const nodes = [0, ...cuts, length].map((d, i) =>
    gnode(`${id}${i}`, from[0] + ((to[0] - from[0]) * d) / length, from[1] + ((to[1] - from[1]) * d) / length),
  );
  const edges = nodes.slice(1).map((n, i) => {
    const isStation = stop && i === 1;
    const kind = isStation
      ? { kind: 'station' as const, stationName: stop.name, stationForm: stop.form }
      : { kind: 'rail' as const };
    return gedge(isStation ? id : `${id}_${i}`, nodes[i].id, n.id, { elevationMode: 'viaduct', ...over, ...kind });
  });
  return { nodes, edges };
}

/**
 * 区画を長方形に塗る
 * @param role 役割
 * @param x 列の [最初, 最後]
 * @param y 行の [最初, 最後]
 * @returns 区画の役割
 */
function paint(role: string, x: [number, number], y: [number, number]): Record<string, string> {
  const roles: Record<string, string> = {};
  for (let gx = x[0]; gx <= x[1]; gx++) for (let gy = y[0]; gy <= y[1]; gy++) roles[`${gx},${gy}`] = role;
  return roles;
}

/**
 * 南北の線路（4 線・高さ 10m）と東西の線路（2 線・高さ 20m）が (200, 200) で交わるマップ
 * @param over 変える項目
 * @param ns 南北の線路の駅
 * @param ew 東西の線路の駅
 * @returns マップ
 */
function crossing(over: Partial<MapProject> = {}, ns = [station()], ew = [station()]): MapProject {
  const south = railLine('ns', [200, 20], [200, 380], { viaductHeightMeters: 10 }, ns[0]);
  const east = railLine('ew', [20, 200], [380, 200], { roadProfile: 'R1_2L', viaductHeightMeters: 20 }, ew[0]);
  return {
    ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
    nodes: [...south.nodes, ...east.nodes],
    edges: [...south.edges, ...east.edges],
    terrainCells: [],
    tileRoles: { ...paint('plaza', [0, 39], [0, 39]), ...paint('station', [16, 23], [16, 23]) },
    zoningAreas: [],
    objects: [],
    ...over,
  };
}

/**
 * 駅ビルの部分（上端の標高つき）
 * @param project マップ
 * @returns 部分
 */
function stationParts(project: MapProject) {
  const buildings = buildProceduralEnvironment(project).buildings.filter((b) => b.kind === 'station_complex');
  return buildings.flatMap((b) => {
    const top = b.layers[b.layers.length - 1];
    return b.collisionParts.map((p) => ({
      ...p,
      cx: b.cx,
      cy: b.cy,
      underDeck: b.underDeck,
      top: top.zBottom + top.height,
    }));
  });
}

describe('駅の線', () => {
  it('線の全長を駅の範囲にし、名前と形が無ければ補う', () => {
    const project = crossing({}, [station({ length: 30, form: 'overtrack' })], []);
    const [span, ...rest] = collectStationSpans(project);
    expect(rest).toEqual([]);
    expect(span).toMatchObject({ name: '試験', form: 'overtrack' });
    expect(span.pts).toEqual([
      [200, expect.closeTo(185, 6)],
      [200, expect.closeTo(215, 6)],
    ]);
    const bare = project.edges.map((e): MapEdge => ({ ...e, stationName: undefined, stationForm: undefined }));
    expect(collectStationSpans({ ...project, edges: bare })).toMatchObject([{ name: '新駅', form: 'elevated' }]);
    const roads = project.edges.map((e): MapEdge => ({ ...e, kind: 'road' }));
    expect(collectStationSpans({ ...project, edges: roads })).toEqual([]);
  });

  it('列車は、線路と駅の線を 1 本の路線として走る', () => {
    const tracks = buildRailEdgeTracks(crossing({}, [station()], []));
    const plain = buildRailEdgeTracks(crossing({}, [], []));
    expect(tracks).toHaveLength(plain.length);
    /**
     * 線路ごとの両端
     * @param list 線路
     * @returns 両端の座標
     */
    const ends = (list: typeof tracks) =>
      list.map((t) => [t.points[0], t.points[t.points.length - 1]].map((p) => [p.x, p.y]));
    expect(ends(tracks)).toEqual(ends(plain));
  });

  it('途中で分けても両方を駅のままにし、停車位置は長い方だけに作る', () => {
    const project = crossing({ tileRoles: {} }, [station()], []);
    const split = splitEdgeAtPoint(project, 'ns', [200, 190], 'mid');
    const stations = split?.edges.filter((e) => e.kind === 'station') ?? [];
    expect(stations.map((e) => e.stationName)).toEqual(['試験', '試験']);
    const sites = resolveStationSites({ ...project, ...split });
    expect(sites.map((p) => [p.x, p.y])).toEqual([[200, expect.closeTo(220, 6)]]);
    const equal = splitEdgeAtPoint(project, 'ns', [200, 200], 'mid');
    expect(resolveStationSites({ ...project, ...equal })).toHaveLength(1);
  });

  it('同じ高さの線路どうしと同じ条件で、駅とほかの線路の交点を作る', () => {
    const level = crossing({}, [station()], []);
    const flat = level.edges.map((e): MapEdge => ({ ...e, elevationMode: 'ground' }));
    const { insertedNodeIds } = splitEdgesAtCrossings({ nodes: level.nodes, edges: flat });
    expect(insertedNodeIds).toHaveLength(1);
  });
});

describe('ホームのある区間の高架', () => {
  const project = crossing({ tileRoles: {} }, [station()], []);
  const [span] = collectStationSpans(project);

  it('ホームの範囲だけ壁高欄と門型架線柱を置かない', () => {
    const road = buildRoadNetworkGeometry(project.nodes, project.edges);
    const area = platformArea(span);
    const beside = road.viaductBarriers.filter((b) => b.zBottom < 15);
    expect(beside.length).toBeGreaterThan(0);
    for (const b of beside) expect(Math.min(b.y0, b.y1) >= 249.9 || Math.max(b.y0, b.y1) <= 150.1).toBe(true);
    const plain = buildRoadNetworkGeometry(
      project.nodes,
      project.edges.map((e): MapEdge => ({ ...e, kind: 'rail' })),
    );
    const [withGap, without] = [road, plain].map((r) => buildViaductCatenaryVertices(r.viaductDecks).length);
    expect(area.halfWidth).toBeCloseTo(span.halfWidth + PLATFORM_WIDTH, 6);
    expect(withGap).toBeLessThan(without);
  });

  it('ホームの両側を柱で支え、道路とほかの線路の上には柱を立てない', () => {
    /**
     * 道路を足したときの、ホームを支える柱
     * @param kind 駅の範囲の線の種別
     * @returns 柱
     */
    const extra = (kind: MapEdge['kind']) =>
      buildRoadNetworkGeometry(
        [...project.nodes, gnode('rw', 20, 230), gnode('re', 380, 230)],
        [...project.edges.map((e) => (e.id === 'ns' ? { ...e, kind } : e)), gedge('road', 'rw', 're')],
      ).viaductPillars.filter((p) => p.w === 0.8);
    expect(extra('rail')).toEqual([]);
    const pillars = extra('station');
    expect(new Set(pillars.map((p) => Math.sign(p.x - 200)))).toEqual(new Set([1, -1]));
    for (const p of pillars) {
      expect(Math.abs(p.y - 230)).toBeGreaterThan(9);
      expect(Math.abs(p.y - 200)).toBeGreaterThan(8);
      expect(p.zTop).toBeCloseTo(10 - 0.8, 6);
    }
  });
});

describe('ホームと駅舎の立体', () => {
  /**
   * 駅の部材
   * @param form 駅の形
   * @returns 部材と中心線
   */
  const build = (form: RailStationForm) => {
    const [span] = collectStationSpans(crossing({}, [station({ form })], []));
    return { span, ...buildStationStructure(span, () => 10) };
  };
  /**
   * 部材の、線路の中心からの最小の距離
   * @param solid 部材
   * @returns 距離
   */
  const clearance = (solid: StationSolid) => Math.min(...solid.base.map(([x]) => Math.abs(x - 200)));

  it.each(['elevated', 'overtrack'] as const)('%s: 列車の通る高さでは、線路の上に部材を置かない', (form) => {
    const { solids, span } = build(form);
    const low = solids.filter((s) => Math.min(...s.bottom) < 10 + 5.4);
    expect(low.length).toBeGreaterThan(0);
    for (const s of low) expect(clearance(s)).toBeGreaterThanOrEqual(span.halfWidth - 0.4);
  });

  it('高架駅は両側にホームと上屋を持ち、人工地盤を持たない', () => {
    const { solids, signs } = build('elevated');
    for (const material of ['platform', 'roof', 'tactile'] as const) {
      const sides = solids.filter((s) => s.material === material).map((s) => Math.sign(s.base[0][0] - 200));
      expect(new Set(sides)).toEqual(new Set([1, -1]));
    }
    expect(solids.some((s) => s.material === 'deck')).toBe(false);
    expect(signs.every((s) => s.style === 'board' && s.name === '試験')).toBe(true);
    // 駅名標は線路の側を向く
    for (const s of signs) expect(Math.cos(s.facing) * (s.x - 200)).toBeLessThan(0);
  });

  it('人工地盤の駅は、両端の線路の上に駅舎を載せ、中央は空ける', () => {
    const { solids, signs } = build('overtrack');
    const decks = solids.filter((s) => s.material === 'deck');
    for (const s of decks) expect(s.bottom[0]).toBeCloseTo(10 + DECK_HEIGHTS[0], 6);
    const ys = decks.flatMap((s) => s.base.map(([, y]) => y));
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([expect.closeTo(150, 6), expect.closeTo(250, 6)]);
    expect(ys.filter((y) => y > 185 && y < 215)).toEqual([]);
    expect(solids.some((s) => s.material === 'house')).toBe(true);
    expect(signs.filter((s) => s.style === 'gate')).toHaveLength(4);
  });

  it('部材をまとめて描き、床と屋根だけが影を落とす', () => {
    const { solids, signs } = build('elevated');
    const group = buildStationGroup({ solids, signs });
    expect(group?.children).toHaveLength(1 + signs.length);
    expect(buildStationGroup({ solids: [], signs: [] })).toBeNull();
    const casters = stationShadowCasters(solids, () => 2);
    expect(casters).toHaveLength(solids.filter((s) => ['platform', 'roof'].includes(s.material)).length);
    expect(Math.min(...casters.map((c) => c.baseHeight ?? 0))).toBeCloseTo(8 - 0.8, 6);
  });
});

describe('駅の線につながる駅ビル', () => {
  const parts = stationParts(crossing());
  const spans = collectStationSpans(crossing());

  it('チャンクの境目をまたいでも、同じ高さの 1 棟にする', () => {
    const towers = parts.filter((p) => !p.underDeck);
    expect(new Set(towers.map((p) => `${p.cx},${p.cy}`)).size).toBe(4);
    expect(new Set(towers.map((p) => p.top)).size).toBe(1);
    // いちばん高い線路（20m）のホームの上屋より高い
    expect(towers[0].top).toBeGreaterThan(24.6);
  });

  it('高い棟は線路とホームに重ならず、線路の下は床版より低いコンコースにする', () => {
    for (const p of parts.filter((part) => part.underDeck)) expect(p.top).toBeLessThan(20 - 0.8);
    const corners = parts
      .filter((p) => !p.underDeck)
      .flatMap((p) =>
        [-1, 1].flatMap((sx) => [-1, 1].map((sy): [number, number] => [p.x + (sx * p.w) / 2, p.y + (sy * p.d) / 2])),
      );
    for (const span of spans) {
      const nearest = Math.min(...corners.map((c) => distanceToPolyline(c, span.pts)));
      expect(nearest).toBeGreaterThan(span.halfWidth + PLATFORM_WIDTH);
    }
    const underLow = parts.filter((p) => p.underDeck && Math.abs(p.x - 200) < 8);
    expect(underLow.length).toBeGreaterThan(0);
    for (const p of underLow) expect(p.top).toBeLessThan(10 - 0.8);
  });

  it('部分どうしは重ならない', () => {
    for (const [i, a] of parts.entries()) {
      for (const b of parts.slice(i + 1)) {
        const [ox, oy] = [(a.w + b.w) / 2 - Math.abs(a.x - b.x), (a.d + b.d) / 2 - Math.abs(a.y - b.y)];
        expect(Math.min(ox, oy)).toBeLessThan(1e-6);
      }
    }
  });

  it('隣の商業・事務所の区画を 1 列だけ取り込み、住宅は取り込まない', () => {
    const base = paint('plaza', [0, 39], [0, 39]);
    /**
     * 駅ビルの東の端
     * @param role 東隣の区画の役割
     * @returns x 座標
     */
    const eastEnd = (role: string): number => {
      const tileRoles = { ...base, ...paint(role, [24, 27], [16, 23]), ...paint('station', [16, 23], [16, 23]) };
      return Math.max(...stationParts(crossing({ tileRoles }, [station()], [])).map((p) => p.x + p.w / 2));
    };
    expect(eastEnd('commercial')).toBeCloseTo(250, 6);
    expect(eastEnd('office')).toBeCloseTo(250, 6);
    expect(eastEnd('residential')).toBeCloseTo(240, 6);
  });

  it('区画を塗らなくても、駅の線の全長で隣の商業の区画と一体の駅ビルにする', () => {
    const project = crossing({ tileRoles: paint('commercial', [0, 39], [0, 39]) }, [station()], []);
    const whole = stationParts(project);
    const ys = whole.flatMap((p) => [p.y - p.d / 2, p.y + p.d / 2]);
    expect(Math.min(...ys)).toBeLessThanOrEqual(150);
    expect(Math.max(...ys)).toBeGreaterThanOrEqual(250);
    expect(whole.some((p) => p.underDeck)).toBe(true);
    expect(new Set(whole.filter((p) => !p.underDeck).map((p) => Math.sign(p.x - 200)))).toEqual(new Set([1, -1]));
  });

  it('道路の区画を空け、道路の両側を同じ高さの駅ビルにする', () => {
    const project = crossing();
    const nodes = [...project.nodes, gnode('rw', 20, 225), gnode('re', 380, 225)];
    const tileRoles = { ...project.tileRoles, ...paint('station', [16, 23], [24, 27]) };
    const split = stationParts({ ...project, tileRoles, nodes, edges: [...project.edges, gedge('road', 'rw', 're')] });
    const towers = split.filter((p) => !p.underDeck);
    for (const p of split) expect(Math.abs(p.y - 225) - p.d / 2).toBeGreaterThanOrEqual(6.5);
    expect(new Set(towers.map((p) => p.top)).size).toBe(1);
    expect(towers.some((p) => p.y > 225)).toBe(true);
  });

  it('屋上の縁は、棟の内側の境目には付けない', () => {
    const edges = buildProceduralEnvironment(crossing()).buildings.flatMap((b) => b.roofEdges ?? []);
    expect(edges.length).toBeGreaterThan(0);
    for (const { from, to, normal } of edges) {
      const [x, y] = [(from[0] + to[0]) / 2 + normal[0] * 0.05, (from[1] + to[1]) / 2 + normal[1] * 0.05];
      const inside = parts.some((p) => !p.underDeck && Math.abs(x - p.x) < p.w / 2 && Math.abs(y - p.y) < p.d / 2);
      expect(inside).toBe(false);
    }
  });

  it('外に面した広い壁に駅名の看板を付け、線路に面した壁には付けない', () => {
    const { stations } = buildProceduralEnvironment(crossing());
    const gates = stations?.signs.filter((s) => s.style === 'gate') ?? [];
    expect(gates).toHaveLength(4);
    for (const s of gates) {
      const front: [number, number] = [s.x + Math.cos(s.facing) * 5, s.y + Math.sin(s.facing) * 5];
      expect(Math.max(Math.abs(front[0] - 200), Math.abs(front[1] - 200))).toBeGreaterThan(40);
    }
  });

  it('チャンクを絞って作っても、全体を作ったときと同じ駅ビルになる', () => {
    const project = crossing();
    const whole = buildProceduralEnvironment(project).buildings.filter((b) => b.cx === 1 && b.cy === 0);
    const part = buildProceduralEnvironment(crossing(), { chunkKeysFilter: new Set(['1,0']) }).buildings;
    expect(part).toEqual(whole);
  });

  it('ホームから離れた駅の区画は、線の無い駅の駅ビルにする', () => {
    const tileRoles = { ...paint('plaza', [0, 39], [0, 39]), ...paint('station', [2, 4], [2, 4]) };
    const { buildings } = buildProceduralEnvironment(crossing({ tileRoles }));
    const alone = buildings.filter((b) => Math.hypot(b.x - 35, b.y - 35) < 20);
    expect(alone.map((b) => [b.kind, b.footprintShape])).toEqual([['station_complex', 'box']]);
  });

  it('駅の線が無ければ、駅の立体を出力しない', () => {
    expect('stations' in buildProceduralEnvironment(crossing({}, [], []))).toBe(false);
  });
});

describe('列車の停車', () => {
  it('交差する 2 路線の駅を別々に作り、近くの駅の区画からは作らない', () => {
    const project = crossing();
    const zones = placeTrainStations(buildRailEdgePaths(project), resolveStationSites(project));
    expect(zones.map((z) => z.name)).toEqual(['試験', '試験']);
    expect(zones.map((z) => Math.abs(Math.sin(z.heading ?? 0)))).toEqual([expect.closeTo(1, 6), expect.closeTo(0, 6)]);
  });

  it('ホームから離れた駅の区画には、従来どおり駅を作る', () => {
    const tileRoles = paint('station', [18, 20], [34, 36]);
    const sites = resolveStationSites(crossing({ tileRoles }, [station({ center: 72, length: 40 })], []));
    expect(sites.map((s) => s.edgeId)).toEqual(['ns', undefined]);
  });

  it('駅のある線路の列車だけを停める', () => {
    const [ns] = placeTrainStations(buildRailEdgePaths(crossing()), resolveStationSites(crossing()));
    /**
     * 駅の入口に入った列車の段階
     * @param from 列車の位置
     * @param to 目標点
     * @returns 段階
     */
    const phase = (from: [number, number], to: [number, number]): string => {
      const train = new RailVehicle('train', 't', undefined, 0, 0, 0);
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      Object.assign(train, { active: true, trackId: 'l', waypointIndex: 1, speed: 20, x: from[0], y: from[1], angle });
      const points = [from, to].map(([x, y]) => ({ x, y }));
      const map = { railTracks: [{ id: 'l', closed: false, points }], trainStations: [ns], trainLoopWaypoints: [] };
      const bounds = { hasBorder: true, minX: 0, maxX: 400, minY: 0, maxY: 400 };
      const world = { getRailVehicles: vi.fn(() => [train]), map: { ...map, playableBounds: bounds } };
      new TrainRailController(world as unknown as IWorldState).updateTrain(0.01);
      return train.stationPhase;
    };
    expect(phase([200, 174], [200, 380])).toBe('entry');
    expect(phase([200, 174], [20, 174])).toBe('cruise');
  });
});
