import { defineConfig } from '@mizchi/mutator';

/**
 * `@mizchi/mutator` 設定テンプレート
 *
 * 変更差分に対して高速にミューテーションテストを実行し、
 * テストコードのアサーション品質（Killed / Survived）を検証する。
 */
export default defineConfig({
  include: ['src/**/*.{ts,tsx,js,jsx}'],
  // 変異させる実装が無いファイル（型定義とテスト）だけを外す。テストが足りないことを理由に実装を外さない
  exclude: ['src/**/*.d.ts', 'src/**/*.test.{ts,tsx}', 'src/**/*.spec.{ts,tsx}'],
  reporters: ['text', 'json'],
  // 標準品質ゲート: 60% 未満で失敗（low: 60, high: 80）
  thresholds: {
    high: 80,
    low: 60,
    break: 60,
  },
  // 並列度: ミュータント実行セッション 2、テストワーカー合計 8（dry run を含む）。
  // ストレッチテストは vitest.config.ts の対象外のため、ワーカー 2 本に絞る必要はない。
  // 実測（24 論理 CPU、src/ui/FloatingScorePool.ts 単体・冷えた状態）: ワーカー 2 本 215s → 8 本 122s、判定は同一・Timeout 0。
  // CPU の少ない環境では `--max-workers 2` で上書きする。
  concurrency: 2,
  maxWorkers: 8,
  // ループ更新式の反転・ループ本体の削除など、無限ループになりやすい変異を実行しない。
  // 無限ループは Timeout 判定のたびに Vitest インスタンスの再起動（全モジュールの再変換）を招くため。
  // 飛ばした変異は `npx mutator skipped` で確認できる。
  skipHangs: true,
  // 計測下で長時間テストがタイムアウトしないよう、タイムアウトを延ばした mutator 専用設定を使う
  vitestConfig: 'vitest.mutator.config.ts',
});
