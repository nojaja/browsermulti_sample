# テスト専用マップ（assets/map/v3_test）

テストは本番マップ（`assets/map/v3`）を読まず、ここに固定したマップを使う。
本番マップは編集されるため、テストが編集に引きずられないようにする。

| ファイル | マップ ID | 用途 | 元にしたマップ |
| --- | --- | --- | --- |
| `shibuya_test.json` | `shibuya` | 一般の機能テスト（`WorldState` の既定マップ） | 編集前の shibuya |
| `rail_test.json` | `rail_test` | 鉄道（環状線・駅の4段階ゾーン・トンネル遮断） | test_layers |
| `terrain_test.json` | `terrain_test` | 段差・立体インフラ・道路種別・橋脚・抜け道・マップ検証 | test_layers |
| `biome_test.json` | `biome_test` | 複数バイオーム（バイオーム名の通知） | tokyo |
| `lanes_test.json` | `lanes_test` | 片側1〜3車線の道路と交差点での車線走行 | tokyo |
| `ramp_test.json` | `ramp_test` | 取付道路（`ramp`）と地上交差点・10〜30m 高架の接続（shinjuku の取付道路の破綻の再現） | 新規作成（shinjuku の該当箇所を再現） |
| `slope_stream_test.json` | `slope_stream_test` | 標高が変わる車道（8% の坂）と、読み込み範囲の境界をまたぐ坂（タイヤ痕・設置物が路面から浮く不具合の再現） | 新規作成（akihabara の坂を再現） |
| `perf_test.json` | `perf_test` | 性能測定（`tests/stretch`）の定点観測 | 編集前の shibuya |
| `perf_culling_test.json` | `perf_culling_test` | 性能測定の定点観測（5×5 チャンクのカリング） | shinjuku |

* 読み込みは `tests/helpers/testMaps.ts`（`readTestMapProject` / `testMapPath` と各マップ ID の定数）。
  `tests/setup/registerTestMaps.ts` が各テストファイルの前に全マップを登録するので、`WorldState` / `generateCityMap` にマップ ID を渡せばここのマップが使われる。
* マップの乱数の種と環状鉄道の有無は、マップファイルの `spec`（`seed` / `hasCircularTrain`）から読む。
* 機能テストで新しい要素が要るときは、機能ごとにファイルを分けて追加し、上の表と `TEST_MAP_FILES` に登録する。
* 性能測定用のマップ（`perf_*`）は計測値を比べ続けるために変更しない。変えるときは新しいファイルにする。
