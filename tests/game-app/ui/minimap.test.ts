// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { EDGE_KIND_COLORS } from '../../../src/editor/layers/LayerTypes';
import {
  MINIMAP_CANVAS_PX,
  Minimap,
  type MinimapMission,
  minimapPlayerDots,
  minimapStarOf,
  minimapStrokeOf,
  RESTRICTED_BORDER_COLOR,
} from '../../../src/game-app/ui/Minimap';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 描画の記録 */
interface DrawLog {
  strokes: { style: string; width: number; points: number[][] }[];
  fills: { style: string; points: number[][] }[];
  images: number[][];
  clips: { rule: string; hasRect: boolean; points: number[][] }[];
  dashes: number[][];
}

/**
 * 呼び出しを記録する 2D コンテキストの代役を作る
 * @returns 記録とコンテキスト
 */
function createContextStub() {
  const log: DrawLog = { strokes: [], fills: [], images: [], clips: [], dashes: [] };
  let points: number[][] = [];
  let hasRect = false;
  const ctx = {
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 0,
    beginPath: vi.fn(() => {
      points = [];
      hasRect = false;
    }),
    moveTo: vi.fn((x: number, y: number) => points.push([x, y])),
    lineTo: vi.fn((x: number, y: number) => points.push([x, y])),
    arc: vi.fn((x: number, y: number) => points.push([x, y])),
    closePath: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    rect: vi.fn(() => {
      hasRect = true;
    }),
    clip: vi.fn((rule: string) => log.clips.push({ rule, hasRect, points })),
    setLineDash: vi.fn((dash: number[]) => log.dashes.push(dash)),
    stroke: vi.fn(() => log.strokes.push({ style: ctx.strokeStyle, width: ctx.lineWidth, points })),
    fill: vi.fn(() => log.fills.push({ style: ctx.fillStyle, points })),
    drawImage: vi.fn((_image: unknown, x: number, y: number) => log.images.push([x, y])),
  };
  return { log, ctx };
}

/**
 * 表の面と裏のグラフの面に、別々の代役を割り当てる
 * @returns 表・裏の記録
 */
function stubCanvases() {
  const front = createContextStub();
  const back = createContextStub();
  const queue = [front.ctx, back.ctx];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => queue.shift() as never);
  return { front: front.log, back: back.log };
}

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

const NODES: MapNode[] = [
  { id: 'a', x: 1000, y: 900, z: 0 },
  { id: 'b', x: 1000, y: 1100, z: 0 },
  { id: 'far1', x: 5000, y: 5000, z: 0 },
  { id: 'far2', x: 5100, y: 5000, z: 0 },
];
const SELF = { x: 1000, y: 1000, angle: 0, colorHex: '#22c55e' };
/** 端が表示範囲に入らない広いマップ（道路だけを数える） */
const OPEN_SPEC = createTestMapProject({ chunksX: 30, chunksY: 30 }).spec;
const HALF = MINIMAP_CANVAS_PX / 2;

/**
 * グラフの線だけの記録
 * @param log 裏の面の記録
 * @returns 立入禁止の縞と境界線を除いた線
 */
function roadStrokes(log: DrawLog) {
  const colors = [edge(), edge({ kind: 'river' })].map((e) => minimapStrokeOf(e)?.color);
  return log.strokes.filter((s) => colors.includes(s.style));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ミニマップの点と星の位置', () => {
  it('他プレイヤーは方角と距離の位置に固有色で置き、周囲 9 チャンク（±300m）の外は出さない', () => {
    const dots = minimapPlayerDots([
      { id: 'east', angleRad: 0, distanceMeters: 150, colorHex: '#ff0000', isTagTarget: false },
      { id: 'south', angleRad: Math.PI / 2, distanceMeters: 300, colorHex: '#00ff00', isTagTarget: false },
      { id: 'out', angleRad: Math.PI, distanceMeters: 301, colorHex: '#0000ff', isTagTarget: false },
    ]);
    expect(dots).toHaveLength(2);
    expect(dots[0]).toEqual({ x: HALF * 1.5, y: HALF, colorHex: '#ff0000' });
    expect(dots[1].x).toBeCloseTo(HALF);
    expect(dots[1].y).toBeCloseTo(MINIMAP_CANVAS_PX);
  });

  it('範囲内のミッションはその場所に、範囲外は同じ方角の端に置く', () => {
    const mission: MinimapMission = { x: 1150, y: 850, colorHex: '#FFD447' };
    expect(minimapStarOf(SELF, mission)).toEqual({ x: HALF * 1.5, y: HALF * 0.5, colorHex: '#FFD447' });
    const far = minimapStarOf(SELF, { ...mission, x: 3000, y: 2000 });
    expect(far.x).toBeLessThan(MINIMAP_CANVAS_PX);
    expect(far.x).toBeGreaterThan(MINIMAP_CANVAS_PX * 0.9);
    expect((far.y - HALF) / (far.x - HALF)).toBeCloseTo(0.5);
  });
});

describe('ミニマップの線の種類', () => {
  it('一般道・高速道路・線路・川を別の色にし、幅の広い道ほど太くし、柵は描かない', () => {
    const strokes = [
      edge(),
      edge({ roadClass: 'expressway' }),
      edge({ kind: 'rail' }),
      edge({ kind: 'station' }),
      edge({ kind: 'river' }),
      edge({ kind: 'sidewalk' }),
    ].map((e) => minimapStrokeOf(e));
    expect(new Set(strokes.map((s) => s?.color)).size).toBe(6);
    expect(strokes[1]?.color).toBe(EDGE_KIND_COLORS.expressway);
    const wide = minimapStrokeOf(edge({ roadProfile: 'R4_6L_MED' }));
    expect(wide!.widthPx).toBeGreaterThan(strokes[0]!.widthPx);
    expect(minimapStrokeOf(edge({ kind: 'barrier' }))).toBeNull();
  });
});

describe('Minimap', () => {
  it('グラフの上に星・他プレイヤー・自機を描き、範囲外の線と端点の無い線は描かない', () => {
    const { front, back } = stubCanvases();
    const minimap = new Minimap({
      spec: OPEN_SPEC,
      nodes: NODES,
      edges: [
        edge(),
        edge({ id: 'far', from: 'far1', to: 'far2' }),
        edge({ id: 'broken', to: 'none' }),
        edge({ id: 'river', kind: 'river' }),
      ],
    });
    minimap.update(
      SELF,
      [{ id: 'p2', angleRad: 0, distanceMeters: 100, colorHex: '#ff0000', isTagTarget: false }],
      [{ x: 1000, y: 1100, colorHex: '#38BDF8' }],
    );
    // 川を先に描き、道路を上に重ねる
    expect(roadStrokes(back).map((s) => s.style)).toEqual([
      minimapStrokeOf(edge({ kind: 'river' }))!.color,
      minimapStrokeOf(edge())!.color,
    ]);
    expect(roadStrokes(back)[1].points[1][1] - roadStrokes(back)[1].points[0][1]).toBeCloseTo(MINIMAP_CANVAS_PX / 3);
    expect(front.images).toHaveLength(1);
    expect(front.fills.map((f) => f.style)).toEqual(['#38BDF8', '#ff0000', '#22c55e']);
    expect(front.fills[0].points).toHaveLength(10);
  });

  it('グラフは少し動いただけなら描き直さずにずらし、100m を超えて動いたら描き直す', () => {
    const { front, back } = stubCanvases();
    const minimap = new Minimap({ spec: OPEN_SPEC, nodes: NODES, edges: [edge()] });
    minimap.update(SELF, [], []);
    minimap.update({ ...SELF, x: 1100 }, [], []);
    expect(roadStrokes(back)).toHaveLength(1);
    expect(front.images[1][0] - front.images[0][0]).toBeCloseTo(-MINIMAP_CANVAS_PX / 6);
    minimap.update({ ...SELF, x: 1101 }, [], []);
    expect(roadStrokes(back)).toHaveLength(2);
    expect(front.images[2]).toEqual(front.images[0]);
  });

  it('線路は破線で描き、次に描く道路は実線に戻す', () => {
    const { back } = stubCanvases();
    const project = { spec: OPEN_SPEC, nodes: NODES, edges: [edge({ kind: 'rail' }), edge()] };
    new Minimap(project).update(SELF, [], []);
    expect(back.dashes.map((d) => d.length)).toEqual([0, 2, 0]);
  });

  it('進入禁止の外周の外側と、柵で囲んだ内側をゼブラで塗り、境界線を引く', () => {
    const { back } = stubCanvases();
    const corners = [
      [300, 300],
      [340, 300],
      [340, 340],
    ].map(([x, y], i) => ({ id: `c${i}`, x, y, z: 0 }));
    const fence = [0, 1, 2].map((i) =>
      edge({ id: `f${i}`, kind: 'barrier', from: `c${i}`, to: `c${(i + 1) % 3}` }),
    );
    const spec = { ...OPEN_SPEC, chunksX: 4, chunksY: 4, hasBorderPadding: true };
    new Minimap({ spec, nodes: corners, edges: fence }).update({ ...SELF, x: 400, y: 400 }, [], []);
    const px = MINIMAP_CANVAS_PX / 600;
    // 裏の面は 800m 四方で、自機のいる (400, 400) が中心。外周は端から 1 チャンク内側
    const [outer, fenced] = back.clips;
    expect(back.clips.map((c) => [c.rule, c.hasRect])).toEqual([
      ['evenodd', true],
      ['evenodd', false],
    ]);
    expect(outer.points).toEqual([
      [200 * px, 200 * px],
      [600 * px, 200 * px],
      [600 * px, 600 * px],
      [200 * px, 600 * px],
    ]);
    expect(fenced.points[0]).toEqual([300 * px, 300 * px]);
    const borders = back.strokes.filter((s) => s.style === RESTRICTED_BORDER_COLOR);
    expect(borders.map((s) => s.points)).toEqual([outer.points, fenced.points]);
  });

  it('ゼブラの縞は、描き直しても地面に対して動かない', () => {
    const { back } = stubCanvases();
    const spec = { ...OPEN_SPEC, chunksX: 4, chunksY: 4, hasBorderPadding: true };
    const minimap = new Minimap({ spec, nodes: [], edges: [] });
    minimap.update({ ...SELF, x: 400, y: 400 }, [], []);
    minimap.update({ ...SELF, x: 537, y: 400 }, [], []);
    const [before, after] = back.strokes.filter((s) => s.style !== RESTRICTED_BORDER_COLOR);
    const shift = after.points[0][0] + (137 * MINIMAP_CANVAS_PX) / 600 - before.points[0][0];
    const period = before.points[2][0] - before.points[0][0];
    expect(shift / period).toBeCloseTo(Math.round(shift / period));
  });

  it('自機の矢印は向いている方向へ回る', () => {
    const { front } = stubCanvases();
    const minimap = new Minimap(null);
    minimap.update({ ...SELF, angle: Math.PI / 2 }, [], []);
    const [tip] = front.fills[0].points;
    expect(tip[0]).toBeCloseTo(HALF);
    expect(tip[1]).toBeGreaterThan(HALF);
  });

  it('案F の論理 1px の実寸を CSS 変数で受け取り、他の方式では外す', () => {
    const minimap = new Minimap(null);
    minimap.setTouchUnit(1.5);
    expect(minimap.canvas.style.getPropertyValue('--vpad-u')).toBe('1.5px');
    minimap.setTouchUnit(null);
    expect(minimap.canvas.style.getPropertyValue('--vpad-u')).toBe('');
  });

  it('2D コンテキストを取れない環境でも落ちない', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const minimap = new Minimap({ spec: OPEN_SPEC, nodes: NODES, edges: [edge()] });
    expect(() => minimap.update(SELF, [], [])).not.toThrow();
    expect(minimap.canvas.className).toBe('hud-minimap');
  });
});
