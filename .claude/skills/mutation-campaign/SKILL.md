---
name: mutation-campaign
description: リポジトリ全体の npm run test:mutation を長時間バックグラウンドで回しながら、完了したグループから弱いソース（Timeout ＞ Survived）を90%超まで改善し、90%超のソースは2000行以下への分割・集約とCPU/メモリ改善を進める長期作業の手順。「mutation の改善を再開」「前回の続き」と頼まれたとき、または全体のミューテーション改善とリファクタリングをまとめて行うときに使う。
---

# ミューテーション改善キャンペーン

再開時は、最初に [references/progress.md](references/progress.md) で進捗と残作業を確認する。中断時は同じファイルを更新する。
1 スクリプト分の改善の進め方（Timeout の切り分け、`--focus-file`、同値変異の扱い）は `improve-mutation-tests` スキルに従う。ただし目標スコアは **90% 超**とする。

## 1. 状態の確認

1. `ps -eo pid,ppid,pgid,etimes,args | grep -E "mutat|vitest"` で実行中の処理を調べる。自分で起動していない処理（Codex の監査など）は止めない。
2. `.mutator/logs/test-mutation.log`・`.mutator/report/`・`.mutator/scopes/`（キャッシュ）を確認する。実行中なら二重に起動しない（同じキャッシュへの並行書き込みになる）。
3. `uptime` で負荷を見る。8 コアで load が 20 を超えると、`tsc` が数倍遅くなり、偽の Timeout も増える。

## 2. 環境の準備（新しいコンテナの場合）

1. `npm ci` → `npm run assets:data` → `npm run assets:generate`。
2. 外部音源は Git 管理外のため、無いと音声関連テストが 23 件失敗し、mutator が起動できない（終了コード 4）。`gh-pages` から足りないファイルだけ復元する（`docs/specs/github_pages_deployment.md`）:
   `git fetch --depth 1 origin gh-pages:refs/remotes/origin/gh-pages`、`git archive origin/gh-pages assets/bgm assets/sfx | tar -x -C <空の作業フォルダ>`、`cp -n` で `public/assets/` へ。その後 `assets:generate` と `assets:check` を実行する。
3. ビルドやテストで差分が出る `public/maps/v4/`・`src/game-app/game/data/*.json`・`tests/**/*.snap`（改行のみ）・`assets_manifest.csv` は、この作業のコミットに含めない。`git add` はファイルを指定して行う。
4. `core.autocrlf=true` の環境ではソースが CRLF になり、Linux で `format:check` が全件失敗する。`npm run format` で作業ツリーを LF に揃える（コミット内容は変わらない）。

## 3. 全体の実行

```sh
mkdir -p .mutator/logs
nohup setsid npm run test:mutation -- --max-workers 3 > .mutator/logs/test-mutation.log 2>&1 < /dev/null &
```

- `--max-workers` は**シャードごと**の値。既定は 2 シャードなので、3 で合計 6 になる。並行度はキャッシュキーに含まれない。
- 中断後に同じコマンドを実行すると、判定済みの変異を再利用する。
- `$!` は `setsid` の外側の PID で、本体のグループとは違う。止めるときは `ps -eo pid,pgid,args | grep mutation_group` でグループ ID と引数を確かめ、そのグループへ TERM を送る。その後、シャード（`mutator/dist/cli.js`）が残っていないかを必ず確かめる。残ったまま再起動すると二重実行になる。
- 実行中は `package.json`・`package-lock.json`・`tsconfig.json`・Vitest と mutator の設定を変えない。環境ハッシュに含まれ、キャッシュがすべて無効になる。`--include` の追加もこれに当たるため、分割で作るファイルは既存の glob に入る場所（例: `systems/*.ts`）へ置く。

### メインの作業ツリーに別作業の変更があるとき

mutation 専用の固定 worktree（detached）で実行する。`.mutator` はメインへのシンボリックリンクでよい。

- `node_modules` は**実体をコピーする**（`cp -a`、約 720MB）。リンクにすると `@mizchi/mutator-vitest/dist/setup.js` が見つからず、全テストが失敗して終了コード 4 になる。
- `package.json`・`package-lock.json`・`tsconfig.json`・`vitest.config.ts` などの設定は、改行コードまでメインと同じバイト列にする（`cmp` で確かめる）。違うと環境ハッシュが変わり、キャッシュが使えない。
- 起動後は、ドライランが終わって変異の処理に進むまで確認する。複数のグループを順に実行すると、失敗しても次へ進むため、`[campaign] failed` や終了コードも見る。

## 4. 修正は別の worktree で行う

実行中の作業ツリーを書き換えると判定が狂うため、作業用ブランチの worktree で編集する。

```sh
git worktree list            # 前回の worktree が残っていれば、それを使う
git worktree add <作業フォルダ> test50-work
ln -s <リポジトリ>/node_modules <作業フォルダ>/node_modules
cp -r public/assets <作業フォルダ>/public/assets   # .cache と game/data/*.json も同様に写す
```

`test50` への取り込み（`git merge test50-work`）は、変更したソースが実行中のグループの対象に入っていないときに行う。

## 5. 30 分ごとのサイクル

1. 完了したグループの `.mutator/report/<name>/mutation.json` を集計し、Timeout の件数、Survived の件数の順に、悪いファイルから直す。スコア 90% 以下を優先する。
2. 実行中のグループの対象外から着手する。テストの期待値は仕様や手計算から決め、対象コードの出力を写さない。変異の除外やタイムアウト延長で数字を整えない。
   自分で集計するときは、mutator の定義どおり `Killed`・`Timeout`・`RuntimeError`（再実行で確認済みの読み込み時の例外）を検出、`CompileError`・`Ignored` を対象外とする。
3. 直した変異は `--focus-file`（必要なら `--only <ID>`）で確かめる。全体の実行と同じグループを同時に動かさない。
4. 待ち時間には下のリファクタリングを進める。

## 6. リファクタリングと性能改善（スコア 90% 超のソース）

- 2000 行を超えるファイル、責務が混ざったファイルを分ける。同じドメインの処理が散っていれば集める。
- 分割の手順: 責務の境目を決める → 非公開メソッドを直接触るテストを `grep` で探す → 切り出す → import を振り分ける → 型・lint・depcruise・関連テスト → コミット。
- import の振り分けは次のスクリプトで行う（worktree の直下で実行）。`await import()` の行と、元ファイル自身の import は手で直す。
  `python3 <リポジトリ>/.claude/skills/mutation-campaign/scripts/reimport.py <元.ts> <移動先1.ts> <移動先2.ts> ...`
- 分割も集約も不要なソースは、`tdd-performance-optimization` スキルに従って CPU とメモリの両面を測ってから改善する。

## 7. 完了

作業ブランチを `test50` へ取り込み、`npm run qa` を全通過させる。push はユーザーの確認を取ってから行う。`docs/specs/` などにファイル構成の記述があれば更新する。
