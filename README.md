# browsermulti_sample

[機能別の実装・テスト索引](docs/implementation/INDEX.md) で、変更したい機能から実装とテストを探せます。[更新手順](docs/implementation-guide.md) に従い、`npm run docs` で API リファレンスと索引を再生成できます。 フォルダから関連機能を探す場合は[ソース構成](docs/implementation/source-tree.md)を参照してください。

## ゲームのミューテーションテスト

`src/game-app/game` 配下を分割して実行できます。必要な範囲のコマンドを選んでください。

| 対象                                     | コマンド                                     |
| ---------------------------------------- | -------------------------------------------- |
| `src/game-app/game` 直下                 | `npm run test:mutation:game:root`            |
| `src/game-app/game/config` 配下          | `npm run test:mutation:game:config`          |
| `src/game-app/game/rules` 配下           | `npm run test:mutation:game:rules`           |
| `src/game-app/game/npc/*.ts` | `npm run test:mutation:game:npc:root` |
| `src/game-app/game/npc/pedestrian/**/*.ts` | `npm run test:mutation:game:npc:pedestrian` |
| `src/game-app/game/npc/police/**/*.ts` | `npm run test:mutation:game:npc:police` |
| `src/game-app/game/npc/traffic/**/*.ts` | `npm run test:mutation:game:npc:traffic` |
| `src/game-app/game/systems/bot/**/*.ts` | `npm run test:mutation:game:systems:bot` |
| `src/game-app/game/systems/collision/**/*.ts` | `npm run test:mutation:game:systems:collision` |
| `src/game-app/game/systems/combat/**/*.ts` | `npm run test:mutation:game:systems:combat` |
| `src/game-app/game/systems/mission/**/*.ts` | `npm run test:mutation:game:systems:mission` |
| `src/game-app/game/systems/player/**/*.ts` | `npm run test:mutation:game:systems:player` |
| `src/game-app/game/systems/tutorial/**/*.ts` | `npm run test:mutation:game:systems:tutorial` |
| `src/game-app/game/systems/vehicle/**/*.ts` | `npm run test:mutation:game:systems:vehicle` |

レポートの保存先はコマンドごとに異なります。たとえば `npc:traffic` の HTML と JSON は `.mutator/report/game-npc-traffic/` に保存されます。全体を一括実行する場合は `npm run test:mutation:game` を使います。

1 ファイルだけ実行する場合は、`--include` にファイルパスを、`--name` にレポートのフォルダ名を指定します。

```sh
node scripts/mutation_parallel.mjs --name game-world-state -- --include "src/game-app/game/WorldState.ts" --threshold-break 0 --reporter text --reporter html --reporter json
```

戦闘・車両システムの結果を再検証するときは、`--focus-file` でファイル単位に分割できます。同じ対象範囲とシャード数のキャッシュを利用し、結果を全体レポートの `focused/<ソースパス>/` に保存します。さらに絞る場合は `--only <ID>` を必要な数だけ付けます。

```sh
npm run test:mutation:game:systems:combat -- --focus-file src/game-app/game/systems/combat/DamageAndCrimeResolver.ts
npm run test:mutation:game:systems:vehicle -- --focus-file src/game-app/game/systems/vehicle/TrainRailController.ts
```

## ドメイン・エディタ・共通描画のミューテーションテスト

`src/domain` 全体を一括実行する場合は `npm run test:mutation:domain` を使います。

| 対象                                                                                       | コマンド                                    |
| ------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `src/domain` 直下と `geo`・`map`・`math`・`plateau`・`props`・`schema`・`terrain`・`water` | `npm run test:mutation:domain:basics`       |
| `src/domain/rail` 配下                                                                     | `npm run test:mutation:domain:rail`         |
| `src/domain/road` 直下                                                                     | `npm run test:mutation:domain:road`         |
| `src/domain/road/network` 配下                                                             | `npm run test:mutation:domain:road-network` |
| `src/domain/placement` 直下                                                                | `npm run test:mutation:domain:placement`    |
| `src/domain/placement/structures` 配下                                                     | `npm run test:mutation:domain:structures`   |
| `src/domain/vfx` 配下                                                                      | `npm run test:mutation:domain:vfx`          |
| `src/editor` 配下                                                                          | `npm run test:mutation:editor`              |
| `src/shared` 配下                                                                          | `npm run test:mutation:shared`              |

## マップのミューテーションテスト

変更箇所に対応するコマンドを選んで実行できます。全体を一括実行する場合は `npm run test:mutation:map` を使います。

| 対象                                                                                                                                          | コマンド                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `src/map/compiler/` 配下                                                                                                                      | `npm run test:mutation:map:compiler`             |
| `MapCompiler.ts`、`MapData.ts`、`MapSpecs.ts`、`MapTypes.ts`                                                                                  | `npm run test:mutation:map:data`                 |
| `MapLinter.ts`                                                                                                                                | `npm run test:mutation:map:linter`               |
| `MapTopology.ts`                                                                                                                              | `npm run test:mutation:map:topology-layout`      |
| `V3RuntimeBridge.ts`                                                                                                                          | `npm run test:mutation:map:runtime-bridge`       |
| `src/map/buildings/**/*.ts` | `npm run test:mutation:map:buildings` |
| `src/map/environment/**/*.ts` | `npm run test:mutation:map:environment` |
| `src/map/geometry/**/*.ts` | `npm run test:mutation:map:geometry` |
| `src/map/lighting/**/*.ts` | `npm run test:mutation:map:lighting` |
| `src/map/preview/**/*.ts` | `npm run test:mutation:map:preview` |
| `src/map/roads/**/*.ts` | `npm run test:mutation:map:roads` |
| `src/map/runtime/**/*.ts` | `npm run test:mutation:map:runtime` |
| `src/map/scene/**/*.ts` と `V3SceneBuilder.ts` | `npm run test:mutation:map:scene` |
| `src/map/shaders/**/*.ts` | `npm run test:mutation:map:shaders` |
| `src/map/storage/**/*.ts` | `npm run test:mutation:map:storage` |
| `src/map/surfaces/**/*.ts` | `npm run test:mutation:map:surfaces` |

HTML・JSON レポートとシャードのログは、コマンド別に `.mutator/report/map-<名前>/` に保存されます。たとえば `compiler` の保存先は `.mutator/report/map-compiler/` です。新しく `src/map/` 直下にファイルを追加するときは、対応するコマンドの `--include` とこの表も更新してください。

調査用の一時テストは `tests/zz_<名前>.test.ts` という名前で作成してください。この名前のテストはミューテーションテストの対象外になるため、実行中に作成・削除しても影響しません（それ以外のテストを実行中に削除すると、ENOENT で異常終了します）。

再実行するときは、キャッシュを活用するために同じコマンド・シャード数を使い、`.mutator/scopes/` を保持してください。通常は `--full-dry-run` を指定する必要はありません。mutator のキャッシュは対象範囲とシャードごとに作成されます。`package.json` などを変更すると以前のキャッシュが無効になるため、分割コマンドの初回実行では新しいキャッシュが作成されます。
