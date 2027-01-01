// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isFullscreenActive,
  isFullscreenSupported,
  shouldShowFullscreenControl,
  toggleDocumentFullscreen,
} from '../src/game-app/ui/fullscreen';

/** 全画面 API の代用ドキュメント */
type FakeDocument = Record<string, unknown> & { documentElement: Record<string, unknown> };

/**
 * 代用ドキュメントを Document として渡す
 * @param doc 代用ドキュメント
 * @returns Document
 */
function asDocument(doc: FakeDocument): Document {
  return doc as unknown as Document;
}

/**
 * 後から完了させられる処理を作る
 * @returns 呼び出しの記録と、完了させる関数
 */
function deferred(): { fn: ReturnType<typeof vi.fn>; resolve: () => void } {
  let resolve: () => void = vi.fn();
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { fn: vi.fn(() => promise), resolve };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('全画面の切り替え', () => {
  it('引数を省くと実際の document を使い、document が無ければ対応なしとする', async () => {
    const root = { requestFullscreen: vi.fn(() => Promise.resolve()) };
    vi.stubGlobal('document', { fullscreenEnabled: true, fullscreenElement: {}, documentElement: root });
    expect([isFullscreenSupported(), isFullscreenActive(), shouldShowFullscreenControl(false)]).toEqual([
      true,
      true,
      true,
    ]);
    vi.stubGlobal('document', { fullscreenEnabled: true, fullscreenElement: null, documentElement: root });
    expect([isFullscreenActive(), await toggleDocumentFullscreen()]).toEqual([false, true]);
    expect(root.requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' });
    vi.stubGlobal('document', undefined);
    expect([isFullscreenSupported(), isFullscreenActive(), shouldShowFullscreenControl(true)]).toEqual([
      false,
      false,
      false,
    ]);
    expect(await toggleDocumentFullscreen()).toBe(false);
  });

  it('要求の関数が無い・無効・要素が無い環境は対応なしとする', () => {
    const request = vi.fn();
    expect(isFullscreenSupported(asDocument({ fullscreenEnabled: true, documentElement: {} }))).toBe(false);
    expect(
      isFullscreenSupported(
        asDocument({ webkitFullscreenEnabled: true, documentElement: { webkitRequestFullscreen: request } }),
      ),
    ).toBe(true);
    expect(isFullscreenSupported(asDocument({ documentElement: { requestFullscreen: request } }))).toBe(false);
    expect(isFullscreenSupported({ fullscreenEnabled: true, documentElement: null } as unknown as Document)).toBe(
      false,
    );
  });

  it.each([
    ['標準', { fullscreenEnabled: true, fullscreenElement: {} }, 'exitFullscreen', 'requestFullscreen'],
    [
      'webkit',
      { webkitFullscreenEnabled: true, webkitFullscreenElement: {} },
      'webkitExitFullscreen',
      'webkitRequestFullscreen',
    ],
  ])('%s の API は開始も解除も完了を待ち、失敗したら false を返す', async (_name, state, exitName, requestName) => {
    for (const [active, name] of [
      [true, exitName],
      [false, requestName],
    ] as const) {
      const wait = deferred();
      const doc: FakeDocument = {
        ...(active ? state : { fullscreenEnabled: true }),
        documentElement: { [requestName]: vi.fn() },
      };
      const target = active ? doc : doc.documentElement;
      target[name] = wait.fn;
      const done = vi.fn();
      const result = toggleDocumentFullscreen(asDocument(doc)).then((v) => {
        done();
        return v;
      });
      await new Promise((r) => setTimeout(r, 0));
      expect([wait.fn.mock.calls.length, done.mock.calls.length]).toEqual([1, 0]);
      wait.resolve();
      expect(await result).toBe(!active);
      target[name] = vi.fn(() => Promise.reject(new Error('拒否')));
      expect(await toggleDocumentFullscreen(asDocument(doc))).toBe(false);
    }
  });

  it('解除の関数が無くても失敗にしない', async () => {
    const doc = { fullscreenEnabled: true, fullscreenElement: {}, documentElement: { requestFullscreen: vi.fn() } };
    expect(await toggleDocumentFullscreen(asDocument(doc))).toBe(false);
    expect(doc.documentElement.requestFullscreen).not.toHaveBeenCalled();
  });
});
