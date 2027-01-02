import { onTestFinished, vi } from 'vitest';

/**
 * 処理名: 画面全体の処理の後片付け
 *
 * 処理概要:
 * 配線中に document へ付けた処理を記録し、テストの終わりに外す
 *
 * 実装理由:
 * テストは同じワーカーの document を共有するため、残った処理が後のテストファイルのクリックに反応してしまう
 * @param bind 配線する処理
 * @returns 配線の戻り値
 */
export function bindDuringTest<T>(bind: () => T): T {
  const added = vi.spyOn(document, 'addEventListener');
  const result = bind();
  const listeners = added.mock.calls.map(([type, listener]) => [type, listener as EventListener] as const);
  added.mockRestore();
  onTestFinished(() => {
    for (const [type, listener] of listeners) document.removeEventListener(type, listener);
  });
  return result;
}
