# 環境描画（草・水域）・透かし窓・緊急灯火 VFX・車載ラジオ 改修仕様書

本書は、次の 6 件の不具合・改善要望に対する詳細仕様を定める。上位仕様の該当節は本書を参照する形に更新している。

| # | 要望 | 上位仕様 | 本書 |
| :--- | :--- | :--- | :--- |
| 1 | 草の描画が重い | [procedural_architecture_and_env_spec.md](./procedural_architecture_and_env_spec.md) §4.2 | §1 |
| 2 | 航空写真カメラで X-Ray（透かし窓）の画面下半分が欠ける | [topdown_25d_graphics_shadow_occlusion_spec.md](./topdown_25d_graphics_shadow_occlusion_spec.md) §2.3 | §2 |
| 3 | 水域の縁が周囲のタイルと繋がらない（Dual-Grid 方式の見直し） | [procedural_architecture_and_env_spec.md](./procedural_architecture_and_env_spec.md) §4.4 | §3 |
| 4 | 水面の表現が乏しい | 同上 | §4 |
| 5 | 回転灯の VFX が乏しい（日本の緊急車両準拠） | [vehicle_physics_spec.md](../gameplay/vehicle_physics_spec.md) §5・[topdown_25d_graphics_shadow_occlusion_spec.md](./topdown_25d_graphics_shadow_occlusion_spec.md) §6 | §5 |
| 6 | 専用 BGM (`spec.music`) 車両でラジオが鳴る | [vehicle_physics_spec.md](../gameplay/vehicle_physics_spec.md) §5 | §6 |

---

## 1. 草（シェルテクスチャ）の軽量化

### 1.1 原因

* 1 チャンク（200m 四方）の草パッチを **シェル 16 層 × 層ごとに別 `InstancedMesh`**（= 16 ドローコール・16 マテリアル）で描いていた。
* 公園ブロックは 10m 四方あたり 40〜70 パッチを散布するため、実マップ `shibuya` では 1 チャンク最大 **約 9,800 パッチ × 16 層 ≈ 15.7 万枚**の `alphaTest` 付き板ポリを重ね描きしていた（草地 1 画素あたり約 30 回のフラグメント処理。`alphaTest` の `discard` で Early-Z も効かない）。
* See-Through（§2）がワールドグループの全マテリアルの `onBeforeCompile` を上書きしていたため、草の GPU 風揺れシェーダが実ゲームでは失われていた。

### 1.2 仕様

| 項目 | 旧 | 新 |
| :--- | :--- | :--- |
| シェル層数 `GRASS_SHELL_LAYERS` | 16 | **6**（`grass_shells.png` の 16 断面から等間隔に 6 枚を参照） |
| 層の描画単位 | 層ごとに `InstancedMesh` | **全層を 1 ジオメトリへ結合し、チャンクごとに `InstancedMesh` 1 個（1 ドローコール）** |
| マテリアル | 層ごとに生成 | **全チャンクで 1 個を共有**（シェーダプログラムも 1 個） |
| 層ごとの暗化・揺れ量 | 層ごとの uniform | 頂点属性（暗化 = 頂点カラー、揺れ量 = `aShellT` 属性の $t^2$）から頂点シェーダで算出 |
| 1 チャンクの最大パッチ数 `GRASS_MAX_INSTANCES_PER_CHUNK` | 無制限 | **3,200**（超過時は決定論的に間引く） |

* **間引き（`selectGrassInstancesForBudget`）**: パッチ数 $n$ が上限 $C$ を超える場合、配列順に $n / C$ 間隔で $C$ 個を選ぶ（乱数を使わず、同じ入力から常に同じ結果）。選んだパッチの水平スケールを $\min(1.45, \sqrt{n / C})$ 倍して被覆率の低下を和らげる。
* チャンクの可視判定（`GRASS_CULL_RADIUS_METERS = 190`）は従来どおり。
* **追記**: その後さらに 4 層・1 チャンク 1,500・150m・生成数の削減へ軽量化した（[collision_dent_shadow_and_vehicle_tuning_spec.md](../gameplay/collision_dent_shadow_and_vehicle_tuning_spec.md) §4）。本節の数値はその前の段階のもの。
* 効果（`shibuya` の最大チャンク）: 板ポリ 15.7 万枚 → **1.92 万枚（約 -88%）**、ドローコール 16 → 1。草地の重ね描き面積も約 -73%（$3200 \times 6 \times 1.45^2$ 対 $9788 \times 16$）。

### 1.3 シェーダ合成の規則（See-Through との共存）

* `onBeforeCompile` を差し込む処理（草の風揺れ・水面・See-Through）は、**既存の `onBeforeCompile` を先に呼んでから自分の置換を行う（チェーン）**。`customProgramCacheKey` も既存キーと連結し、異なる置換を持つマテリアルがプログラムを誤共有しないようにする。

---

## 2. 航空写真カメラでの透かし窓（See-Through）下半分の欠け

### 2.1 原因（実ゲームで再現・計測して特定）

* 透かし窓は「自機の画面位置から半径内」かつ「**自機の頭（足元 +0.8m）より手前の深度** `gl_FragCoord.z < uPlayerDepth`」の画素を `discard` していた。
* 深度は**視線方向の距離**であり、「頭と同じ深度」の面は**視線に垂直な平面**になる。
  * 標準（真上）カメラ: 平面は水平（高さ +0.8m）。地面は常に奥なので抜けない。
  * **航空写真（15° 傾斜）カメラ: 平面が水平から 75° 傾き、自機の約 3m 南（画面下側）で地面と交わる**。そこより南の地面・道路・草・歩道も「自機より手前」と判定されて抜かれ、窓の下半分に背景色（空の色）が見えていた。
* 実ゲーム（シード 12345、自機 (198, 314)）での計測: 自機より 40〜160px 下の画素は、地面を含む全ての面が `uPlayerDepth` より手前（深度 0.9627〜0.9640 < 0.9644）となり、全て抜けていた。

### 2.2 仕様

* 透かし窓で抜く画素の条件を次の **両方を満たすもの** に変更する。
  1. 深度が自機の頭より手前: `gl_FragCoord.z < uPlayerDepth`（従来どおり）
  2. **ワールド高さが自機の頭の高さより上**: `vSeeThroughWorldY > uPlayerHeadY`（新設）
* 頂点シェーダでワールド座標の高さ（`InstancedMesh` は `instanceMatrix` 込み）を varying `vSeeThroughWorldY` で渡す。
* `SeeThroughState.headWorldY`（自機の頭のワールド高さ）を新設し、`updateSeeThroughUniforms` が `uPlayerHeadY` へ反映する。省略時は `-1e9`（= 条件 2 は常に真で従来の挙動）。
* 標準（真上）カメラでは条件 1 と条件 2 は同値のため見た目は変わらない。
* 参照実装 `shouldSeeThroughDiscard(fragDepth, fragWorldY, playerDepth, playerHeadY)` をシェーダと同じ式で公開し、テストで検証する。
* **X-Ray 透過時の建物位置視認キャップ**: 柱式橋脚・ラーメン橋脚（`viaductPillarCapVertices`）と同じ仕組みで、建物が X-Ray（See-Through）透過された際もビルの場所・輪郭が視認できるよう、各ビルのプレイヤー高さ付近（`min(topZ - 0.15, baseZ + 1.85)`）に `noSeeThrough` 属性の水平断面キャップメッシュを配置する（通常時は建物外壁の内側に隠れ、透過時のみ輪郭として表示される）。

---

## 3. 水域の縁の Dual-Grid 方式による接続

参考: [Dual-Grid Tilesets Explained](https://www.spritecook.ai/blog/dual-grid-tilesets-explained)。論理格子（10m 配置ブロック = 地表種別を持つ「ワールド格子」）と、半ブロックずらした**表示格子**を分け、表示タイルは自分の 4 隅に重なるワールドセルの種別から 16 形状のどれかを選ぶ。形状が隣接タイルの辺の中点で必ず一致するため、縁が途切れず滑らかに繋がる。

### 3.1 旧方式の欠陥

| 欠陥 | 症状 |
| :--- | :--- |
| 水面は 10m 四角の水域パッドのまま描き、Dual-Grid は境界線（カーブ・擁壁）を上に重ねるだけだった | 四角い水面の角がカーブからはみ出し、縁が「四角＋線」になる |
| Dual-Grid のマスクを**チャンク内だけ**で計算し、範囲外の隅をチャンク端のセルでクランプしていた | チャンク境界をまたぐ水域で縁の形が誤り、隣チャンクとセルが重複する |
| 全面が水（マスク 15）のセルを生成しなかった | 水面の形を Dual-Grid で表現できない |

### 3.2 仕様（ドメイン: `domain/placement/dualGridWater.ts`）

* **ワールド格子**: 全チャンクの配置ブロックの地表種別（`water` / `park` / `plaza`）を 1 枚の格子（`chunksX × 20` × `chunksY × 20`）にまとめてから表示格子を計算する。マップ外は最寄りの端セルの種別とする（マップ端まで続く水域に偽の岸を作らない）。
* **表示格子セル**: ワールドブロック中心 4 点を隅とする 10m 四方。隅のビットは `NW=1, NE=2, SW=4, SE=8`（水なら 1）。
* `dualWaterCells` には**マスク 1〜15 の全セル**を出力する（15 = 全面水）。各セルは従来の `cx, cy, size, mask, mode, zLand, zWater` に加え、
  * `zCorners: [NW, NE, SW, SE]`: 各隅（= ワールドブロック中心）の地形表面高さ（隣接セルで共有され段差が出ない）
  * `landColorHex`: 陸側の隅の地面色（公園は緑地色、広場は舗装色）
  * `mode`: 陸側の隅に公園があれば `park_curve`、無ければ `plaza_wall`
* **符号付き距離 `dualGridWaterSdf(mask, u, v)`**（$u, v \in [-1, 1]$ はセル内座標、半セル = 1、負 = 水、$[-1, 1]$ にクランプ）:

| 水の隅の数 | 形状 | 距離 |
| :--- | :--- | :--- |
| 0 | 陸 | $+1$ |
| 1（隅 $c$） | 外角（四分円） | $\lvert p - c \rvert - 1$ |
| 2（隣接） | 直線辺（中点を通る） | 水側を負とする辺の法線方向距離（例: NW+NE なら $v$） |
| 2（対角） | サドル（四分円 2 つ） | 2 つの四分円の距離の最小値 |
| 3（陸の隅 $c$） | 内角 | $1 - \lvert p - c \rvert$ |
| 4 | 全面水 | $-1$ |

* この距離は**隣接セルの共有辺上で一致する（C0 連続）**。岸線（距離 0）は必ず辺の中点を通り、辺に垂直に交わるため、直線辺・外角・内角・サドルのどの組み合わせでも縁が途切れず滑らかに繋がる。
* 護岸擁壁（`plaza_wall`）の線分 `resolveDualGridShoreSegments(mask)` も同じ形状（中点を通る直線・半径 = 半セルの四分円）から作る。

### 3.3 描画（`src/map/WaterSurfaceBuilder.ts`）

* 水域パッド（四角）は**描画に使わない**（当たり判定 `TileType.WATER` の生成にだけ使う）。
* 表示格子セル 1 個 = 四角形 1 枚とし、属性 `aCell`（セル内座標）・`aMask`（マスク）を持たせ、**フラグメントシェーダで §3.2 の距離を評価**して形を切り抜く（ポリゴン分割ではないため曲線が常に滑らか）。
  * **岸・水底レイヤー**（不透明）: 距離 < 0 は水底（深いほど暗い）、0〜0.22 は岸の帯（公園 = 湿った土、広場 = 縁石）、それより陸側は `landColorHex`。陸側の隅に属する四分区画で岸の帯より外側は、既存の公園・広場パッドに任せて `discard` する。
  * **水面レイヤー**（半透明）: 距離 > 0 を `discard`（`fwidth` で縁をアンチエイリアス）。§4 の VFX を適用する。
  * **護岸擁壁**: `plaza_wall` のセルだけ、§3.2 の線分に沿って水面から立ち上げる。
* 高さ: 各頂点 = `zCorners` + 0.04m（岸・水底）/ + 0.07m（水面）。`polygonOffset` でパッドとの Z ファイティングを防ぐ。

---

## 4. 水面 VFX

水面シェーダ（`MeshLambertMaterial` + `onBeforeCompile`。時間帯ライティングと See-Through に追従）で、共有時間 uniform（草の風と同じ `gpuWindUniform`）を使って次を合成する。

| 効果 | 内容 |
| :--- | :--- |
| 深さグラデーション | 岸からの距離（§3.2 の $-\mathrm{sdf}$）で浅瀬のターコイズ → 深場の紺へ |
| うねり | ワールド座標の 3 方向の正弦波の合成で明暗を揺らす |
| コースティクス | 浅瀬にだけ、ゆらぐ網目状の明るい筋 |
| 打ち寄せる泡 | 岸の帯（距離 0〜0.22）に、岸へ向かって進む白い泡の縞 |
| きらめき | うねりの山にだけ出る高周波のハイライト（自己発光に加算） |
| 透明度 | 岸 0.78 → 深場 0.92（水底レイヤーが透けて浅瀬が明るく見える） |

---

## 5. 緊急灯火（回転灯）VFX（日本の緊急車両準拠）

### 5.1 お手本とする実車の動作

* 日本の緊急自動車の警光灯は**赤色のみ**（青色・白色の点滅灯は使わない）。
* **回転式（反射鏡式）**: 反射鏡が回り、対向する 2 本の光束が周囲を掃く。回転数は毎分 120〜150 回程度。
* **LED 点滅式**: 左右の灯が**交互に 2 回ずつ素早く点滅（ダブルフラッシュ）**する。
* 夜間は周囲の路面・建物が赤く照らされ、光束がカメラ側を向いた瞬間に強いフレア（光の筋）が見える。

### 5.2 状態計算（`computeSirenState`）

| 項目 | 旧 | 新 |
| :--- | :--- | :--- |
| 回転式の回転数 `ROTATE_HZ` | 1.5 回/秒 | **2.2 回/秒（毎分 132 回）** |
| 点滅式の周期 | 0.8 秒・2 回点灯 | **0.6 秒周期・各半周期の頭で 2 回点灯（0〜0.07, 0.13〜0.20）。奇数番目の灯は半周期ずらし左右交互** |
| 返す値 | 色・光束角・光束表示 | 加えて **`intensity`（発光の強さ 0〜1）** |
| フレア | なし | **`computeSirenFlare(光束のワールド回転角)` = $\lvert \sin\theta \rvert^8$**（局所 ±X の光束が `rotation.y = θ` で $(\cos\theta, 0, -\sin\theta)$ を向くため、カメラ側 = 南 (+Z) に正対で 1、横向きで 0）。点滅式は点灯中 0.85 |

* 色は赤系のみ（`SIREN_ON_COLOR = 0xff1a1a`、消灯 `0x4a0b0b`、フレア時の灯体 `SIREN_HOT_COLOR = 0xff9a8a`）。停止中は `intensity = 0`。
* 描画は `src/engine/SirenVfx.ts`（`createSirenLight` / `createSirenGroundWash` / `updateSirenVfx`）。

### 5.3 描画（`SpriteStackRenderer`）

* **灯体**: 点灯中は赤、ピーク時は中心が白熱した明るい赤（`SIREN_HOT_COLOR`）。
* **光の作り方（visual_update_daytime_tokyo_spec Phase 8 レビュー 3 回目で変更）**: ヘッドライトの路面照射（同 §10.4）と同じく、光の式を減衰のテクスチャ（64×64）に焼いた**路面の加算合成の板**を主にする。宙に浮いた扇形の光束・散乱光・放射グレアの円板は描かない。式は `domain/vfx/nightLights.ts`（光の原点からの距離 $d$ [m]、原点から路面の点への向きと光束の向きの内積 $c$）
  * **回転式の光束**: $I = \text{smoothstep}(0.80, 0.97, \lvert c \rvert) \times \dfrac{1}{1 + 0.03 d^2} \times \text{smoothstep}(0.6, 1.4, d)$（対向する 2 本）。板は 1 辺 20m（半径 10m）で、光束の回転角で回す（`sirenSweepFalloff`）
  * **光束・点滅の板は灯の位置に置く**（Phase 8 レビュー 4 回目。車両自体も照らすため、路面ではなく、灯火マスク `assets_src/vehicles/**/*_lights.png` から求めた灯の位置・高さに水平に置く。灯の下の車体と周りに重なって照らす）。路面照射の板だけは路面に置く
  * **点滅式**: $I = \dfrac{1}{1 + 0.08 d^2} \times \text{smoothstep}(0.3, 0.9, d)$ の円（板の半径 6m。`sirenFlashFalloff`）。点灯の瞬間だけ表示する
  * **路面照射**: 緊急車両ごとに $I = \dfrac{1}{1 + 0.05 d^2}$ の円（板の半径 8m。`sirenWashFalloff`）を路面に置き、全灯の `intensity` の最大値で明るさを変える（不透明度 0.2。夜間・夕方は昼の 1.3 倍）
  * どの板も縁から 25% の幅で滑らかに 0 へ落とす（ヘッドライトと同じ）。光束・点滅の板の不透明度は 0.35 × `intensity` × 重なりの補正（夜間・夕方は 1.3 倍）
  * **重なりの補正（Phase 8 レビュー 5 回目）**: 1 台の車両の複数の灯の板が重なって飽和しないよう、灯の数 $n$ に対して `sirenOverlapScale(n)` $= 1/sqrt{max(1, n)}$ を掛ける。扇状のグレアの不透明度は回転式 0.55・点滅式 0.6、横長フレアの不透明度は 0.6 × フレアの強さとする
* **灯体まわり**: 中心のグレアは丸い円板（球体に見える）をやめ、**対向する 2 枚の扇状のグレア**（半径 1.2m・開き ±30°。要の明るさ 1 から弧で 0。回転式は光束と一緒に回る。Phase 8 レビュー 4 回目）にする。点滅式は白熱色（`SIREN_HOT_COLOR`）の扇状のグレア。光束がカメラ側を向くと強まる**横長のフレア（光の筋。常に画面横向きの `Sprite`）**は残す。

---

## 6. 専用 BGM 車両の車載ラジオ無効化

### 6.1 原因

* `GameApp` は専用 BGM 車両（例: 宣伝トラック `adtruck`）に乗ったとき `enterVehicleRadio` を呼ばず、HUD のラジオ表示も消していた。
* しかし `AudioEngine.updateEngine` は**乗車中なら常に `updateCarRadio` を呼び**、局番号（`stationIndex`）は前に乗った車の局のまま残るため、**ラジオ車 → 専用 BGM 車と乗り継ぐと前の車の局が流れ続けていた**。

### 6.2 仕様

* `AudioEngine` は `enterVehicleRadio` で乗車中の車両 ID（`activeVehicleId`）が設定されているときだけラジオを再生する。`activeVehicleId` が無ければ（降車後・専用 BGM 車両）ラジオのループと選局ノイズを止める。
* 判定 `isVehicleRadioAllowed(spec)`（`spec.music` が無い車両だけ許可）は従来どおり `GameApp` の乗降・選局・HUD に使う。

---

## 7. テスト

| 対象 | テスト |
| :--- | :--- |
| §1 | `tests/v3/grass_shell_budget.test.ts`: 層の結合（子 1 個・6 層）、上限での決定論的間引きとスケール補正、共有マテリアル、風 uniform |
| §1.3・§2 | `tests/see_through_aerial.test.ts`: 航空写真カメラで自機の南の地面を抜かない・手前のビルは抜く、シェーダにワールド高さ条件が入る、既存 `onBeforeCompile` とのチェーン |
| §3 | `tests/v3/dual_grid_water.test.ts`: マスク・距離の形状、共有辺での連続性（ランダム格子）、チャンク境界をまたぐ水域、全面水セル、擁壁線分の端点が辺の中点 |
| §3・§4 | 同上: 水面・岸メッシュの属性とシェーダの注入 |
| §5 | `tests/vehicle_lights.test.ts`: 回転数・左右交互ダブルフラッシュ・`intensity`・`computeSirenFlare`、路面照射とフレアの生成 |
| §6 | `tests/vehicle_radio_music.test.ts`: ラジオ車から降りて専用 BGM 車に乗ってもラジオが再生されない（`tests/milestone4_audio_hud.test.ts` のゲイン経路テストは乗車を明示） |
