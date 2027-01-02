# トップダウン 2.5D ゲーム アセット調達・制作パイプライン仕様書

* **対象プロジェクト**: ブラウザベース トップダウン 2.5D アーバンアクション（正規化済み 3D 構造物モデル＋4 レイヤープロシージャル道路＋Sprite Stacking 車両・人物・アイテム＋東京・環七内側ロケーション）
* **基本原則**: 元のゲームリソースを一切使用せず、商用・公開時の権利クリアランスとビジュアル・音響の統一感を両立する
* **対象範囲**: Sprite Stacking 共通生成基盤、車両、外部 3D 構造物（建物・橋梁・沿道プロップ）正規化パイプライン（`npm run build:assets` / `asset-manifest.json`）、人物、VFX・UI、効果音（SE）、BGM・カーラジオ・環境音、ライセンス管理運用

---

## 1. 調達・制作の基本戦略

異なる入手経路の素材をそのまま混在させると、ピクセル密度（Texel Density）・スケール・ピボット・カラーパレット・音量の不揃いによって画面と演出の一貫性が崩れる。本プロジェクトでは以下のアプローチを使い分ける。

1. **車両・人物・アイテム（Sprite Stacking パイプライン）**:
   * **正投影 4 面図からの自動スライス生成（SpriteCook 方式）** および **MagicaVoxel / Blender Z スライス出力** を用い、水平スライスシート（PNG）を生成する。
2. **建物・橋梁・沿道プロップ等の 3D 構造物（外部 3D モデル正規化パイプライン）**:
   * [map_architecture_and_editor.md](./map_architecture_and_editor.md) 第 4 章・第 6 章に基づき、外部フリーアセット（Kenney City Kit Roads / Commercial、Sketchfab CC0 等）を取り込み、TypeScript 事前変換ツール（`npm run build:assets`）で **スケール（$1\text{ unit} = 1\text{m}$）・ピボット（底面中央）・正面軸（$+Z$）・基礎スカート（$3 \sim 5\text{m}$）・AABB/OBB・低解像度テクスチャ量子化** を施し、`asset-manifest.json` を出力して利用する。
   * ブループリントやマップデータは `assetId` のみを参照し、`asset-manifest.json` の描画方式（`mesh_3d` / `sprite_stack`）で制御することで、将来の全面 2D スプライトスタッキング移行にも対応可能とする。
3. **道路・地形・VFX・UI・音響のプロシージャル／統一パイプライン**:
   * 道路本体は 4 レイヤープロシージャルメッシュ（Layer 1〜3）＋正規化済み沿道プロップ（Layer 4）で生成する。VFX・UI・効果音・BGM は共通のパレット量子化・音量正規化を通す。

---

## 2. Sprite Stacking 共通アセット生成仕様（SpriteCook 方式）

建物・道路以外の全立体エンティティ（車両・人物・アイテム）は、以下の共通規格に従って水平スライスシート（PNG）を生成する。

### 2.1 正投影 4 面図（`2×2` 入力シート）規約

4 面図からスライスを自動生成する場合、入力画像は以下のレイアウトと描画ルールを厳守する。

* **配置と向き**: 1 枚の PNG を縦横 2 等分し、`[[TOP, SIDE], [FRONT, BACK]]` の順に配置する（`TOP`：上面図・下向き `+Y` を前方、`SIDE`：側面図・左向き、`FRONT`：前面図、`BACK`：背面図＝後ろから見た絵）。画像サイズは可変（幅・高さとも偶数）で、各ビューはセル内の任意の位置に置いてよい。
* **寸法の整合**: 各セルの不透明部分（α≥128）の外接矩形で切り出し、`W = TOP の幅`・`L = TOP の高さ`・`H = SIDE の高さ` とする。`FRONT`・`BACK` の幅は `W`、`SIDE` の幅は `L`、`FRONT`・`BACK` の高さは `H` と一致させる（各面の縮尺が異なる場合は取り込み時に `TOP` 基準で `SIDE` を `L × H`、`FRONT`・`BACK` を `W × H` へ最近傍リサイズする）。
* **背景**: 透過、または単色背景（外周から塗りつぶして除去する）。
* **描画制約（AI 生成・手描き共通）**:
  * **厳密な正射影（Orthographic）**: パース・カメラ傾き・アイソメトリック投影を禁止する。
  * **フラット塗り＋アンチエイリアス無効**: ソフトグラデーションや半透明アンチエイリアスを禁止し、くっきりとしたピクセル境界（単色クロマキー／透過背景）で出力する。
  * **輪郭線（Outline）の扱い**: AI 生成時に形状を安定させる目的で `bold 1 px outline and flat fills` を指定してもよいが、**スライス出力時には外周 1px 輪郭線を必ず除去（ストリップ）**する。各スライスに輪郭線を焼き込むと回転時に車体内部へ黒い斑点ノイズが発生するため、最終的な輪郭線はランタイムのオフスクリーン合成後（FBO ポストプロセス）または事前ベイク時に**スタック全体へ 1 回だけ外周抽出**する。

### 2.2 Visual-Hull カービングとカラーマッピング（`views_to_slices`）

4 面図からスライスシート（底面層 $z = 0$ 〜 最上層 $z = N - 1$）を生成するアルゴリズム仕様は以下の通り。

1. **交差判定（Carving）**: 各高さ層 $z$ において、`TOP`・`SIDE`・`FRONT`・`BACK` の 4 ビューすべてで不透明（ソリッド）と判定される座標 $(x, y, z)$ のみを実体ボクセルとして残す。
2. **上面・外周の色サンプリング**:
   * **内部色**: 各 $(x, y)$ 列の頂点・上面色は `TOP` ビューからサンプリングする。
   * **外周 `2 px` エッジ色**: 各スライスの外縁 `2 px` 部分は、面している方向に対応する `SIDE`・`FRONT`・`BACK` ビューの該当高さ行 $z$ から色をマッピングする。これにより、ドア・側面窓・ヘッドライト・テールランプ・タイヤ・服装の帯などが側面ディテールとして自然に再現される。
3. **オーバーハング・凹部の補完**:
   * 4 面図の交差だけでは表現できない凹部（ピックアップトラックの荷台、オープンカーの座席、ホイールハウス内側の奥行き等）は、出力されたスライスシートを **Aseprite / LibreSprite** で直接削り込むか、該当アセットのみ **MagicaVoxel** でモデリングして出力する。

### 2.3 出力スライスシート規格と真上見下ろし・透視投影カメラとの整合

本プロジェクトのカメラは [engine_rendering_and_sprite_stacking.md](./engine_rendering_and_sprite_stacking.md) で定義された**真上 $(x, y, z + H)$ からの垂直見下ろし・透視投影（Perspective Projection）**である。SpriteCook 原典の 2D 固定斜め俯瞰向け表現（画面縦方向の `squash = 0.75` 圧縮および画面上方向固定リフト）をそのまま使うと画面端で 3D ビル群とパース方向が食い違うため、本プロジェクトでは以下の規格で生成・描画を整合させる。

| 項目 | 仕様 |
| :--- | :--- |
| **画像レイアウト** | 左端が最下層（$z = 0$：接地タイヤ・足元）、右端が最上層（$z = N - 1$：屋根・頭頂）となる水平 1 列の PNG ストリップ。 |
| **3D 空間投影パラメータ** | ランタイムでは各スライスを縦圧縮なし（`squash = 1.0`）の水平正比クワッドとしてワールド高度 $z_{\text{world}} + i \cdot \Delta z$ に配置し、`THREE.InstancedMesh` で積層描画する。これにより画面中央では完全真上視、画面端では 3D ビル群と同一の放射状パースが自然に発生する。テクスチャ補間は `NEAREST` 固定。 |
| **中心ピボット** | 全スライスは回転中心（`floor(sliceW / 2), floor(sliceH / 2)`）に対して左右・前後対称にセンタリングする。 |
| **`TOP` 面と側面の設計バランス** | 画面中央付近では `TOP` ビューが支配的になるため、屋根・ボンネット・人物の肩や武器などの天面シルエットを明瞭に描く。同時に画面外周での放射パース時に側面が露出するため、外周 `2 px` エッジへの `SIDE / FRONT / BACK` 色マッピングと、3D ブロック高さに整合したスライス層数 $N$（高さバランス）を確保する。 |
| **UI アイコンの扱い** | ビルド時の斜め俯瞰ベイク（`squash = 0.75`, `spacing = 1.0`）は、3D パースを受けない **2D HUD / UI アイコン生成用途に限定**する。ワールド上の立体に使うと、画面端でパースが破綻するため。 |

### 2.4 ソース管理とビルドパイプライン

スプライトのソースとゲームパラメータは `assets_src/` でリソースごとに管理し、ビルドで `public/assets/`（描画用）と `src/game-app/game/data/`（ゲームパラメータ）へ出力する。`assets_src/` の 4 面図・JSON は git 管理し、`public/assets/`・`src/game-app/game/data/{vehicles,weapons,game,npc}.json` は生成物として管理外とする。

| ソース | 内容 |
| :--- | :--- |
| `assets_src/<category>/<id>/<id>_4view.png` | 2×2 正投影 4 面図（`category` は `vehicles` / `characters` / `items`）。 |
| `assets_src/<category>/<id>/<id>.json` | 任意。`sprite`（スライサー・描画枠・差分生成）・`display`（表示サイズの上書き）・`credit`（クレジット）・`spec`（車両のゲームパラメータ）。 |
| `assets_src/<category>/<id>/<id>_palette.png` | 任意。色違いを定義するカラーパレット（下記）。 |
| `assets_src/vehicles/<id>/<id>_lights.png` | 任意。車両の灯火と扉の位置のマスク（下記）。 |
| `assets_src/weapons/<id>.json` | 武器の `spec`。 |
| `assets_src/config/game.json` / `npc.json` | 爆発・プレイヤー・手配度・NPC などの全体設定（定数名をキーにした JSON）。 |

`<id>.json` の項目:

| 項目 | 既定値 | 内容 |
| :--- | :--- | :--- |
| `sprite.slicer` | `cook` | `cook`：SpriteCook 準拠（背景除去 → `TOP` 基準の寸法合わせ → 外周 1px 暗色輪郭を内側の色へ置換 → `TOP ∧ SIDE ∧ (FRONT ∨ 左右反転した BACK)` の Visual-Hull と面別着色・高さ陰影 `shade`）。`legacy`：blueprint から書き出したソース用（従来の `viewsToSlices` ＋ 基準パレット量子化。現行スライスとバイト一致）。 |
| `sprite.frame` | なし（立体の外接範囲） | 描画枠 `{ sliceW, sliceH, sliceCount, zOffset }`。立体を XY 中央・Z の `zOffset` 層目から配置する。 |
| `sprite.bakeUiIcon` / `hasOutline` | `false` | UI アイコンの事前ベイク・外周輪郭の除去（車両の黒焦げ差分は全車両で生成。破損差分は廃止）。 |
| `sprite.palette` | なし（自分の `<id>_palette.png`） | 同じカテゴリの別の ID のパレットを共用する（倒れ姿 `ped_casual_downed` が立ち姿 `ped_casual` のパレットを使うなど）。 |
| `display` | なし（絵のピクセル数） | 表示サイズの上書き `{ widthMeters?, lengthMeters?, heightMeters? }`。省略時は `1px = 0.1m`・1 スライス = 高さ 1px（人物・アイテムはカテゴリ固有の表示幅）。 |
| `credit` | Project Team / Original | 台帳 `assets_manifest.csv` と `credits.json` へ出力する作者・ライセンス・帰属表示要否・出典 URL。 |
| `spec` | — | 車両のゲームパラメータ（`VehicleSpec`。色は `"#rrggbb"`、無限大は `null`）。物理判定の寸法はここの `widthMeters` 等を使う。 |
| `spec.music` | なし（流さない） | 車両の周囲に流す BGM（宣伝トラックの宣伝曲など。下記）。 |

カラーパレット `<id>_palette.png`（色違い）:

* 1 画素 = 1 色。**縦方向に色（行）を並べ、左端の列に 4 面図で使っている元の色**、2 列目以降に色違いの色を置く。
* **列を足すと、その分だけ色違いが増える**。コード・JSON の変更は要らない（`npm run assets:generate` で反映する）。
* 色違いの列の透明画素は「元の色のまま」。パレットの行に無い色も元の色のまま。左端の列に透明・同じ色があるとエラーにする。
* 塗り替えは `legacy` では減色の後（基準パレットに無い色も使える）、`cook` では輪郭の除去の後・陰影の前に行う。立体の形・灯火・扉の位置は変わらない。
* 列 n（左端が 0）を `<id>_c<n>` として出力し（車両は黒焦げ差分も）、元のスプライトの atlas メタに列数 `paletteColumns` を書く。
* 人物の歩行の脚は全員共通の絵のため、atlas メタの `partColors` に従って合成時に塗り替える。脚の色 `#1e293b`（明）・`#0f172a`（暗）もパレットの行に入れる。手・武器は共通の絵のまま塗り替えないため、肌の色はパレットに入れない。
* 色は同期される数値 ID から決定論的に選び、全端末で同じ色にする（`src/game-app/game/ActorLook.ts`）。どの列も同じ割合で出る。
* 現在の色数: 一般市民は `ped_casual`・`ped_suit` とも 10 色（救急隊員・消防士・反社勢などは左端の列だけを使う）、軽トラ `kei_truck` は黒・白の 2 色、スーパーカー `sports` は橙・青緑の 2 色、タクシー `taxi` は橙・黄・緑の 3 色、電動キックボード `kickboard` は橙・白・黒の 3 色、商用ワンボックスバン `van` は白・銀・黒・紺の 4 色、コンパクトカー `compact` は白・赤・青・黒・ミントグリーンの 5 色、クロスオーバーSUV `crossover_suv` は銀白・黒・青・ワインレッド・深緑の 5 色、コンパクトハッチバック `hatchback` は白・銀・黒・赤・水色の 5 色、プレイヤー `player` は 6 色。
* プレイヤーの 4 面図は、部位ごとの色がすべて異なる緑を元にする（ほかの色では髪と襟などが同じ色になり、塗り分けられない）。列は左から緑・空・赤・黄・紫・橙。色はハッシュではなく色番号（`game.json` の `PLAYER_COLORS` の順）で決め、列との対応は `CharacterStackVisuals.ts` の `PLAYER_PALETTE_COLUMNS` に書く。色を増やすときは、パレットの列・`PLAYER_COLORS`・`PLAYER_PALETTE_COLUMNS` の 3 つをそろえて足す。
* タクシーの 4 面図は、使う色がいちばん多い橙（市松模様の帯）を元にする。側面の小さな点（4 画素）は、緑の車体だけ帯と違う色になるため、帯の白 `#f2f2ee` とは 1 段階違う `#f2f2ef` で描く。描き直すときも同じ色にまとめない。

**実行時の読み込みとキャッシュ**

* 画像の URL には、生成済み PNG 全体の内容から求めた版（`scripts/lib/sprite_asset_version.mjs`。ビルド時に `vite.config.ts` が埋め込む）を `?v=<版>` で付ける。内容が同じ間はブラウザのキャッシュを使い、現在時刻などの毎回変わる値は付けない。
* 読み込んだ画像と、歩行・武器を合成した絵は、試合をまたいで使い回す（`GameSceneLighting.spriteAssets`）。試合の終わりには GPU に送ったテクスチャだけを手放す（`SpriteStackAssets.releaseGpu`）。読めなかった画像は、次の試合の開始時に足りない分だけを読み直す。

車両の周囲 BGM `spec.music`:

| 項目 | 内容 |
| :--- | :--- |
| `track` | 曲の音声アセットキー `bgm/<assets_src/bgm の mp3 のファイル名（小文字）>`。mp3 は `assets:bgm` で `.ogg` へ変換し、`src/game-app/engine/audio/audioConfig.ts` の `AUDIO_ASSET_PATHS` に登録する。 |
| `when` | 流すタイミング。`always`（常時）/ `siren`（サイレン作動中）/ `driven`（運転者がいるとき）。爆発した車両は流さない。 |
| `volume` | 基礎音量（0〜1。基準距離以内の音量）。 |
| `refDistance` | 基準距離 [m]。ここまでは基礎音量のまま。 |
| `rolloff` | 減衰率。基準距離より先は `volume × ref / (ref + rolloff × (距離 − ref))` で小さくなる（大きいほど早く小さくなる）。 |
| `maxDistance` | 可聴距離 [m]。基準距離からここまで直線で絞り、ここで 0 になる（境で急に途切れない）。 |
| `randomStart` | 任意（既定 `false`）。`true` のとき、ループ再生開始時にラジオと同様に曲中のランダムな再生位置から開始する。`false` または省略時は先頭（`0` 秒）から再生する。 |

* 同じ曲を流す車両が複数あるときは、最も大きく聞こえる車両の音量・ステレオパンで 1 本だけ流す。BGM 音量の設定に従う。
* 宣伝トラック（`adtruck`）は「甘露で決まり！夢の高収入ライフ」を常時、ランダム再生位置（`randomStart: true`）で流す（`volume` 0.3・`refDistance` 16m・`rolloff` 1・`maxDistance` 60m）。
* 不正な設定（タイミング・音量の範囲・距離の大小・`randomStart` の型）は読み込み時にエラーにする。

車両の灯火マスク `<id>_lights.png`（ヘッドライト・テールライト・回転灯の範囲）:

* 4 面図と**同じ画像サイズ・同じ 2×2 配置**の画像に、灯火の範囲を塗る。座標を JSON に書く必要はない。
* 色は次の 4 種類。それ以外の色と半透明（α < 128）の画素は無視する。
  * 黄（R・G ≥ 200、B ≤ 80）: ヘッドライト
  * 赤（R ≥ 200、G・B ≤ 80）: テールライト（ブレーキランプ）
  * 青（B ≥ 200、R・G ≤ 80）: 回転灯（点滅タイプ）
  * マゼンタ（R・B ≥ 200、G ≤ 80）: 回転灯（回転タイプ）
* 塗った画素は、4 面図と同じ切り出し矩形・縮尺でビューへ写し、そのビューの視線で最初に当たる立体のボクセルを灯とする。
  * `TOP` は真上から、`FRONT` は前から、`BACK`（後ろから見た絵）は後ろから当てる。
  * `SIDE` は車体を左右対称とみなし、左右両側から当てる。
* 接している（重なる・辺や角で触れる）ボクセルは 1 灯にまとめ、その外接直方体を灯の範囲（中心と大きさ）とする。1 つの灯を複数の面に塗ってもよい。
* `TOP` だけに塗った灯は厚みが分からないため、塗った範囲のすぐ外側の屋根の高さ（中央値）を求め、灯の上面からその屋根の 1 層上までを灯の範囲とする（屋根と同じ高さなら 1 層）。描かれた灯の上に箱を積み上げない。
* マスクが無い、またはある種類の塗りが無いときは、その種類を立体から自動で求める。
  * ヘッドライト: 前面の、幅の 20%・80%、高さの 35% の位置の 3×2px。
  * テールライト: 後面の同じ位置。
  * 回転灯: 屋根の中央（幅の 35%・全長の 10%）に 2 層載せる点滅タイプ。
* 結果は atlas メタの `lights` に、`{ head, tail, siren }` の配列で出力する。
  * 各灯の値は描画枠に対する割合で、中心 `{ forward: 前 +0.5〜後 -0.5, right: 右 +0.5〜左 -0.5, up: 接地 0〜上端 1 }` と大きさ `{ length, width, height }` を持つ。
  * 回転灯には点灯パターン `pattern: 'flash' | 'rotate'` が付く。
  * ゲームはこれに表示サイズを掛けて置く（`src/game-app/engine/lighting/VehicleLights.ts`）。

車両の扉の位置（同じ `<id>_lights.png` に塗る）:

* 色は次の 2 種類。灯火の色と同じく、半透明の画素は無視する。
  * 緑（G ≥ 200、R・B ≤ 80）: 乗員用の扉（運転席・助手席・後席など）
  * シアン（G・B ≥ 200、R ≤ 80）: 乗客専用の扉（バスなど）
* 塗る面で、扉の付く側が決まる。`FRONT` は `TOP` に塗った扉の高さだけに使い、`BACK` の塗りは使わない。
  * `SIDE`: 左右両側に同じ位置の扉を置く（ふつうの車はこちら）。
  * `TOP`: 塗った側だけに置く（片側にしか無い扉）。灯火と同じく前方が下・**左が車体の右側**で、車体の端に寄せて塗る。
* 塗りの前端がヒンジ、前後の長さが扉の長さになる。
* **高さ**は、絵に描かれた扉の下端から上端までを塗って決める。
  * `SIDE` に塗った扉: 1 枚ごとの塗りの縦の範囲が、そのまま扉の下端・上端になる。
  * `TOP` に塗った扉: `TOP` には高さが無いため、`FRONT` の同じ側（**左が車体の右側**）の端へ、同じ色で縦の範囲を塗る。同じ側・同じ色の扉は同じ高さになる。
  * `TOP` に塗って `FRONT` に塗らなかった扉は、下端 0.25m・上端 0.67m とする。
* 前後に連続する塗りを 1 枚とする。**前後に並ぶ扉は 1px 以上空けて塗る**。
* 1 台につき 2〜6 枚。右側でいちばん前の緑が運転席の扉になる。枚数が範囲外、または右側に緑が無いときは `assets:data` がエラーにする。
* 結果は `assets:data` が `vehicles.json` の `doors`（先頭が運転席。1 枚ずつ `"right 2.1 0.8 0.9 2 crew"` ＝ 側・前端の前後位置 [m]・長さ [m]・下端 [m]・上端 [m]・種類。高さを塗っていない扉は下端・上端を省く）へ出力する。
* 塗りが無い車両（戦車・装甲車など、絵に扉の無いもの）は、全長から決めた左右 1 枚ずつ（高さは下端 0.25m・上端 0.67m）とする。
* 使い方（どの扉から乗り降りするか）は [player_controls.md](./player_controls.md) §5.5 を参照。

npm スクリプト:

| スクリプト | 処理 |
| :--- | :--- |
| `assets:generate` | スプライト（`assets_src/<category>/<id>/`）・人物パーツ差分・効果音・地形テクスチャ・VFX・アトラスメタ・台帳を生成（旧名 `assets:build`）。 |
| `assets:check` | `public/assets/` が現在のソースから `assets:generate` で作られたものかを確かめ、違えば変わった入力を表示して失敗する（`npm run qa` の最初に実行）。`public/assets/` は Git 管理外で、ブランチを切り替えても前の生成物が残るため。比較用のハッシュは `assets:generate` が `.cache/assets-fingerprint.json` に記録する。 |
| `assets:bgm` | `assets_src/bgm/*.mp3` を基準曲のラウドネスへ揃えて `.ogg` 化（旧名 `build:bgm`）。 |
| `assets:models` | Kenney ZIP の GLB をキット別サブディレクトリ `models/<kit>/` とテクスチャ `models/<kit>/Textures/` へ出力し `asset-manifest.json` を生成。参照されない古いモデルは削除する（旧名 `build:assets`）。 |
| `assets:data` | ゲームパラメータを `src/game-app/game/data/*.json` へ集約（`dev` / `build` / `type-check` の前とテスト開始時に自動実行）。ゲームはビルド時に import する。 |
| `assets:export-blueprints` | `scripts/blueprints/*.mjs` で描いた絵を `assets_src/<category>/<id>/` へ書き出す（`sprite` 欄のみ更新し、他の欄は保持）。 |
| `assets:all` | `generate` → `bgm` → `models` → `data` を順に実行（`bgm` は MusMus 取得済みの基準曲が必要）。 |

---

## 3. 車両アセット（Sprite Stacking スライスシート）

トップダウン視点で最も視認性が高く、日本車・タクシー・パトカー・救急車・山手線車両などロケーション固有の車種が求められる領域。

### 3.1 調達・制作ルート比較

| 入手ルート | 具体的なツール・入手先 | メリット / デメリット |
| :--- | :--- | :--- |
| **① 4 面図生成 ＋ 自動スライス変換（SpriteCook 方式・最有力）** | **SpriteCook（Sprite Stack Generator）** またはドット絵特化 AI で `2×2` 正投影 4 面図を生成し、`views_to_slices` スクリプトで水平スライス化 ＋ Aseprite で凹部・細部を仕上げ | 3D モデリング不要で日本固有車種（軽トラ、日本式タクシー・パトカー、救急車、E235 系等）を高速に試作・量産可能。側面 `2 px` エッジサンプリングによりライトや窓の表現力が高い。 |
| **② ボクセルモデルからの直接スライス出力（精密形状向け）** | **MagicaVoxel**（無料）で自作、または **Sketchfab / itch.io / Kenney** の CC0 ボクセル車両を改変し、Z 層ごとの PNG 連番を水平シートへ結合 | 深いホイールハウスや大型クレーン・トラック荷台などのオーバーハング形状を完全正確に生成可能。全車種で実寸スケールと光沢が完全一致する。 |
| **③ 既存 Sprite Stack アセットの改変** | **itch.io**（"sprite stack cars" 等）、**OpenGameArt** | プロトタイプ立ち上げが最速。アウトラインが各層に焼き込まれている素材はノイズ除去・再塗装が必要。 |

### 3.2 本番運用・量産・破損差分設計

* **段階運用**: プロトタイプ期は **itch.io の既製パック**または **SpriteCook 4 面図生成**で最速構築し、本番制作では **SpriteCook 4 面図パイプラインを主軸**、複雑形状（クレーン車・消防車・鉄道車両）を **MagicaVoxel 併用**とする。
* **基準寸法目安**: 乗用車で `24 × 43 px` × `15` スライス前後（大型トラック・バスは `18〜24` スライス）。
* **車種バリエーション量産**: セダン・バン・軽トラ・スポーツカー等のベースとなる **4 面図テンプレート（およびスライスシート）**を共有し、塗装色（タクシー配色、白黒パトカー、緊急車両）と屋根装備スライス（最上層数枚へのパトライト・行灯・キャリア追加）の差し替えのみで 15〜25 車種を量産する。
* **破損・炎上差分**: 4 面図の前後バンパー凹み差分、または生成済みスライスシートに対する側面ピクセルのランダム削り込み＋黒焦げパレット置換・タイヤ層欠損をビルドスクリプトで機械的に生成する。

---

## 4. 建物・道路・沿道プロップ 3D アセット正規化仕様（`npm run build:assets`）

※本カテゴリの構造物は [map_architecture_and_editor.md](./map_architecture_and_editor.md) 第 4 章・第 6 章に基づき、外部 3D モデルを事前変換ツール（`npm run build:assets`）で正規化して利用する（道路路面・白線・横断歩道等は 4 レイヤープロシージャルメッシュ＋地肌／標示アトラスで生成）。

### 4.1 外部 3D モデルの取り込みと正規化ルール

* **素材ソース**: `kenney.nl`（City Kit Commercial / Suburban / Roads）や `sketchfab.com`（CC0 / CC BY）等の外部フリーアセットをリポジトリ外または作業用原本領域で管理し、変換済みアセットのみを配信対象とする。
* **`npm run build:assets` の正規化処理（ハッシュベース差分ビルド対応）**:
  1. **座標・スケール正規化**: すべて $1\text{ unit} = 1\text{m}$、ピボットを底面中央、正面軸を $+Z$ へ統一。
  2. **基礎スカート自動付与**: 傾斜地形上での底面宙浮きを防ぐため、建物アセットの底面から地下方向へ $3 \sim 5\text{m}$ 伸びる基礎スカートを自動生成。
  3. **物理・簡易プレビューメタデータ計測**: AABB / OBB 寸法、占有配置ブロック数 `span: [w, h]`（$10\text{m}$ 格子単位）、代表色を計測し `asset-manifest.json` へ出力。
  4. **視覚統一・軽量化**: ジオメトリ圧縮＋テクスチャを低解像度ドット絵調（`NEAREST` フィルタ前提）および統一パレットへ最適化。
* **ランタイム／エディタ用マニフェスト（`asset-manifest.json`）**:
  * 各論理アセット ID（`assetId`）に対し、描画方式（`mesh_3d` / `sprite_stack`）、モデル/シートパス、AABB/OBB、エディタ 3D 簡易プレビュー用寸法・代表色を保持する。ライセンス台帳（`assets_manifest.csv`）とは責務を分離し、両方へ登録されていない未正規化素材の組み込みを防止する。

---

## 5. 人物アセット（軽量 Sprite Stacking ＋ モーション差分）

プレイヤー、一般市民、警官等の人物も車両と同一の 3D 透視投影パースおよび立体感を共有するため、**軽量 Sprite Stacking（6〜10 層）** で描画・生成する設計に統一する。歩行や武器構えのモーション数による量産コストを抑えるため、以下の「パーツ分割スタック」または「3D 断面自動スライス」を採用する。

### 5.1 生成・構造設計

* **① 4 面図生成 ＋ パーツ分割軽量スタック（SpriteCook 方式・推奨）**:
  * キャラクターの基準サイズを `16 × 16 px`（または `20 × 20 px`）× **8 層前後**（足元 2 層・腰/脚 2 層・胴体/腕 2 層・頭部/髪/帽子 2 層）に定義する。
  * **素体生成**: 4 面図（`TOP / SIDE / FRONT / BACK`）から `views_to_slices` で直立ベーススタックを生成する（輪郭線なし）。真上見下ろしカメラでも画面中央で人物と武器を即座に判別できるよう、`TOP` ビューの頭部・肩・構えた武器のシルエットおよび明暗陰影（肩の立体感・襟元・ベルト・袖・髪のハイライトと陰影）を明確に設計する。
  * **倒れ・スタン状態素体（`_downed`）**: 地面に大の字に手足を広げて倒れる `16 × 20 px × 4 層` の専用 4 面図スタックを生成する。足先・脚・胴体・左右に投げ出した腕と手・上向きの顔と髪の陰影を描き込み、スタン状態・死亡状態ともにアニメーションなしの静止 `_downed` スプライトとして表示する。
  * **モーション差分（脚・腕レイヤーの差し替え）**: 全身を再生成せず、**「脚部 4 層（歩行サイクル 4 パターン `walk_0..3`：直立・左脚大きく前踏み出し＆右脚後ろ蹴り出し・中間クロス・右脚大きく前踏み出し＆左脚後ろ蹴り出し）」**と**「腕・武器 2 層（素手・素手歩行腕振り `weapon_fist_w1..3`・拳銃・二丁拳銃・SMG・ショットガン・火炎放射器・ロケットランチャー）」**のみ差分スライスを用意し、描画時またはアトラス合成時に胴体・頭部スタックと組み合わせて全モーション（歩行・走行・射撃・ダウン）を構成する。歩行時は頭を前後に揺らさず**前のめりの前傾姿勢（Z軸負回転）**を取りつつ脚の動きを明瞭に見せ、同時に**体を左右へごくわずかに回転（Y軸揺れ、最大 ±0.06 rad 程度の控えめな振れ幅）**させ、素手時は歩行サイクルに同期して**両腕・手を前後に振る**。ロケットランチャー等の重火器は砲身・後端排気フレア・グリップ・両手添えの袖と手のディテールを造形し、発砲リコイル（反動引き込み）を付与する。
  * **市民バリエーション量産**: 共通の素体スライスシートに対し、ビルド時のパレットスワップ（服色・髪色・肌色）と頭部 2 層の差し替え（帽子・ヘルメット・警官帽）で数十種の NPC を自動生成する。
* **② Blender ＋ Mixamo からの Z 断面自動スライス出力（精密アニメーション向け）**:
  * **Blender**（無料）＋ **Mixamo**（無料モーションライブラリ）または **Quaternius / Kenney**（CC0 ローポリ人型モデル）を使用。
  * 真上正投影カメラのクリッピング範囲（`clip_start` / `clip_end`）を高さ方向に 8 層分ステップ移動させながらアニメーションフレームをレンダリングし、各モーションフレームの水平スライスシートを自動ベイクする。手描きゼロで滑らかな倒れ込みや特殊アクションの Sprite Stack を生成可能。

---

## 6. 沿道の小物・アイテム・VFX・UI・デカール

立体エンティティであるアイテムは車両と同じ SpriteCook 方式の Sprite Stacking パイプラインで統一し、平面エフェクト・UI のみ従来手法を用いる。

| カテゴリ | 対象例 | 推奨調達・制作手法 |
| :--- | :--- | :--- |
| **沿道の小物** | 信号機、街灯、街路樹、ガードレール、日除け、のぼり旗、カラーコーン | `src/map/` の**手続き生成メッシュ**（外部素材なし）。スプライトの静的プロップ（旧 `assets_src/props/`）は、どのマップからも使われていなかったため廃止した。 |
| **可動プロップ・ギミック** | クレーンアーム、戦車砲塔、回転看板、破壊可能バリケード | 車両と同一の**動的回転 Sprite Stacking スライスシート**として生成し、親エンティティの回転・高さに追従してリアルタイム積層描画する。 |
| **ピックアップアイテム** | 武器、弾薬箱、回復アイテム、現金束、防弾チョッキ | **6〜10 層の軽量 Sprite Stack** として 4 面図から自動生成し、フィールド上でゆっくり回転・上下浮遊させて視認性を高める。同スタックの斜め俯瞰ベイク画像をそのまま **HUD 武器アイコン**へ流用し、UI とワールドの見た目を完全一致させる。 |
| **UI・HUD** | キーガイド、体力・手配度・ミニマップ枠 | **Kenney（Game Icons / Input Prompts）**、**game-icons.net**（CC BY 3.0）、**itch.io** ピクセル UI キットを統一パレットへ減色して利用。 |
| **VFX** | 爆発、炎（`fire_plume` 8F・`fire_puff`）、煙（`smoke_plume` 4F）、火花、銃口閃光、衝撃波 | ビルドスクリプト（`scripts/vfx_textures.mjs` → `npm run assets:build`）により統一ドット絵 VFX テクスチャアトラス（`public/assets/vfx/combat_vfx_atlas.png`、`256 × 128 px`・`32 × 32 px` グリッド 8×4）をプロシージャル生成し、`NEAREST` フィルタで加算合成（`AdditiveBlending`）または通常 Alpha で描画。 |
| **デカール** | タイヤ痕、血痕、爆発の焦げ跡 | 外部調達不要。単純な白黒マスクテクスチャ数枚を自作または Canvas で動的生成し、WebGL 側で色調・透明度を制御してリングバッファ描画。 |

---

## 7. 効果音（SE）

車両走行・衝突・爆発・サイレン・都市環境音など、操作感と臨場感を支える効果音群の調達および再生設計。

### 7.1 推奨音源ソース

* **Sonniss GDC Game Audio Bundle**（ロイヤリティフリー・商用可）:
  * 毎年 GDC に合わせて無料配布される大規模プロ品質サウンドパック。車両、衝突、銃器、爆発、都市環境音を網羅するベース音源として最優先で確保する。
* **効果音ラボ**（商用可・クレジット不要）:
  * 日本のパトカー・救急車サイレン（ウー音・ピーポー音）、電車走行音・踏切音、打撃・爆発・UI 音など、東京ロケーションに必須の国内固有音を中心に調達する。
* **Freesound.org**（ライセンスを **CC0** で厳密フィルタリング）:
  * エンジンアイドリングのシームレスループ素材や特殊環境音の補完に利用する。
* **jsfxr / ChipTone / Bfxr**（シンセ生成・CC0 相当）:
  * アイテム取得音、メニュー操作音、ラジオ選局ノイズなどのレトロ UI 音を即時生成する。

### 7.1.1 Pixabay の外部 SE

* `assets_src/audio/` に置いた Pixabay の音源は `scripts/generate_audio_assets.mjs` の外部 SE 一覧に登録し、SE と同じ -12 LUFS・22050Hz・モノラル WAV へ変換する（mp3 は `ffmpeg-static` でデコードしてから正規化）。ロケット飛行音・吹き飛び悲鳴・試合開始の拍手の対応表は [shadow_sfx_and_casual_controls.md](./shadow_sfx_and_casual_controls.md) §2。
* 笑い声 `player_death_laugh_1〜4.wav` は `chieuk-laugh-like-crazy-257881.mp3` から `node scripts/split_death_laugh.mjs [番号...]` で切り出す（区間は同スクリプトの `DEATH_LAUGH_CLIPS`）。2 番は冒頭の叩く音を避け、元音源の 5.58 秒から始める。切り出し後に `assets:generate` で正規化する。

### 7.2 エンジン音のプロシージャル WAV 生成とサンプリング変調仕様

* ゲーム中はリアルタイムのエンジン波形合成を行わず、ビルドスクリプト（`scripts/generate_audio_assets.mjs` → `npm run assets:generate`）で `docs/reference/drift-33.html` 準拠の気筒点火・排気共鳴パイプ・バンドパスフィルタ合成（EV はローター高調波合成、スーパーチャージャー・ターボ・バックファイヤーは除外）により、**8 系統のシームレスループ WAV（`assets/sfx/engine_{kei,sedan,sports,supercar,emergency,truck,bike,ev}.wav`、-12 LUFS・22050Hz・モノラル）**を事前生成する。
* 無音車両（電動キックボード・セミトレーラ）は `engineSound: "silent"`（旧 `silentEngine` は廃止）、電車（`train`・`train_middle`）は `engineSound: "e231_500"` として共通の `engineSound` 定義で分類する。
* ランタイムでは Web Audio API の `AudioBufferSourceNode.playbackRate`（AT 回転数比 `rpm / refRpm`）および `BiquadFilterNode`（ローパスフィルタのカットオフ周波数）・ゲインを現在速度・AT ギア段数・変速中スロットル抜けにリアルタイム連動させ、連続的な加減速・シフトチェンジ音を再生する。

---

## 8. BGM・カーラジオ・環境音・ボイス

車両乗車時にのみ再生・選局できる複数チャンネルのカーラジオ演出を、ブラウザ配信に適したデータ容量で構築する。

* **タイトル画面 BGM（`title_theme`）**:
  * **MusMus**（フリーBGM・音楽素材 MusMus）の **「Obsidian Case File」** を使用する（利用規約に基づきゲーム内クレジットへ表記）。
* **カーラジオ採用楽曲（MusMus）**:
  * CH1〜CH3 として **MusMus** の **「キラキラ」**、**「サマータイム・アクセル」**、**「キュリオシティ」** を採用し、車両乗車時にランダム選局で再生開始（乗車中は `1`/`2`/`3` キーまたは `R` で切り替え）。
* **カーラジオ追加曲（`assets_src/bgm/*.mp3`）**:
  * CH4〜CH9 は `assets_src/bgm/` の mp3（Full Throttle・Keys to an Empty Hallway・Midnight Velocity・No Return On This Flight・Warehouse Pressure・Catch The Fire）を `assets:bgm` で基準曲と同じラウドネスの `.ogg` へ変換し、`src/game-app/engine/audio/audioConfig.ts` の `RADIO_STATIONS` と `AUDIO_ASSET_PATHS` に登録する。曲を追加したら同じ 2 か所と、クレジット用の `scripts/generate_audio_assets.mjs` の `GEMINI_BGM_ASSETS` に登録する。
* **遅延読み込み**: ラジオ曲と車両 BGM（タイトル BGM 以外の `bgm/*`）は容量が大きいため起動時には読み込まない。選局したとき（車両 BGM は聞こえる距離に入ったとき）に取得を始め、読み込むまではラジオはラジオノイズ（`sfx/radio_static` をバンドパスで絞ったループ）を流し、車両 BGM は無音とする。取得できなかった局は簡易メロディ（プロシージャル再生）にする。効果音とタイトル BGM は起動時に読み込む。
* **国内フリー BGM サイト**:
  * **DOVA-SYNDROME**、**MusMus**、**甘茶の音楽工房**、**魔王魂**、**BGMer** 等から、ラジオ局ごとのジャンル（シティポップ／シンセウェーブ、ヒップホップ、ロック、エレクトロ等）に分けて収集。
* **海外 CC0 / ロイヤリティフリー音源**:
  * **Pixabay Audio**、**FreePD**（パブリックドメイン）、**Incompetech**（CC BY）、**itch.io** インディー音楽バンドル。
* **AI 音楽生成（商用権付きプラン）**:
  * **Suno / Udio** 等の商用利用権が付与される有料プランを利用し、各ラジオ局テーマに沿った 1〜2 分のループトラックや架空 CM ジングルを制作。
* **架空ラジオ DJ・警察無線ボイス**:
  * **VOICEVOX / COEIROINK / ElevenLabs** 等で短い交通情報・無線音声を生成し、Web Audio API で**バンドパスフィルタ（300 Hz 〜 3,400 Hz）＋ 軽微なホワイトノイズ**をリアルタイム合成してラジオ・無線質感を再現する。

---

## 9. 開発フェーズ別 調達マトリクス

初期から全アセットを本番品質で揃えず、検証フェーズと本番フェーズで調達手段を切り替える。

| カテゴリ | Phase 1：プロトタイプ（コスト 0 円・最速検証） | Phase 2：本番版（東京ローカライズ・品質統一） |
| :--- | :--- | :--- |
| **車両** | itch.io 無料 Sprite Stack または 4 面図即席スライス | **SpriteCook 4 面図スライス ＋ MagicaVoxel 補完**で 15〜25 車種・破損差分を量産 |
| **建物・道路** | プロシージャル単色グリッド＋白線（3D ブロック） | プロシージャル基盤 ＋ 東京向け看板・ビル壁面モジュール追加 |
| **人物** | 単色 8 層ブロックスタックまたは無料素体 | **4 面図パーツ分割スタック ＋ Blender Z スライス**で歩行・武器・市民差分を量産 |
| **アイテム** | 4 面図自動スライスの簡易版（数種） | **SpriteCook 4 面図スライス**（動的回転） |
| **VFX・UI** | Kenney / itch.io 無料パック | 統一パレット変換済みドット VFX ＋ シェーダ演出 |
| **SE** | 効果音ラボ ＋ jsfxr | **Sonniss GDC** ＋ **効果音ラボ** ＋ ループエンジン音変調 |
| **BGM / ラジオ** | FreePD / DOVA-SYNDROME（2〜3 曲） | ジャンル別 3〜5 局（フリー音源 or 商用 AI 生成）＋ 合成ボイスジングル |

---

## 10. 統一化パイプラインと権利管理仕様

### 10.1 ビルド時自動変換パイプライン

1. **Sprite Stacking 自動前処理（`views_to_slices` ＋ 正規化）**:
   * `2×2` 正投影 4 面図から外周アウトラインを除去し、Visual-Hull 交差判定＋側面 `2 px` エッジカラーサンプリングで水平スライスシート（底面 $z = 0$ → 最上層 $z = N - 1$）を自動生成する。
   * スライス中心ピボット整列および 2D UI／HUD アイコン用途限定の斜め俯瞰事前ベイク（`squash = 0.75`, `spacing = 1.0`）をビルド時に一括生成する。ワールド空間へ配置する車両・人物のスライスシート自体は `squash = 1.0` のままアトラス化する。
2. **カラーパレット統一・アトラスパッキング（画像）**:
   * **Lospec** 等から 32〜64 色の都市向け基準パレット（または昼・夕方・夜の 3 パレット）を定義する。
   * スライスシート・建物テクスチャ・UI 素材をビルドスクリプト（Node.js `sharp` / Python Pillow＋NumPy）へ通し、**基準パレットへの量子化およびピクセル密度（Texel Density）の統一**を行った上でテクスチャアトラスへパッキングする（透過ピクセルとエッジ補間 `NEAREST` を厳守）。
3. **音量・フォーマット正規化（音声）**:
   * 収集した全音声を `ffmpeg` バッチで一括変換し、ラウドネスを正規化（目安：BGM `-18 LUFS`、SE `-12 LUFS`）する。
   * ブラウザ配信向けに **WebM（Opus）/ OGG / MP3** へエンコードする。カーラジオ用 BGM はモノラル化または 96 kbps 程度の低ビットレートに設定し、ファイルサイズ削減とラジオ音質の演出を兼ねる。

### 10.2 ライセンス台帳（`assets_manifest.csv`）運用

公開・配布時の著作権トラブルを防ぐため、リポジトリ内にライセンス台帳を必須配置し、未登録アセットのビルド組込みを CI でブロックする。また、ビルド時に同台帳からゲーム内クレジット画面用の JSON を自動生成する。

* `npm run assets:generate` が `assets_manifest.csv`（ルート直下）と `public/assets/credits.json` を出力する。使用ライブラリは手動管理の `assets/assets_manifest.csv` に登録し、`credits.json` へ合流させる。
* ゲーム内の「ライセンス・クレジット」画面は `credits.json` を読み、BGM・効果音・ライブラリ・その他の順に表示する（出典・作者・ライセンスが同じ項目は 1 件にまとめる）。読み込めないときは画面内に理由を表示する。
* 作者が `Project Team` の AI 生成リソース（`Project Team (Gemini generated)`・`Project Team (ChatGPT generated)` など）は、すべて `license_type` を `Apache-2.0`（リポジトリの `LICENSE` と同じ）、`attribution_required` を `true` とする。
* `AUDIO_ASSET_PATHS` に登録した配置済みの音声は、すべて `credits.json` に載っていなければならない。

```csv
asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes
assets/vehicles/taxi_jp_slices.png,vehicle,Self-made (SpriteCook 4-view + views_to_slices),-,Project Team,Original,false,true,15 slices 24x43px outline-stripped
assets/characters/ped_suit_slices.png,character,Self-made (4-view part stack),-,Project Team,Original,false,true,8 slices 16x16px palette-swappable
assets/props/vending_machine_slices.png,prop,Self-made (SpriteCook 4-view),-,Project Team,Original,false,true,14 slices 16x16px static instanced stack
assets/sfx/siren_jp.ogg,se,効果音ラボ,https://soundeffect-lab.info/,効果音ラボ,Free Commercial,false,true,Normalized -12 LUFS
assets/ui/icons.png,ui,Game Icons,https://game-icons.net/,Lorc et al.,CC BY 3.0,true,true,Palette quantized to city64
assets/bgm/radio_ch1_01.opus,bgm,DOVA-SYNDROME,https://dova-s.jp/,Example Composer,DOVA Free License,false,true,Mono 96kbps radio stream
assets/bgm/title_theme.ogg,bgm,MusMus,https://musmus.main.jp/,watson,MusMus Free License,true,true,Title BGM "Obsidian Case File" (normalized -18 LUFS)
```
