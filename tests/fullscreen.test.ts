import { describe, expect, it, vi } from 'vitest';
import {
  formatFullscreenButtonLabel,
  isFullscreenActive,
  isFullscreenSupported,
  shouldShowFullscreenControl,
  shouldShowGlobalFullscreenButton,
  toggleDocumentFullscreen,
} from '../src/ui/fullscreen';

describe('全端末・全画面での全体表示（フルスクリーン）', () => {
  it('PC は Fullscreen API 対応時、スマホ等のタッチ端末は API 非対応時でも全画面ボタンを表示する', () => {
    const supportedDoc = {
      fullscreenEnabled: true,
      documentElement: { requestFullscreen: vi.fn() },
    } as unknown as Document;
    const unsupportedDoc = {
      fullscreenEnabled: false,
      documentElement: {},
    } as unknown as Document;

    expect(isFullscreenSupported(supportedDoc)).toBe(true);
    expect(isFullscreenSupported(unsupportedDoc)).toBe(false);
    expect(shouldShowFullscreenControl(true, supportedDoc)).toBe(true);
    expect(shouldShowFullscreenControl(false, supportedDoc)).toBe(true);
    expect(shouldShowFullscreenControl(true, unsupportedDoc)).toBe(true);
    expect(shouldShowFullscreenControl(false, unsupportedDoc)).toBe(false);
    expect(shouldShowFullscreenControl(true, null as unknown as Document)).toBe(false);
  });

  it('通常時は requestFullscreen を呼び、フルスクリーン中は exitFullscreen を呼ぶ', async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    const exitFullscreen = vi.fn().mockResolvedValue(undefined);
    const docState: { fullscreenElement: Element | null } = { fullscreenElement: null };
    const doc = {
      fullscreenEnabled: true,
      /**
       * フルスクリーン中の要素を返す
       * @returns フルスクリーン要素
       */
      get fullscreenElement() {
        return docState.fullscreenElement;
      },
      documentElement: { requestFullscreen },
      exitFullscreen,
    } as unknown as Document;

    expect(isFullscreenActive(doc)).toBe(false);
    const entered = await toggleDocumentFullscreen(doc);
    expect(entered).toBe(true);
    expect(requestFullscreen).toHaveBeenCalledTimes(1);

    docState.fullscreenElement = doc.documentElement;
    expect(isFullscreenActive(doc)).toBe(true);
    const exited = await toggleDocumentFullscreen(doc);
    expect(exited).toBe(false);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  });

  it('webkit プレフィックス版でも安全に動作し、拒否時は例外を投げず false を返す', async () => {
    const webkitRequestFullscreen = vi.fn().mockRejectedValue(new Error('denied'));
    const doc = {
      webkitFullscreenEnabled: true,
      webkitFullscreenElement: null,
      documentElement: { webkitRequestFullscreen },
    } as unknown as Document;

    expect(isFullscreenSupported(doc)).toBe(true);
    await expect(toggleDocumentFullscreen(doc)).resolves.toBe(false);
    expect(webkitRequestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('Fullscreen API 非対応端末（iOS Safari 等）では疑似フルスクリーンクラスで全画面切替をトグルする', async () => {
    const pseudoClass = 'is-pseudo-fullscreen';
    const doc = document.implementation.createHTMLDocument('pseudo-fs');
    const app = doc.createElement('div');
    app.id = 'app';
    doc.body.appendChild(app);

    expect(isFullscreenSupported(doc)).toBe(false);
    expect(shouldShowFullscreenControl(true, doc)).toBe(true);
    expect(isFullscreenActive(doc)).toBe(false);

    const entered = await toggleDocumentFullscreen(doc);
    expect(entered).toBe(true);
    expect(isFullscreenActive(doc)).toBe(true);
    expect(doc.documentElement.classList.contains(pseudoClass)).toBe(true);
    expect(doc.body.classList.contains(pseudoClass)).toBe(true);
    expect(app.classList.contains(pseudoClass)).toBe(true);

    const exited = await toggleDocumentFullscreen(doc);
    expect(exited).toBe(false);
    expect(isFullscreenActive(doc)).toBe(false);
    expect(doc.documentElement.classList.contains(pseudoClass)).toBe(false);
    expect(doc.body.classList.contains(pseudoClass)).toBe(false);
    expect(app.classList.contains(pseudoClass)).toBe(false);
  });

  it('ゲーム画面以外（タイトル・ロビー・ポーズ・リザルト）でも常設ボタンが表示され、試合中HUDのみ非オーバーレイ時はHUD側を優先する', () => {
    expect(shouldShowGlobalFullscreenButton(true, false, false)).toBe(true);
    expect(shouldShowGlobalFullscreenButton(true, true, true)).toBe(true);
    expect(shouldShowGlobalFullscreenButton(true, true, false)).toBe(false);
    expect(shouldShowGlobalFullscreenButton(false, false, false)).toBe(false);

    expect(formatFullscreenButtonLabel(false)).toBe('⛶ 全画面');
    expect(formatFullscreenButtonLabel(true)).toBe('✕ 全画面解除');
  });
});
