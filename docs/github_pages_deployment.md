# GitHub Pages 自動デプロイメント ガイド

本ドキュメントでは、GitHub Actions を用いてフロントエンド（TypeScript / Vite）を自動テスト・ビルドし、GitHub Pages へ公開するためのワークフロー構成およびセットアップ手順を説明します。

---

## 1. ワークフローの概要

ワークフロー定義は [build-and-deploy.yml](file:///.github/workflows/build-and-deploy.yml) に配置されています。
**Build & Test (`build`)** と **Deploy (`deploy`)** の 2 つのジョブに分離されており、PR 時には品質検証とビルドのみを実行し、`main` ブランチへのプッシュ時のみ GitHub Pages へ公開します。

> [!NOTE]
> 本リポジトリのデフォルトブランチは `main` であるため、トリガーおよびデプロイ条件は `main` ブランチを対象としています。`master` 等へ変更する場合は `on.push.branches` / `on.pull_request.branches` および `deploy` ジョブの `if` 条件を合わせて更新してください。

### 各ステップの説明

#### `build` ジョブ (`ubuntu-latest`)
1. **Checkout repository (`actions/checkout@v4`)**: リポジトリのソースコードを取得します。
2. **Setup Node.js (`actions/setup-node@v4`)**: Node.js `22` をセットアップし、`cache: 'npm'` により `package-lock.json` をキーとした npm キャッシュを有効化します。
3. **Install dependencies (`npm ci`)**: ロックファイルに基づき依存パッケージをクリーンインストールします。
4. **Generate assets (`npm run assets:build`)**: `.gitignore` 対象である `public/assets/` 配下のスプライト・音声・メタデータを生成します。
5. **Typecheck (`npx tsc --noEmit`)**: TypeScript の型チェックを実行します。
6. **Run tests (`npm test`)**: Vitest (`vitest run`) による全テストスイートを実行します。
7. **Build frontend (`npm run build`)**: 型チェックおよび `vite build` を実行し、`dist/` ディレクトリへ本番ビルドを出力します。
8. **Upload GitHub Pages artifact (`actions/upload-pages-artifact@v3`)**: `dist/` の内容を GitHub Pages 用アーティファクトとしてアップロードします。

#### `deploy` ジョブ (`ubuntu-latest`)
- `needs: build` により `build` ジョブ成功後にのみ実行されます。
- `if: github.ref == 'refs/heads/main' && github.event_name == 'push'` により、`main` ブランチへの `push` 時のみ実行されます。
- `actions/deploy-pages@v4` を用いてアーティファクトを `github-pages` 環境へデプロイします。

### 権限と同時実行制御
- `permissions`: `contents: read`、`pages: write`、`id-token: write` を明示指定しています。
- `concurrency`: `group: "pages"`、`cancel-in-progress: false` を設定し、デプロイの同時実行を防止しつつ進行中デプロイの中断を防ぎます。

---

## 2. トリガーイベント

| イベント | 対象ブランチ | 実行されるジョブ | 動作 |
| :--- | :--- | :--- | :--- |
| `push` | `main` | `build` → `deploy` | アセット生成・型チェック・テスト・ビルド後、GitHub Pages へ自動デプロイ |
| `pull_request` | `main` | `build` のみ | アセット生成・型チェック・テスト・ビルドのみ実行（デプロイなし） |

---

## 3. GitHub リポジトリの設定手順

初回デプロイ前に、GitHub リポジトリ側で Pages のソースを GitHub Actions に切り替える必要があります。

1. GitHub 上で対象リポジトリを開き、**Settings** タブへ移動します。
2. 左側メニューの **Code and automation** → **Pages** を選択します。
3. **Build and deployment** セクションの **Source** で **GitHub Actions** を選択します。
4. （任意）**Settings** → **Environments** → **github-pages** からデプロイ保護ルールや許可ブランチを確認・設定します。

---

## 4. ビルド成果物の構成

`vite.config.ts` では `base: './'` および `build.outDir: 'dist'` が設定されています。
ビルド後の `dist/` ディレクトリは以下のような構成になります。

```text
dist/
├── index.html               # エントリ HTML（相対パス ./assets/... でバンドルを参照）
└── assets/
    ├── index-<hash>.js      # アプリケーション本体の JS バンドル
    ├── index-<hash>.css     # スタイルシート
    ├── bgm/                 # BGM 音声ファイル（public/assets/bgm/ からコピー）
    ├── sfx/                 # 効果音ファイル
    ├── vehicles/            # 車両スライスシート PNG
    ├── characters/          # キャラクタースライスシート PNG
    ├── items/               # アイテムスライスシート PNG
    ├── props/               # プロップスライスシート PNG
    ├── ui/                  # UI アイコン PNG
    ├── assets_atlas_meta.json
    └── credits.json
```

`base: './'` を採用しているため、GitHub Pages のプロジェクトページ（サブパス配下）でもパス解決が崩れずに動作します。また、Rapier2D はシングルスレッド版（`@dimforge/rapier2d-compat`）を使用しているため、GitHub Pages で設定できない COOP/COEP ヘッダに依存しません。

---

## 5. デプロイ URL の形式

デプロイ完了後、GitHub Actions の `deploy` ジョブ出力および **Settings → Pages** に公開 URL が表示されます。

- **個人・組織アカウントのプロジェクトサイト（通常）**:
  ```text
  https://<username-or-org>.github.io/<repository-name>/
  ```
- **ユーザー / 組織ページリポジトリ（`<username>.github.io`）**:
  ```text
  https://<username>.github.io/
  ```
- **カスタムドメイン設定時**:
  ```text
  https://<custom-domain>/
  ```

---

## 6. 手動ビルド・ローカル検証の方法

CI と同等の手順をローカル環境で検証するには、プロジェクトルートで以下を実行します。

```bash
# 1. 依存パッケージのインストール
npm ci

# 2. 静的アセットの生成（public/assets/）
npm run assets:build

# 3. 型チェックとテストの実行
npx tsc --noEmit
npm test

# 4. 本番ビルドの生成（dist/）
npm run build

# 5. 本番ビルドのローカルプレビュー確認
npm run preview
```

`npm run preview` 実行後、表示されるローカル URL（例: `http://localhost:4173/`）をブラウザで開き、ゲーム画面やアセット読み込み・WebAudio・動作に問題がないか確認してください。

---

## 7. トラブルシューティング

### 1. CI で `tests/asset_pipeline.test.ts` が失敗する / ゲーム起動時にアセットが 404 になる
- **原因**: `public/assets/` は `.gitignore` で管理対象外となっているため、`npm run assets:build` を実行しないとアセットが存在しません。
- **対処**: ワークフロー内の `Generate assets` ステップ（`npm run assets:build`）がテストおよび `npm run build` より前に実行されていることを確認してください。

### 2. `deploy` ジョブが `Resource not accessible by integration` または Pages 未有効エラーで失敗する
- **原因**: リポジトリの GitHub Pages 設定が有効化されていない、または `permissions` が不足しています。
- **対処**: **Settings → Pages → Source** が **GitHub Actions** に設定されているか確認してください。また、Organization リポジトリの場合は **Settings → Actions → General → Workflow permissions** や Pages の利用ポリシーを確認してください。

### 3. PR をマージしたのにデプロイが走らない
- **原因**: マージ先ブランチが `main` 以外であるか、`deploy` ジョブの `if` 条件と一致していません。
- **対処**: リポジトリのデフォルトブランチ名と [build-and-deploy.yml](file:///.github/workflows/build-and-deploy.yml) の `branches`・`if: github.ref == 'refs/heads/main' && github.event_name == 'push'` が一致しているか確認してください。

### 4. `npm ci` でロックファイル不整合エラーが出る
- **原因**: `package.json` の更新に対して `package-lock.json` が同期されていません。
- **対処**: ローカルで `npm install` を実行し、更新された `package-lock.json` をコミットしてください。
