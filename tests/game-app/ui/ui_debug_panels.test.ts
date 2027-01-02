// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionDiagnostics } from '../../../src/game-app/net/ConnectionDiagnostics';
import { BotGoalDebugOverlay } from '../../../src/game-app/ui/BotGoalDebugOverlay';
import { ConnectionStatusPanel } from '../../../src/game-app/ui/ConnectionStatusPanel';
import { FpsGraphOverlay, FpsTracker } from '../../../src/game-app/ui/FpsMonitor';
import { installRecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';
import { BEGIN_PATH, STROKE } from '../../helpers/app/uiHudFixture';

const CONNECTING = 'is-connecting';

/**
 * 1 つ目の子要素のインラインスタイル
 * @param root 親要素
 * @returns スタイル
 */
function firstStyle(root: HTMLElement): CSSStyleDeclaration {
  return (root.firstElementChild as HTMLElement).style;
}

/**
 * 通信診断の結果を作る
 * @param over 上書きする値
 * @returns 通信診断の結果
 */
function diagnostics(over: Partial<ConnectionDiagnostics> = {}): ConnectionDiagnostics {
  return {
    role: 'host',
    roomId: 'R',
    stage: 'relay_connecting',
    statusLabel: '接続<中>',
    elapsedSec: 3,
    relaySummary: { total: 0, open: 0, connecting: 0, closed: 0, urls: [] },
    peerSummary: { peerCount: 0, directConnected: 0, iceStates: [] },
    lastError: null,
    stalledStage: null,
    stalledReason: null,
    advice: [],
    steps: [],
    ...over,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('FPS の計測とグラフ', () => {
  it('履歴が無ければ 0 を返し、数値でない時間は 60fps 相当、短すぎる時間は 240fps として数える', () => {
    const tracker = new FpsTracker(150);
    expect(tracker.getStats()).toEqual({
      currentFps: 0,
      avgFps: 0,
      minFps: 0,
      maxFps: 0,
      onePercentLowFps: 0,
      frameTimeMs: 0,
      samples: [],
    });
    tracker.recordFrame(Number.NaN);
    expect(tracker.getStats().frameTimeMs).toBe(16.67);
    tracker.recordFrame(0.1);
    expect([tracker.getStats().frameTimeMs, tracker.getStats().currentFps]).toEqual([0.5, 240]);
  });

  it('下位 1% は遅い方から切り上げた件数の平均にする', () => {
    const tracker = new FpsTracker(150);
    for (let i = 0; i < 148; i++) tracker.recordFrame(10);
    tracker.recordFrame(100);
    tracker.recordFrame(50);
    expect(tracker.getStats().onePercentLowFps).toBeCloseTo(15, 9);
  });

  it('既定では右上に 120 件分の枠を置き、位置は指定で変えられる', () => {
    const root = document.createElement('div');
    const overlay = new FpsGraphOverlay(root);
    const box = root.firstElementChild as HTMLElement;
    expect(box.getAttribute('data-fps-overlay')).toBe('true');
    expect(box.style.cssText).toContain('position: fixed');
    expect([box.style.top, box.style.right, box.style.padding, box.style.borderRadius]).toEqual([
      '52px',
      '12px',
      '8px 10px',
      '6px',
    ]);
    expect([box.style.pointerEvents, box.style.display]).toEqual(['none', 'none']);
    const label = box.querySelector('[data-fps-label="true"]') as HTMLElement;
    expect(label.style.marginBottom).toBe('4px');
    expect(label.textContent).toBe('FPS: -- | Avg: -- | Min: -- | 1%Low: -- | -- ms');
    expect((box.querySelector('canvas') as HTMLElement).style.borderRadius).toBe('4px');
    overlay.update(20);
    expect(label.textContent).toContain('--');
    for (let i = 0; i < 119; i++) overlay.update(10);
    overlay.setVisible(true);
    overlay.update(10);
    expect(label.textContent).toBe('FPS: 100 | Avg: 100 | Min: 100 | 1%Low: 100 | 10.0 ms');

    const moved = document.createElement('div');
    const shown = new FpsGraphOverlay(moved, { initiallyVisible: true, maxSamples: 1, topPx: 3, rightPx: 4 });
    expect([firstStyle(moved).top, firstStyle(moved).right, firstStyle(moved).display]).toEqual([
      '3px',
      '4px',
      'block',
    ]);
    shown.update(100);
    shown.update(10);
    expect(moved.textContent).toContain('Min: 100');
  });

  it('60 と 30 の基準線を引き、2 件以上あれば折れ線を左から右へ描く', () => {
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const overlay = new FpsGraphOverlay(document.createElement('div'), { initiallyVisible: true });
    const base = [
      'clearRect(0,0,220,60)',
      BEGIN_PATH,
      'strokeStyle=rgba(74, 222, 128, 0.35)',
      'lineWidth=1',
      'moveTo(0,12)',
      'lineTo(220,12)',
      STROKE,
      BEGIN_PATH,
      'strokeStyle=rgba(250, 204, 21, 0.35)',
      'lineWidth=1',
      'moveTo(0,36)',
      'lineTo(220,36)',
      STROKE,
    ];
    overlay.update(1000 / 15);
    expect(rec.log).toEqual(base);
    rec.log.length = 0;
    overlay.update(1);
    const line = [BEGIN_PATH, 'strokeStyle=#38bdf8', 'lineWidth=1.5', 'moveTo(0,48)'];
    expect(rec.log).toEqual([...base, ...line, 'lineTo(220,0)', STROKE]);
    rec.log.length = 0;
    overlay.update(1000 / 30);
    expect(rec.log).toEqual([...base, ...line, 'lineTo(110,0)', 'lineTo(220,36)', STROKE]);
  });
});

describe('Bot の目標パネル', () => {
  it('左上に等幅の枠を置き、表示行を改行でつないで出す', () => {
    const root = document.createElement('div');
    const overlay = new BotGoalDebugOverlay(root);
    const box = root.firstElementChild as HTMLElement;
    expect(box.getAttribute('data-bot-goal-overlay')).toBe('true');
    expect([box.style.position, box.style.whiteSpace, box.style.padding]).toEqual(['fixed', 'pre', '8px 10px']);
    expect([box.style.borderRadius, box.style.pointerEvents, box.style.display]).toEqual(['6px', 'none', 'none']);
    overlay.toggle();
    expect(box.style.display).toBe('none');
    overlay.render(['a', 'b']);
    expect([box.textContent, box.style.display, overlay.isEnabled()]).toEqual(['a\nb', 'block', true]);
    overlay.render(null);
    expect([box.textContent, box.style.display]).toEqual(['a\nb', 'none']);
  });
});

describe('通信状況のパネル', () => {
  /**
   * 診断結果を描画した要素
   * @param over 上書きする値
   * @returns 描画先
   */
  function show(over: Partial<ConnectionDiagnostics> = {}): HTMLElement {
    const root = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    panel.update(diagnostics(over));
    expect(root.innerHTML).toBe('');
    panel.mount(root);
    return root;
  }

  /**
   * 要素の表示文字列（空白を詰める）
   * @param root 親要素
   * @param selector セレクタ
   * @returns 一致した要素ごとの文字列
   */
  function texts(root: HTMLElement, selector: string): string[] {
    return [...root.querySelectorAll(selector)].map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim());
  }

  it('状態に合わせて枠の種類を変え、異常なときだけ案内を出す', () => {
    for (const [over, tone, hasIssue] of [
      [{}, CONNECTING, false],
      [{ stage: 'connected' }, 'is-connected', false],
      [{ stage: 'error' }, 'is-error', true],
      [{ stage: 'disconnected' }, 'is-error', true],
      [{ stalledStage: '中継' }, 'is-stalled', true],
    ] as const) {
      const root = show(over);
      expect((root.firstElementChild as HTMLElement).className).toBe(`conn-diag-panel ${tone}`);
      expect([...root.querySelectorAll('.conn-issue-box')].map((e) => e.className)).toEqual(
        hasIssue ? [`conn-issue-box ${tone}`] : [],
      );
    }
    expect(texts(show(), '.conn-diag-status')).toEqual(['接続<中>']);
    expect(texts(show(), '.conn-diag-meta')).toEqual(['リレー 探索中 ・ 経過 3秒']);
    // 案内が無い箇所に余計な文字を出さない
    expect(texts(show(), '.conn-diag-panel')).toEqual([
      '接続<中> リレー 探索中 ・ 経過 3秒 リレー接続状況・詳細 (探索中) 公開リレー一覧リレーソケット情報はまだありません',
    ]);
    expect(texts(show({ stage: 'error' }), '.conn-issue-box')).toEqual(['']);
  });

  it('停滞箇所・原因・対処方法を順に出す', () => {
    const root = show({ stalledStage: '中継', stalledReason: '<原因>', advice: ['甲', '乙'] });
    expect(texts(root, '.conn-issue-box > *')).toEqual(['⚠ 停滞箇所: 中継', '<原因>', '対処方法', '甲乙']);
    expect(texts(root, '.conn-advice-list > li')).toEqual(['甲', '乙']);
  });

  it('手順は状態ごとの記号と種類で並べ、詳細があれば添える', () => {
    const visuals = [
      ['done', '✓', 'is-done'],
      ['active', '…', 'is-active'],
      ['stalled', '!', 'is-stalled'],
      ['error', '✕', 'is-error'],
      ['pending', '○', 'is-pending'],
    ] as const;
    const root = show({
      steps: visuals.map(([status], i) => ({
        id: status,
        label: `手順${i}`,
        status,
        detail: i === 0 ? '<済>' : undefined,
      })),
    });
    expect([...root.querySelectorAll('.conn-steps > li')].map((e) => e.className)).toEqual(
      visuals.map(([, , cls]) => `conn-step ${cls}`),
    );
    expect(texts(root, '.conn-steps > li')).toEqual(
      visuals.map(([, icon], i) => `${icon} 手順${i}${i === 0 ? ' <済>' : ''}`),
    );
    expect(texts(root, '.conn-steps')).toEqual(['✓ 手順0 <済> … 手順1 ! 手順2 ✕ 手順3 ○ 手順4']);
  });

  it('リレーと P2P の状態を一覧にし、相手の番号は 12 文字までにする', () => {
    const root = show({
      relaySummary: {
        total: 3,
        open: 1,
        connecting: 1,
        closed: 1,
        urls: [
          { url: 'a', state: 'open' },
          { url: 'b', state: 'connecting' },
          { url: 'c', state: 'closed' },
        ],
      },
      peerSummary: {
        peerCount: 2,
        directConnected: 1,
        iceStates: [
          { peerId: '1234567890abcdef', iceConnectionState: 'connected', connectionState: 'x', direct: true },
          { peerId: 'q', iceConnectionState: 'checking', connectionState: 'x', direct: false },
        ],
      },
    });
    expect(texts(root, 'summary')).toEqual(['リレー接続状況・詳細 (1/3)']);
    expect(texts(root, '.conn-sub-title')).toEqual(['公開リレー一覧', 'P2P 接続状態 (ICE)']);
    expect(texts(root, '.conn-relay-list')).toEqual(['a接続中b試行中c未接続', '1234567890abconnectedqchecking']);
    expect([...root.querySelectorAll('.conn-relay-badge')].map((e) => e.className)).toEqual(
      ['is-open', CONNECTING, 'is-closed', 'is-open', CONNECTING].map((c) => `conn-relay-badge ${c}`),
    );
  });

  it('詳細の開閉は利用者の操作に従って引き継ぎ、消去すると閉じた状態に戻す', () => {
    const root = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    expect(() => panel.clear()).not.toThrow();
    panel.mount(root);
    expect(root.innerHTML).toBe('');
    /**
     * 詳細の要素
     * @returns 詳細
     */
    const details = (): HTMLDetailsElement => root.querySelector('.conn-details') as HTMLDetailsElement;
    panel.update(diagnostics());
    details().open = true;
    details().dispatchEvent(new Event('toggle'));
    root.innerHTML = '';
    panel.update(diagnostics());
    expect(details().open).toBe(true);
    panel.clear();
    panel.update(diagnostics());
    expect(details().open).toBe(false);
  });
});
