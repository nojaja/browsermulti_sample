import { expect, it, vi } from 'vitest';
import { buildRoadNetworkGeometry } from '../../src/domain/index';
import { drawEditor2D } from '../../src/editor/Editor2DRenderer';
import { makeProject } from '../helpers/map/specAlignmentProject';

describe('1 車線道路の標示', () => {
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
        selection: {
          activeLayer: 'graph',
          getActiveLayer: vi.fn(() => 'graph'),
          getSelectedItem: vi.fn(() => null),
          isVisible: vi.fn(() => false),
          getOpacity: vi.fn(() => 1),
        },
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
});
