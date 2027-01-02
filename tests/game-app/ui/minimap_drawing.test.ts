// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import {
  Minimap,
  type MinimapGraph,
  minimapPlayerDots,
  minimapStarOf,
  minimapStrokeOf,
} from '../../../src/game-app/ui/Minimap';
import { installRecordingCanvas2d, type RecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const SELF = { x: 1000, y: 1000, angle: 0, colorHex: '#22c55e' };
/** 端が表示範囲に入らない広いマップ */
const OPEN_SPEC = createTestMapProject({ chunksX: 30, chunksY: 30 }).spec;
/** 裏の面へ描く範囲の、中心から端までの距離 [m] */
const REACH = 400;

/**
 * 直線のエッジを作る
 * @param patch 上書きする値
 * @returns エッジ
 */
function edge(patch: Partial<MapEdge> = {}): MapEdge {
  return {
    id: 'e',
    kind: 'road',
    from: 'a',
    to: 'b',
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...patch,
  };
}

/**
 * 2 点を結ぶ 1 本の線のグラフ
 * @param from 始点
 * @param to 終点
 * @param patch 線の上書き
 * @returns グラフ
 */
function lineGraph(from: [number, number], to: [number, number], patch: Partial<MapEdge> = {}): MinimapGraph {
  const nodes: MapNode[] = [
    { id: 'a', x: from[0], y: from[1], z: 0 },
    { id: 'b', x: to[0], y: to[1], z: 0 },
  ];
  return { spec: OPEN_SPEC, nodes, edges: [edge(patch)] };
}

/**
 * 描画命令を記録しながら 1 回描く
 * @param graph グラフ
 * @param self 自機
 * @returns 記録（0 = 表の面、1 = 裏の面）
 */
function draw(graph: MinimapGraph | null, self = SELF): RecordingCanvas2d {
  const recording = installRecordingCanvas2d(HTMLCanvasElement.prototype);
  new Minimap(graph).update(self, [], []);
  return recording;
}

/**
 * グラフの線（立入禁止の描画より前）を引いた回数
 * @param graph グラフ
 * @returns 回数
 */
function drawnLines(graph: MinimapGraph): number {
  const { log } = draw(graph);
  const end = log.lastIndexOf('setLineDash()');
  return log.slice(0, end).filter((op) => op === 'stroke()').length;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ミニマップの描画命令', () => {
  it('自機だけのとき、表の面は消してから裏の面を重ね、矢印を縁取りして描く', () => {
    const { log } = draw(null, { ...SELF, angle: 0.3 });
    expect(log).toMatchSnapshot();
  });

  it('星と他プレイヤーの点の形・縁・太さ', () => {
    const { log } = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    new Minimap(null).update(
      SELF,
      [{ id: 'p', angleRad: 0, distanceMeters: 50, colorHex: '#ff0000', isTagTarget: false }],
      [{ x: 1000, y: 900, colorHex: '#FFD447' }],
    );
    expect(log).toMatchSnapshot();
  });

  it('線路・道路・高速道路・川・柵の囲いを、重ねる順に描く', () => {
    const at: Array<[string, number, number]> = [
      ['a', 100, 200],
      ['b', 300, 200],
      ['c', 250, 260],
      ['d', 280, 260],
      ['e', 280, 290],
    ];
    const graph: MinimapGraph = {
      spec: { ...OPEN_SPEC, chunksX: 4, chunksY: 4, hasBorderPadding: true },
      nodes: at.map(([id, x, y]) => ({ id, x, y, z: 0 })),
      edges: [
        edge({ id: 'station', kind: 'station' }),
        edge({ id: 'rail', kind: 'rail' }),
        edge({ id: 'express', roadClass: 'expressway' }),
        edge({ id: 'road' }),
        edge({ id: 'walk', kind: 'sidewalk' }),
        edge({ id: 'river', kind: 'river' }),
        edge({ id: 'f1', kind: 'barrier', from: 'c', to: 'd' }),
        edge({ id: 'f2', kind: 'barrier', from: 'd', to: 'e' }),
        edge({ id: 'f3', kind: 'barrier', from: 'e', to: 'c' }),
      ],
    };
    const { log, canvases } = draw(graph, { ...SELF, x: 210, y: 190 });
    expect(canvases.map((c) => [c.width, c.height])).toEqual([
      [360, 360],
      [480, 480],
    ]);
    expect(log).toMatchSnapshot();
  });
});

describe('裏の面に描く線の絞り込み', () => {
  const { widthPx } = minimapStrokeOf(edge())!;
  /** 線の太さの分 [m]（描く範囲の外でも、太さが掛かる線は描く） */
  const pad = widthPx / 0.6;

  it.each([
    ['西', [-1, 0]],
    ['東', [1, 0]],
    ['北', [0, -1]],
    ['南', [0, 1]],
  ] as const)('%sの端は、線の太さが掛かる所まで描き、その先は描かない', (_label, [dx, dy]) => {
    /**
     * 端から外へ離した、端に平行な線のグラフ
     * @param out 端からの距離 [m]
     * @returns グラフ
     */
    const beyond = (out: number): MinimapGraph => {
      const [x, y] = [1000 + dx * (REACH + out), 1000 + dy * (REACH + out)];
      return lineGraph([x - dy * 20, y - dx * 20], [x + dy * 20, y + dx * 20]);
    };
    expect(drawnLines(beyond(pad - 0.01))).toBe(1);
    expect(drawnLines(beyond(pad + 0.01))).toBe(0);
  });

  it('端点が範囲外でも、制御点の側へふくらむ曲線は描く', () => {
    const curve = { geometryType: 'bezier', controlPoints: [[1000, 1000]] } as unknown as Partial<MapEdge>;
    expect(drawnLines(lineGraph([1000, 1500], [1500, 1000], curve))).toBe(1);
    expect(drawnLines(lineGraph([500, 1000], [1000, 500], curve))).toBe(1);
    expect(drawnLines(lineGraph([1500, 1500], [1600, 1500]))).toBe(0);
  });
});

describe('線の太さと印の位置', () => {
  it('細い線は 3px、川は川幅、道路は道幅を縮尺で表す', () => {
    expect(minimapStrokeOf(edge({ kind: 'rail' }))?.widthPx).toBe(3);
    const river = { kind: 'river', riverWidth: 40 } as unknown as Partial<MapEdge>;
    expect(minimapStrokeOf(edge(river))?.widthPx).toBeGreaterThanOrEqual(3);
    expect(minimapStrokeOf(edge({ roadProfile: 'R4_6L_MED' }))?.widthPx).toMatchSnapshot();
  });

  it('縦・横どちらかが 300m を超えた相手は出さず、斜めでも各軸が 300m 以内なら出す', () => {
    /**
     * 相対位置の相手が表示されるか
     * @param x 東への距離 [m]
     * @param y 南への距離 [m]
     * @returns 表示されれば true
     */
    const shown = (x: number, y: number): boolean =>
      minimapPlayerDots([
        { id: 'p', angleRad: Math.atan2(y, x), distanceMeters: Math.hypot(x, y), colorHex: '#fff', isTagTarget: false },
      ]).length === 1;
    expect([shown(299, 299), shown(-299, -299), shown(301, 0), shown(0, -301), shown(-301, 10)]).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('星は端から半径の半分だけ内側で止まる', () => {
    const star = minimapStarOf(SELF, { x: 1000, y: -9000, colorHex: '#fff' });
    expect([star.x, star.y]).toEqual([180, 10]);
    const edgeStar = minimapStarOf(SELF, { x: 1000 + 170 / 0.6, y: 1000, colorHex: '#fff' });
    expect(edgeStar.x).toBeCloseTo(350, 9);
  });
});
