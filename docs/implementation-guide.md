# 機能別索引の利用と更新

[機能別索引](implementation/INDEX.md) は Git 管理の生成物。各ページには宣言へのリンク、変更に応じて確認する箇所、代表テストと自動抽出した候補がある。API の引数や型を詳しく調べる場合は、`npm run docs` で生成した `docs/tsdoc-md/README.md` を関数名で検索する。

## 必要な箇所だけを読む例

`npm run docs -- --find 検索語` は手元のソース・テストから索引を組み立て、該当する入口・影響先・代表テストと追加候補を最大5行分表示する。ファイルは更新しない。機能名、宣言名、パス、追加候補を含むテスト名を大文字・小文字を区別せず部分一致で検索できる。複数の語を渡すと、すべてを含む行に絞り込む。索引に一致しない語は宣言名とパスから探し、宣言の行・利用元・直接参照するテストを最大5ファイル表示する。

```sh
npm run docs -- --find isAtMissionDestination
npm run docs -- --find vehicle-mission 到着判定
npm run docs -- --find tests/game-app/game/systems/mission/mission_marker_frame.test.ts
```

目的地への到着判定を変更するときは、[車両ミッション](implementation/vehicle-mission.md) の「到着判定・マーカー」から関数名を拾う。リポジトリ直下で、定義の前後、呼び出し箇所、テストの期待値を順に確認できる。

```sh
rg -n -A 16 'function isAtMissionDestination' src/game-app/game/systems/mission/MissionMarkerFrame.ts
rg -n 'isAtMissionDestination\(' src/game-app/game/systems/mission/{VehicleMissionSystem,BusMissions,TaxiMissions,AdTruckMission}.ts
rg -n -C 2 'isAtMissionDestination\(' tests/game-app/game/systems/mission/mission_marker_frame.test.ts
npm test -- tests/game-app/game/systems/mission/mission_marker_frame.test.ts
```

タクシーだけの半径調整なら `TAXI_ARRIVAL_RADIUS_METERS` の参照先を確認する。共通の判定式を変える場合は、配送・バス・広告車の呼び出しとBotの停止位置にも範囲を広げる。

- テスト欄は代表例。変更する仕様の受け入れ条件も確認し、実装前に不足するケースを追加する。コード・テスト・設定の変更を終えたら [AGENTS.md](../AGENTS.md) に従い `npm run qa` を実行する。
- 武器・車両・ゲーム設定の原本は [assets_src](../assets_src/)。パラメータを変更したら `npm run assets:data` で `src/game-app/game/data/*.json` を再生成する。

## 登録方法

1. **単独の入口**は、関数・メソッド・クラスなどの JSDoc に機能ページのファイル名（拡張子なし）と代表テストを記載する。[ループ音停止の例](../src/game-app/engine/audio/LoopHandle.ts) のように、説明の先頭行が変更内容になる。

   ```ts
   /**
    * ループハンドル停止・解放
    * @feature audio
    * @test audio_engine_playback
    */
   ```

2. **複数の処理を辿る変更**や新しい機能分類は [機能定義](../scripts/implementation_index.json) に記載する。同じ入口の二重登録は避ける。`rows` は「変更内容」「入口」「影響先」「代表テスト」の順。影響先は、その確認が必要になる条件と合わせて書く。

   ```json
   ["到着判定", "@MissionMarkerFrame.isAtMissionDestination", "Botの停車は @BotMissionApproach.computeMissionApproach", "mission_marker_frame bot_ai_mission_approach_and_lane"]
   ```

ソースの参照は `@ファイル名.宣言名` または `@ファイル名`。同名ファイルには `@editor/main.bootEditor` のように親ディレクトリを加える。テストは `tests/` と `.test.ts` を除き、複数なら空白で区切る。ファイル名が一意ならディレクトリを省略できる。解決できない場合はエラーに表示された分類と行の指定を修正する。

## 再生成と確認

- `npm run docs` で TypeScript の宣言位置とテストを読み直し、索引と API を生成する。分類を廃止した場合は該当する旧ページを確認して削除する。変更した原本と `docs/implementation/` の差分を一緒に管理する。
- 9,000文字以上で索引のどのページからも辿れないソースがあると、`npm run docs` と `--check-index` が警告する。[機能定義](../scripts/implementation_index.json) に行を追加する。
- `npm run docs -- --check-index` はファイルを書き換えず、生成予定の索引と手元の索引を照合する。別環境から変更を取り込んだ後やレビュー時に使える。
- 自動候補は通常の Vitest 対象（`tests/stretch/` を除く）から、入口・影響先への相対パスの直接 import、再公開経由の import、文字列リテラルの動的 import を使うテストを探す。宣言指定時は同じ識別子の出現も条件にする。4件以上は別ページにまとめる。間接参照や別名を取りこぼす場合や、同名の別処理が混ざる場合がある。仕様上重要な統合テストは代表テストに指定する。
- 関数の責務やテストの期待値が変わっても、名前が同じなら検出できない。変更箇所に対応する説明と代表テストの妥当性は差分レビューで確認する。

`--find` の「参照」は、入口の宣言に対し TypeScript がプロジェクト内で解決できた利用元と行番号を最大5ファイル表示する。動的なプロパティや外部型に依存する参照は別途確認する。

[参照の多い共通部品](implementation/shared-sources.md) は、直接の利用元が20ファイル以上またはテスト候補が30ファイル以上のソースを文字数にかかわらず掲載する。件数はファイル単位で、型参照も含む。

## 宣言と参照位置の取得

以下はファイルを書き換えず、上から順に宣言名と行番号、JSDoc を含む実装、参照元のファイルと行番号を表示する。利用元は呼び出し以外の型・値の参照も含む。名前が重複するときは `systems/mission/TaxiMissions.stepTaxiMission` のようにパスを補う。

```sh
npm run --silent docs -- --outline GameSceneRuntime
npm run --silent docs -- --symbol TaxiMissions.stepTaxiMission
npm run --silent docs -- --callers isAtMissionDestination
```

`--callers GameTypes.VehicleSpec` のように共有ファイルの宣言を指定すると、型と値の参照を分けて表示し、識別子を使うテスト候補も示す。両方に使うファイルは各区分に1回ずつ数える。

[100行以上の関数とメソッド](implementation/long-functions.md) は分割を検討する際に使う。宣言開始から末尾までを集計し、内部の無名関数も別途数える。100行は調査の目安で、超過自体は QA エラーにしない。

[ソースのフォルダ構成](implementation/source-tree.md) は、索引対象の TypeScript ファイルとその親フォルダを集計する。テスト、型宣言ファイル、生成 JSON のみのフォルダは含まない。「—」は直下のファイルに対する入口・影響先の指定がないことを示す。移動後は `npm run docs` で再生成し、責務が変わった場合は [設計資料](architecture.md) も更新する。

[通常テストの逆引き](implementation/tests.md) は通常対象の全ファイルを掲載し、機能ごとに代表・候補を表示する。どの行にも登録されないファイルは未分類となる。未分類でも `--find` でテストのパスを検索できる。

`npm run docs -- --test-outline lobby_guest` で行番号付きの見出しを一覧し、`npm run docs -- --test-case lobby_guest 接続状態 ホスト` で親見出しを含む全語一致のケースを最大5件、本文付きで読む。表形式は宣言ごとに1件と数える。

[テスト用部品の利用元](implementation/test-helpers.md) から影響件数を確認し、`npm run docs -- --test-callers testMatchConfig` でファイル一覧を得る。通常テストと tests/helpers 内の相対 import・再公開をファイル単位で追い、直接利用もあるテストは直接にだけ数える。実行時に組み立てるパスや個々の関数の実行有無は判定対象外。

通常テストは対象の責務で `tests/domain`、`tests/map`、`tests/shared`、`tests/editor`、`tests/game-app`、`tests/scripts` に配置する。複数層の境界は `tests/integration`、共通部品は `tests/helpers` の責務別フォルダを使う。地形・道路のパターン検査は専用フィクスチャと同じフォルダに置く。スナップショットはテストと一緒に移動し、CI の選択パスも更新する。

### 外部スナップショットの部分参照

通常テストのスイート名から隣接する `__snapshots__` を解決する。見出しの位置はファイル内の行番号、本文の開始行は値の先頭を1とする。項目名は完全一致を優先し、部分一致は1件に絞れたときに表示する。既定は30行。

```sh
npm run docs -- --snapshot-outline procedural_mesh_snapshot
npm run docs -- --snapshot-case procedural_mesh_snapshot '足元の多角形' 1 5
npm run docs -- --snapshot-changes procedural_mesh_snapshot
```

最後のコマンドは HEAD と現在のファイルを比較し、追加・変更・削除された項目名を表示する。
