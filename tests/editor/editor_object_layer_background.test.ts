import { expect, it } from 'vitest';
import { drawEditor2D } from '../../src/editor/Editor2DRenderer';
import { TILE_ROLE_COLORS } from '../../src/editor/EditorLayerController';
import { makeSlopeProject } from '../helpers/map/slopeProjects';

/**
 * テスト用のモック 2D キャンバスコンテキストを生成する
 * @returns 塗りつぶし色を記録するコンテキストと記録配列
 */
function createRecording2DContext(): {
  ctx: CanvasRenderingContext2D;
  filledColors: string[];
} {
  const filledColors: string[] = [];
  /** 何もしない描画モック関数 */
  const noop = () => {};
  /** 塗りつぶし色を記録するモック関数 */
  const recordFill = () => {
    filledColors.push(String(ctx.fillStyle));
  };
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: recordFill,
    strokeRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    fillText: noop,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, filledColors };
}

describe('配置物レイヤーの背景', () => {
  it('3. マップエディタ2D編集の配置物 (object) レイヤーでは背景として区画役割を表示する', () => {
    const project = makeSlopeProject([0]);
    project.tileRoles = { '0,0': 'commercial', '1,0': 'park' };
    const { ctx, filledColors } = createRecording2DContext();
    /** @returns 編集レイヤー名 */
    const getActiveLayer = () => 'object';
    /** @returns 選択なし */
    const getSelectedItem = () => null;
    /** @returns タイル行数 */
    const getTileRows = () => 2;
    /** @returns タイル列数 */
    const getTileCols = () => 2;
    /**
     * テスト用区画役割を返す
     * @param bx ブロック列
     * @returns 区画役割
     */
    const getTileRoleAt = (bx: number) => (bx === 1 ? 'park' : 'commercial');
    /** @returns 配置物なし */
    const getObjectAt = () => undefined;
    /** @returns 表示有効 */
    const isVisible = () => true;
    /** @returns 不透明度 1 */
    const getOpacity = () => 1;
    drawEditor2D({
      ctx,
      width: 400,
      height: 400,
      project,
      layerCtrl: {
        selection: {
          getActiveLayer,
          getSelectedItem,
        },
        getTileRows,
        getTileCols,
        getTileRoleAt,
        getObjectAt,
        isVisible,
        getOpacity,
      } as unknown as Parameters<typeof drawEditor2D>[0]['layerCtrl'],
      camX: 10,
      camY: 10,
      zoom: 2,
      subTool: 'select',
      dragMode: 'none',
      dragStartWorld: { x: 0, y: 0 },
      dragCurrWorld: { x: 0, y: 0 },
      hoverWx: 0,
      hoverWy: 0,
      hoverTarget: null,
    });
    expect(filledColors).toContain(TILE_ROLE_COLORS.commercial);
    expect(filledColors).toContain(TILE_ROLE_COLORS.park);
  });
});
