# GitHub Pages 自動デプロイメント ガイド

本ドキュメントでは、GitHub Actions を用いてフロントエンド（TypeScript / Vite）を自動テスト・ビルドし、GitHub Pages へ公開するためのワークフロー構成およびセットアップ手順を説明します。

---

## 1. ワークフローの概要

ワークフロー定義は [build-and-deploy.yml](file:///.github/workflows/build-and-deploy.yml) に配置されています。
**Build & Test (`build`)**・**Performance Audit (`audit`)**・**Deploy (`deploy`)** の 3 つのジョブに分離されており、PR 時には品質検証・ビルド・監査のみを実行し、`main` ブランチへのプッシュ時のみ GitHub Pages へ公開します。

> [!NOTE]
> 本リポジトリのデフォルトブランチは `main` であるため、トリガーおよびデプロイ条件は `main` ブランチを対象としています。`master` 等へ変更する場合は `on.push.branches` / `on.pull_request.branches` および `deploy` ジョブの `if` 条件を合わせて更新してください。

### 各ステップの説明

#### `build` ジョブ (`ubuntu-latest`)
1. **Checkout repository (`actions/checkout@v4`)**: リポジトリのソースコードを取得します。
2. **Checkout existing assets from gh-pages (`actions/checkout@v4`)**: `gh-pages` ブランチが存在する場合、`assets/` ディレクトリのみを `_gh_pages/` にチェックアウトします（初回などブランチ未作成時は `continue-on-error: true` によりスキップ）。
3. **Restore pre-placed assets from gh-pages**: `_gh_pages/assets/` が存在する場合、バンドル成果物（`index-*.js`, `index-*.css`）を除いて `public/assets/` へコピーします。
4. **Setup Node.js (`actions/setup-node@v4`)**: Node.js `22` をセットアップし、`cache: 'npm'` により `package-lock.json` をキーとした npm キャッシュを有効化します。
5. **Install dependencies (`npm ci`)**: ロックファイルに基づき依存パッケージをクリーンインストールします。
6. **Generate assets (`npm run assets:build`)**: `.gitignore` 対象である `public/assets/` 配下のスプライト・音声・メタデータを生成します。外部サイト（MusMus 等）への都度アクセスは行わず、事前配置された `.ogg` があればそのまま利用し、未配置の場合は警告を出してスキップします。
7. **Typecheck (`npx tsc --noEmit`)**: TypeScript の型チェックを実行します。
8. **Run tests (`npm test`)**: Vitest (`vitest run`) による全テストスイートを実行します。
9. **Build frontend (`npm run build`)**: 型チェックおよび `vite build` を実行し、`dist/` ディレクトリへ本番ビルドを出力します。
10. **Upload build artifact (`actions/upload-artifact@v4`)**: `dist/` の内容をワークフローアーティファクト（`github-pages-dist`）としてアップロードします。

#### `audit` ジョブ (`ubuntu-latest`)
- `build` ジョブの成果物を実ブラウザ（ランナーに入っている Chrome）で開き、起動と、連戦での資源の増減を監査します（[performance_audit.md](./performance_audit.md)）。
- 画面の写しをアーティファクト（`audit-screenshots`）に残します。
- PR では、不合格ならチェックを失敗にして知らせます。
- `main` への push では配信を止めません。`deploy` の条件に含めず、不合格でもワークフロー全体は成功とします（Cloudflare への配信が全体の成功を条件に動くため）。

#### `deploy` ジョブ (`ubuntu-latest`)
- `needs: build` により `build` ジョブ成功後にのみ実行されます。
- `if: github.ref == 'refs/heads/main' && github.event_name == 'push'` により、`main` ブランチへの `push` 時のみ実行されます。
- `actions/download-artifact@v4` で `dist/` を取得し、`peaceiris/actions-gh-pages@v4` を用いて `gh-pages` ブランチへデプロイします（初回実行時は `gh-pages` ブランチが自動作成されます）。

### 権限と同時実行制御
- `permissions`: `contents: write`（`gh-pages` ブランチへのプッシュ用）、`pages: write`、`id-token: write` を指定しています。
- `concurrency`: `group: "pages"`、`cancel-in-progress: false` を設定し、デプロイの同時実行を防止しつつ進行中デプロイの中断を防ぎます。

---

## 2. トリガーイベント

| イベント | 対象ブランチ | 実行されるジョブ | 動作 |
| :--- | :--- | :--- | :--- |
| `push` | `main` | `build` → `audit`・`deploy` | アセット生成・型チェック・テスト・ビルド後、GitHub Pages へ自動デプロイ |
| `pull_request` | `main` | `build` → `audit` | アセット生成・型チェック・テスト・ビルド・監査のみ実行（デプロイなし） |

---

## 3. GitHub リポジトリの設定手順と事前アセット配置

初回デプロイ前に、GitHub リポジトリ側で Pages のソースを `gh-pages` ブランチに設定します。

1. GitHub 上で対象リポジトリを開き、**Settings** タブへ移動します。
2. 左側メニューの **Code and automation** → **Pages** を選択します。
3. **Build and deployment** セクションの **Source** で **Deploy from a branch** を選択し、ブランチに `gh-pages`（フォルダ `/ (root)`）を指定します（初回ワークフロー実行後に `gh-pages` ブランチが作成されます）。
4. 外部音源（MusMus OGG 等）を利用する場合は、初回ワークフロー実行により `gh-pages` ブランチが作成された後、手動で `gh-pages` ブランチの `assets/bgm/` 配下に対象ファイルを配置してください。次回以降のビルドでは `gh-pages` ブランチの `assets/` が自動的に `public/assets/` へ復元され、外部サイトへアクセスせずにビルドへ組み込まれます。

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

### 1. CI で `tests/scripts/asset_pipeline.test.ts` が失敗する / ゲーム起動時にアセットが 404 になる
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
