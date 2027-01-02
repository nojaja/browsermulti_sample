import { describe, expect, it, vi } from 'vitest';
import { buildEditorScreenshotFilename, captureCanvasPngDataUrl } from '../../src/editor/EditorScreenshot';
import { buildEditorUrlSearch, parseEditorUrlState } from '../../src/editor/EditorUrlState';
import { PreviewCameraRig } from '../../src/shared/PreviewCameraRig';

const CAM_FREE_CLASSIC = 'free-classic';

describe('EditorUrlState', () => {
  it('GET パラメータから view・map・座標・カメラモード・高度・画角・時刻を解析できる', () => {
    const state = parseEditorUrlState(
      `?view=3d&map=shibuya&x=381.4&y=369.2&cam=${CAM_FREE_CLASSIC}&h=60&yaw=15.5&tilt=33&time=12.5`,
    );
    expect(state).toEqual({
      view: '3d',
      map: 'shibuya',
      x: 381.4,
      y: 369.2,
      cam: CAM_FREE_CLASSIC,
      h: 60,
      yaw: 15.5,
      tilt: 33,
      time: 12.5,
    });
  });

  it('不正なパラメータを無視して安全に解析する', () => {
    const state = parseEditorUrlState('?view=unknown&x=NaN&h=-10&cam=invalid&zoom=0');
    expect(state).toEqual({});
  });

  it('既存の quality / gfx パラメータを保持しつつ 3D 状態の URL クエリを構築する', () => {
    const search = buildEditorUrlSearch('?quality=high&gfx=bloom:off', {
      view: '3d',
      map: 'shibuya',
      x: 381.24,
      y: 369.76,
      cam: 'free',
      h: 60.04,
      yaw: 12.34,
      tilt: 33.02,
      time: null,
    });
    const params = new URLSearchParams(search);
    expect(params.get('quality')).toBe('high');
    expect(params.get('gfx')).toBe('bloom:off');
    expect(params.get('view')).toBe('3d');
    expect(params.get('map')).toBe('shibuya');
    expect(params.get('x')).toBe('381.2');
    expect(params.get('y')).toBe('369.8');
    expect(params.get('cam')).toBe('free');
    expect(params.get('h')).toBe('60');
    expect(params.get('yaw')).toBe('12.3');
    expect(params.get('tilt')).toBe('33');
    expect(params.has('time')).toBe(false);
    expect(params.has('zoom')).toBe(false);
  });

  it('free 以外のカメラモードでは yaw/tilt を削除し、2D モードでは zoom を出力する', () => {
    const s3d = buildEditorUrlSearch('?yaw=10&tilt=20', {
      view: '3d',
      map: 'shibuya',
      x: 400,
      y: 400,
      cam: CAM_FREE_CLASSIC,
      h: 60,
    });
    const p3d = new URLSearchParams(s3d);
    expect(p3d.get('cam')).toBe(CAM_FREE_CLASSIC);
    expect(p3d.has('yaw')).toBe(false);
    expect(p3d.has('tilt')).toBe(false);

    const s2d = buildEditorUrlSearch(s3d, {
      view: '2d',
      map: 'shibuya',
      x: 400,
      y: 400,
      zoom: 1.254,
    });
    const p2d = new URLSearchParams(s2d);
    expect(p2d.get('view')).toBe('2d');
    expect(p2d.get('zoom')).toBe('1.25');
    expect(p2d.has('cam')).toBe(false);
    expect(p2d.has('h')).toBe(false);
  });
});

describe('EditorScreenshot & PreviewCameraRig setters', () => {
  it('ファイル名を安全な形式で生成する', () => {
    expect(buildEditorScreenshotFilename('shibuya', 381.4, 369.6, 60.2)).toBe('editor_shibuya_x381_y370_h60.png');
    expect(buildEditorScreenshotFilename('a/b c', 10, 20, 144)).toBe('editor_a_b_c_x10_y20_h144.png');
  });

  it('描画直後に PNG データ URL を取得する', () => {
    const order: string[] = [];
    const fakeCanvas = {
      toDataURL: vi.fn((type: string) => {
        order.push(`toDataURL:${type}`);
        return 'data:image/png;base64,AAA';
      }),
    } as unknown as HTMLCanvasElement;
    const url = captureCanvasPngDataUrl(fakeCanvas, () => {
      order.push('render');
    });
    expect(url).toBe('data:image/png;base64,AAA');
    expect(order).toEqual(['render', 'toDataURL:image/png']);
  });

  it('PreviewCameraRig の setFreeHeight と setFreeOrbit がクランプ付きで反映される', () => {
    const rig = new PreviewCameraRig(16 / 9, 'free', { freeHeight: 160, minFreeHeight: 60, maxFreeHeight: 800 });
    rig.setFreeHeight(30);
    expect(rig.getHeight()).toBe(60);
    rig.setFreeHeight(120);
    expect(rig.getHeight()).toBe(120);
    rig.setFreeOrbit(0.5, 2.0);
    expect(rig.getFreeOrbit().yawRad).toBeCloseTo(0.5, 5);
    expect(rig.getFreeOrbit().tiltRad).toBeCloseTo((75 * Math.PI) / 180, 5);
  });
});
