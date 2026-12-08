# 道路ジオメトリ・交差点生成 詳細仕様書

* **上位仕様**: [map_architecture_and_editor_spec.md](./map_architecture_and_editor_spec.md) §3.2〜§3.3、§5.1（グラフ層）
* **関連**: [terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md)（標高上の高さ・地形密着・崖のスロープ化。本仕様は平面形状を定める）、[map_e2e_test_and_edge_cases.md](./map_e2e_test_and_edge_cases.md)（EC-RD 系）、比較用フィクスチャと計測 `tests/road_patterns/`、計測・撮影結果 `docs/artifacts/road_patterns/`
* **参考実装**: codevember-2026/04（`net.ts` の `offset` / `fillet` / `junctionTrim` / `trim`、`geo.ts` の口元ハル舗装）
* **実装（単一ソース）**: `domain/road/`（`centerline.ts` / `roadLayout.ts` / `roadNetwork.ts` / `graphNormalize.ts` / `profiles.ts`）

---

## 1. 目的と適用範囲

エディタで設定した道路グラフ（ノード・エッジ）から、曲線・折れ線・交差点のどれでも破綻しない 4 レイヤー道路メッシュを生成する。ここでいう破綻は、セグメント継ぎ目の隙間や重なり、交差点を貫通する区画線、他道路の車道上に載る歩道、交差点内に入り込む横断歩道を指す。

本仕様は以下に適用する。
* `buildRoadNetworkGeometry`（2D 編集の 3D 簡易プレビュー、実ゲームプレビュー、ゲーム本体、`lint:map`）
* 道路占有判定（建物配置除外 `isWorldPointBlockedByGraph`）と沿道自動オブジェクト配置（`resolveWorldObjects`）。これらは見た目の道路と同じ中心線（§2）を使う。
* エディタのエッジ作成時のグラフ正規化（§7）

座標系は $x$ が東、$y$ が南（メートル）。ノードを出ていく方向を枝（アーム）の向き $\mathbf{d}$ とし、$\mathbf{n} = (-d_y, d_x)$ を「+側」（エッジの from→to 向きでは `sidewalkLeft` 側）とする。

## 2. 中心線（単一ソース）

`evaluateEdgeCenterline(edge, from, to)` がエッジ中心線のポリラインを返す。道路メッシュ・占有判定・ランタイム変換は、すべてこの関数（またはこれを基にした §4 のレイアウト）を使う。

| 形状 | 規則 |
|---|---|
| `spline`（制御点 1 点） | `controlPoints[0]` を制御点とする 2 次ベジェ。分割数は「弧長 2m 以下」かつ「接線変化 5° 以下」を満たす最小値（下限 8、上限 256）。始点・終点はノード座標と完全一致させる |
| `spline`（制御点 2 点以上） | 始点・制御点列・終点に対し、隣接制御点の中点をアンカーとし各制御点を 2 次ベジェ制御点とする $C^1$ 連続の区分的 2 次ベジェスプライン。各区間を上記と同様に適応分割する |
| `line`（制御点あり） | ノード→制御点列→ノードの折れ線。各折れ点を半径 $R_{\text{fillet}} = \max(7, h + 1)$ m（$h$ は車道半幅）の 2 次ベジェで丸める。丸めの半径は隣接区間長の 1/2 を上限とする |
| `line`（制御点なし） | 2 点の直線 |

メッシュ生成時は中心線を 6m 以下の間隔に細分化する。高さは中心線の点ごとには決めない。生成した三角形を地形メッシュの三角形で切り分け、地形に密着させる（[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §6）。

## 3. 帯（リボン）生成 — 曲線の破綻防止

1. 車道・歩道・路肩線・区画線は、中心線を左右へオフセットした 2 本の境界線の間を四角形列で埋める**連続した帯**として生成する。区間ごとに独立した矩形を敷く方式は廃止する。
2. オフセットは前後区間の法線を平均したマイター結合とし、倍率は 2 倍で頭打ちにする（尖りの抑制）。
3. 曲率半径が帯の幅より小さいカーブ内側では、境界線が逆走した点（前の点からの移動ベクトルが中心線の進行方向と逆向き）を直前の点に留めて折り返しを防ぐ。このようなカーブには従来どおり `SHARP_CURVE` 警告を出す。
4. 破線（車線境界 3m 塗り / 3m 空白）はオフセット後の線に沿って弧長で切り出す。車線境界の位置は車線の定義（[npc_vehicle_ai_spec.md](../gameplay/npc_vehicle_ai_spec.md) §7.1、`domain/road/roadLanes.ts`）と同じとし、片側 2 車線は $h/2$、6 車線（`R4_6L_MED`）は路肩実線と分離帯の実線の間を 3 等分した 2 本とする。
5. 各層の高さ（地形またはエッジ標高からのオフセット）は現行を維持する。地上の層は地形メッシュに密着させ、どの位置でも地形からこのオフセットだけ上にする（[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §6.2）。

| 層 | 高さ | 備考 |
|---|---|---|
| 車道（帯・交差点舗装） | +0.05m | 帯と交差点舗装は重ならない（§5）ので同じ高さでよい。歩道・周辺タイルより低い |
| 歩道（帯・交差点隅） | +0.12m | 縁石段差を表現するため車道より +0.07m 高く、広場・公園タイルと同高度に揃える。他道路の車道上に出ないよう §5 で切り取る |
| 区画線 | +0.15m | |
| デカール（横断歩道・停止線） | +0.17m（地形密着メッシュで付与） | |

## 4. 道路レイアウト（`resolveRoadLayout`）

ノードごとに接続エッジを「枝」として集め、以下の順で処理する。

### 4.1 ノード種別

| 種別 | 条件 | 交差点舗装 | 横断歩道・停止線 | 信号 |
|---|---|---|---|---|
| `dead_end` | 度数 1 | なし（帯の端をそのまま終端とする） | なし | なし |
| `waypoint` | 度数 2 かつノード ID に `_wp_` を含む（v2 変換由来の経由点） | あり（屈曲の外角・内角を丸める） | なし | なし |
| `none` | `override: 'none'`（道路間の接続や分岐点） | あり（最小トリムで滑らかに接続・分岐） | なし | なし |
| `pedestrian_crossing` | 度数 2（`waypoint` 以外） | あり | 直進ならノード中心に横断歩道 1 本、屈曲なら各枝の口元に横断歩道（停止線は各枝。§5） | 各枝の口元に歩行者用信号プロップ |
| `junction` | 度数 3 以上 | あり | 各枝の口元に横断歩道・停止線 | 信号交差点（§4.1.1）のとき各枝の口元に信号機プロップ |

* `override: 'no_crosswalk'` のノードは横断歩道・停止線・歩行者用信号を出さず、通常歩行中の NPC 歩行者は車道を横断せず歩道沿いに曲がる。
* `override: 'scramble'` のノードは、従来どおりノード中心にスクランブル表示を追加する。
  * スクランブル表示は、ノード中心で直交する 2 本の斜めの横断歩道（縞の長さ 2.6m = 帯の幅）。実際のスクランブル交差点と同じく**中心は塗らない**: 2 本の帯が重なる中央の正方形と、その周り 0.25m の余白には縞を置かず、各帯は中心をはさんで両側に同じ本数の縞を並べる（`decalQuads`）
* 歩行者用信号プロップの `assetId` は `traffic-light-object-vertical`、車両用信号機は `traffic_light_standard` とする。

#### 4.1.1 信号交差点のプロシージャル判定

信号機は配置物（エディタ `object` レイヤー）から廃止し、交差点のプロシージャル生成ロジックとして生成する（`domain/road/trafficSignals.ts`）。

* `isSignalizedJunction(node, layoutNode, edgeMap)`: 次をすべて満たすとき信号交差点とする。
  * レイアウト種別が `junction` で、車道（`kind === 'road'`）の枝が 3 本以上
  * 車道の枝がすべて地上（`ground` / `custom`）。高架（`viaduct`）・取付道路（`ramp`）を含む交差点は信号を置かない
  * `override !== 'roundabout'`
  * `hasTrafficLight !== false`（未指定は自動で信号あり。`false` で個別に信号なしへ上書き）
* `collectTrafficSignalJunctions(nodes, edges)`: 信号交差点ごとに `{ nodeId, x, y, radius, phaseOffsetSec, isScramble }` を返す。`radius` は口元までの最大距離 + 6m（最小 14m）、`phaseOffsetSec` はノード配列順 $i$ に対し $(i \bmod 2) \times 6$ 秒（サイクル 12 秒の半周期ずらし）。
* 同じ判定を、道路メッシュの信号機プロップ（`layer4PropPlacements`）、ランタイムの信号制御ゾーン（`trafficLightZones`）、NPC 車線ネットワークのノード信号フラグ（`LaneNetwork.nodes[].hasTrafficLight`）の 3 か所で共有する。
* 信号機プロップ（`layer4PropPlacements`）は実ゲーム・3D 簡易プレビューのシーン（`buildPreviewSceneDescriptor` の `modelInstances`）へアセットマニフェスト経由で配置する。

### 4.2 枝の向き

枝の向きは**中心線の最初の区間（ノードでの実接線）**から求める。ノード間の弦方向は使わない。こうすることで、スプライン枝の口元が曲線の向きと一致する。

### 4.3 浅い角度の交差点：細い側を L 字に曲げて接続する

度数 3 以上のノードで、隣り合う 2 枝の角度が $\theta_{\text{shallow}} = 60^\circ$ 未満の組がある場合（座標丸め等の入力誤差として $0.5^\circ$ を許容し、$59.5^\circ$ 未満で判定する）、次の手順で一方の枝を曲げる。

1. **曲げる枝の選択**（上から順に比べ、差がついた時点で決定）
   1. 車線数が少ない枝（`R1_1L`=1、`R1_2L`=2、`R2_4L`=4、`R3_4L_MED`=4、`R4_6L_MED`=6）
   2. 車道幅が狭い枝
   3. 他のどれかの枝と直進関係（$180^\circ \pm 20^\circ$）にない枝（直進する本線は曲げない）
   4. エッジ ID が辞書順で後の枝
2. **曲げる向き $\mathbf{u}$**: 相手枝（曲げない側）から $90^\circ$ の方向のうち、曲げる枝の側。その結果、反対側の隣接枝との角度が $60^\circ$ 未満になる場合は、相手枝と反対側隣接枝の間の二等分方向を使う。それでも $60^\circ$ を確保できない場合は曲げない。
3. **形状**: ノード $N$ から $\mathbf{u}$ 方向へ $L_1$ 進んだ点 $K$ で折れ、元の中心線上で $N$ から弧長 $S$ の点 $Q$ に合流し、その先は元の中心線をたどる折れ線 $[N, K, Q, \dots]$ を作る。そのうえで $K$・$Q$ を §2 の規則で丸める。
   * $L_1 = \min(w_p + 10,\ 0.35\,\ell)$（$w_p$ は相手枝の車道半幅＋歩道幅、$\ell$ はエッジ長）
   * $S = \min\left(\max\left(\dfrac{L_1}{\sin\varphi},\ \dfrac{w_p + w_b + 2}{\sin\varphi},\ 1.5\,L_1\right),\ 0.85\,\ell\right)$（$\varphi$ は元の交差角、$w_b$ は曲げる枝の車道半幅＋歩道幅）。第 2 項は、合流後の区間が相手枝の歩道に重ならないための条件である。
   * エッジ長が 40m 未満の場合は曲げない。
4. 曲げは**ジオメトリのみ**に適用し、マップデータ（ノード・エッジ）は変更しない。曲げた枝には警告 `SHALLOW_ARM_BENT` を出す。
5. 元データの交差角が $30^\circ$ 未満の場合は、曲げの有無にかかわらず `ACUTE_INTERSECTION` 警告を出す（データ品質の警告として維持する）。

### 4.4 トリム距離（口元の位置）

度数 2 以上のノードでは、各枝を口元 $M_i$（中心線上でノードから弧長 $t_i$ の点）まで後退させる。枝は角度の昇順に並べ、隣り合う組 $(i, j)$（$j$ は $i$ の次、角度差 $\theta \in (0, 2\pi]$）ごとに次を課す。$h$ は車道半幅、$w = h + $ 互いに向き合う側の歩道幅である。

* $\theta < \pi$（凸の隅）のとき
  * $t_i \ge \dfrac{h_j + h_i\cos\theta}{\sin\theta} + R_c$、$t_j \ge \dfrac{h_i + h_j\cos\theta}{\sin\theta} + R_c$（縁石線の交点から縁石の角丸半径 $R_c = 5$m 分）
  * $t_i \ge \dfrac{w_j + w_i\cos\theta}{\sin\theta} + 0.5$、$t_j$ も同様（歩道外縁同士が重ならない）
* $\theta \ge \pi$（直進側・外角）: 制約なし
* 全枝: $t_i \ge 2$m（$T_{\min}$）、かつ $t_i \le \min(35\text{m},\ 0.45\,\ell)$

### 4.5 交差点舗装と隅の歩道

* 口元の左右角は $A_i = M_i + h_i\mathbf{n}_i$（+側）、$B_i = M_i - h_i\mathbf{n}_i$（−側）とする。$\mathbf{n}_i$ は口元での中心線接線から求める。
* 隣り合う組 $(i, j)$ の隅は、$A_i$ から $B_j$ への**縁石曲線**でつなぐ。曲線は 2 次ベジェで、制御点 $P$ は「$A_i$ を通る枝 $i$ の縁石線」と「$B_j$ を通る枝 $j$ の縁石線」の交点とする。次の場合は直線で結ぶ。
  * 2 本の縁石線が平行に近い（直進側）
  * $P$ がどちらかの口元より外側（ノードから遠い側）にある
  * $\theta \ge \pi$ で、$P$ がノードから $\max(t_i, t_j) + 2\max(h_i, h_j)$ より遠い
* 交差点の車道舗装は、閉多角形 $B_0, A_0, (\text{隅曲線}), B_1, A_1, \dots$ を耳刈り法で三角形分割した 1 枚のメッシュとする（出力 `intersectionCores` の多角形と一致する）。地上の交差点では、さらに地形メッシュの三角形で切り分けて内部にも頂点を持たせ、坂・突起・丘でも地形に沿わせる（[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §6.2）。
* 隅の歩道は、縁石曲線（内側）と、同じ構成を歩道外縁 $w$ で作った外側曲線の間の帯とする。隅の歩道は口元で各枝の歩道帯と継ぎ目なく接続する。
* 枝の車道帯・歩道帯・区画線は口元より先（交差点側）には生成しない。そのため、交差点内で区画線が貫通することも、歩道が他道路の車道上に載ることもない。

## 5. 路面標示（デカール）とプロップ

| 対象 | 位置 | 向き・幅 |
|---|---|---|
| 横断歩道 | 枝上、ノードから $t_i + 2.0$m（縞の長さ 2.4m なので口元から 0.8〜3.2m の範囲） | 角度 = その点での枝の向き、幅 = $1.9h$ |
| 停止線 | 枝上、ノードから $t_i + 5.2$m、+側（左側通行でノードへ進入する車線の側）へ $0.48h$ | 幅 = $0.85h$ |
| 信号機・歩行者用信号 | 口元の +側歩道中央（$M_i + (h_i + sw/2)\mathbf{n}_i$） | 角度 = 枝の向き |

* `pedestrian_crossing` で 2 枝が直進関係（角度差 $160^\circ$ 以上）の場合は、横断歩道をノード中心に 1 本だけ置く（角度は枝 0 の向き、幅は 2 枝の大きい方の $1.9h$）。停止線は各枝のノードから 3.2m に置く。屈曲する度数 2 ノードは、交差点と同じく枝ごとの口元に置く。
* 横断歩道・停止線は、その枝のトリム後の残り長（エッジ長 − 両端のトリム）が 8m 以上ある場合に限り生成する。
* 横断歩道を置く端（`junction` / `pedestrian_crossing`。`no_crosswalk` を除く）では、**停止線と横断歩道の間（口元から $5.2\text{m}$ まで）には車線破線・中央線を描画せず、停止線から手前 $3.0\text{m}$（口元から $5.2\text{m} \sim 8.2\text{m}$）区間は破線ではなく実線** とし、それより手前から破線を開始する。
* **4車線道路の中央線は破線ではなく実線**（2車線道路のみ中央破線）とし、路肩実線と中央分離帯の実線は口元まで引く。
* 行き止まり（度数 1）と `waypoint` には生成しない。
* 「止まれ」・進行方向矢印・菱形の横断歩道予告・ゼブラの導流帯・バス専用レーンのカラー舗装・マンホール・停止線前の黒ずみ・中央分離帯の植栽は [visual_update_daytime_tokyo_spec.md](../visual/visual_update_daytime_tokyo_spec.md) §4 の規則で同じデカール方式により追加する。
* 高さ: 横断歩道の縞・停止線・スクランブル表示は平面の四角形として生成し、地形に密着させた三角形メッシュ（`layer3DecalVertices`、路面 +0.37m）として出力する。水平な箱を中心 1 点の高さに置く従来の方式は、坂で片側が沈むため廃止する（[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §7）。

* **1車線一方通行（`R1_1L`）**: 全幅 `3.5m` の単車線道路とし、エッジの `onewayDirection`（`'forward'` / `'backward'`）で指定された進行方向のみの車線を生成し、中央線・車線破線は描画しない。エディタ上では進行方向を**オートシェイプの矢印線方式**（シャフト線＋先端矢じり）で描画する。交差点接続部では、1車線道路の**入り口側（交差点からの流出側）には停止線を描画せず、出口側（交差点への流入側）のみ道路中央（`offset = 0`）に停止線を描画する**。
* **取付道路（`ramp`）スロープのスカートと橋脚**: `elevationMode === 'ramp'` のスロープ側面は、路面と地上標高の差が **5.0m 未満の区間** のみに床版底面から地上標高までを覆うスカート壁メッシュと進入防止物理バリアを生成し、**5.0m 以上高くなった箇所でスカートを打ち切って反対側のスカートと閉鎖壁（端壁メッシュ＋物理バリア）で接続**する。また、**スカートが無い `5.0m` 以上の区間には高架橋（`viaduct`）と同じルールで橋脚（柱式/ラーメン）を設置し、各設置点のスロープ勾配に沿った補間標高に合わせて橋脚高さを決定する**。
* **鉄道（`rail`）の線数連動描画**: `kind === 'rail'` のエッジは `roadProfile` の車線規模（`R1_1L`: 1線、`R1_2L`: 2線/複線、`R2_4L`・`R3_4L_MED`: 4線/複々線、`R4_6L_MED`: 6線）に応じた道床幅・枕木・複数組の2本レールを描画する。エディタ新規配置時のデフォルト標高モードは `'viaduct'` とする。
* **高架橋脚の車両衝突判定**: 柱式橋脚（`column`）およびラーメン橋脚（`portal`）の脚柱矩形は、歩行者判定だけでなく車両 SAT 衝突判定（`getActiveBuildingBoxesNear`）にも高度帯付きで含める。

## 6. 出力（`ProceduralRoadMeshData`）

既存フィールドを維持し、以下の意味に揃える。

* `layer1RoadVertices`: 枝の車道帯＋交差点舗装（重なりなし）
* `layer1SidewalkVertices`: 枝の歩道帯＋交差点隅の歩道
* `layer2LineVertices`: 口元までの路肩実線・車線破線・中央線
* `layer3DecalPlacements`: §5 の横断歩道・停止線、スクランブル表示の配置情報
* `layer3DecalVertices`（追加）: 地形に密着させた路面標示メッシュ（[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §7）
* `layer3MarkingVertices`（追加）: 東京らしい白い路面標示（「止まれ」・進行方向矢印・菱形・ゼブラの導流帯。[visual_update_daytime_tokyo_spec.md](../visual/visual_update_daytime_tokyo_spec.md) §4.2）。描画時に `layer3DecalVertices` と同じメッシュへ結合する
* `layer3TintVertices` / `layer3TintColors`（追加）: 路面の色付き層（停止線前の黒ずみ・マンホール・バス専用レーン。同 §4.4）。頂点ごとの線形 RGB 付き
* `medianPlanterVertices` / `medianPlanterColors`（追加）: 中央分離帯の植栽帯（同 §4.3。見た目だけで当たり判定は無い）
* `layer4PropPlacements`: 信号機（§4.1.1 の信号交差点）・歩行者用信号
* `intersectionCores`: 度数 2 以上のノードの交差点舗装多角形
* `junctions`（追加）: ノードごとの種別と枝（エッジ ID・トリム距離・ノードでの角度・曲げの有無）
* `warnings`: `ACUTE_INTERSECTION` / `SHALLOW_ARM_BENT`（追加）/ `SHARP_CURVE` / `SHORT_MEDIAN_FALLBACK` / `SELF_LOOP_EDGE` / `CLIFF_RAMP`・`STEEP_CLIFF_RAMP`（追加。[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §5.4）

## 7. グラフ正規化：ノード無し交差の自動ノード化

`domain/road/graphNormalize.ts`

* `findEdgeCrossings(nodes, edges)`: 端点を共有しない 2 エッジの中心線（§2）が交差する点を列挙する。
  * 対象は同じ `kind` 同士で、同一平面にあるもの（両方 `ground`、両方 `viaduct`、または両方 `custom` で指定高さが等しい）。高架と地上の交差は立体交差なので対象外。
  * 交点がどちらかのエッジの端点から 1m 以内なら対象外。
* `splitEdgesAtCrossings(project, { edgeIds })`: 交点ごとにノードを挿入し、両エッジを分割する。交点がなくなるまで繰り返す。
  * 分割後の前半エッジは元の ID を保持し、後半は `<元ID>_p<n>`（既存 ID と重複しない連番）とする。属性（断面・歩道・標高モード等）は引き継ぐ。
  * `spline`（制御点 1 点）は de Casteljau 法で 2 本の 2 次ベジェに分割する（分割後の曲線は元の曲線と一致する）。複数制御点の `spline` および折れ線 (`line`) は交点より前の制御点を前半、後の制御点を後半に振り分ける。
  * 挿入ノードの ID は `<エッジA>_x_<エッジB>`（重複時は連番を付加）、座標は交点、`z` はエッジ A の両端の線形補間とする。
* **エディタ**: グラフ層の線ドラッグ（`dragCreateEdge`）でエッジを確定する際、新規エッジが関わる交差だけを同じ 1 コマンド内で分割する。Undo で分割前の状態（新規エッジ追加前）へ完全に戻る。
* **`lint:map`**: 未分割の交差を `UNNODED_CROSSING`（warning）として報告する。既存マップデータを自動では変更しない。

## 8. 検証

* 単体テスト: `tests/v3/road_geometry_junction.test.ts`、`tests/v3/road_graph_normalize.test.ts`
* 回帰テスト（パターン計測）: `tests/road_patterns/road_patterns.test.ts`。指標の定義は `tests/road_patterns/roadPatternMetrics.ts` を参照。
  * 理想形状は入力グラフから生成実装と独立に求めた中心線±規定幅とする。
  * 浅角度で L 字に曲げた枝（X03・X09）は、意図した形状である曲げ後の中心線を理想とする（`roadPatternIdeal.ts`）。

| 指標 | 目標 | 例外 |
|---|---|---|
| 歩道が車道上 | ≤ 1 m² | 屈曲（C04 折れ点・C05/C09 度数2）≤ 40 m²、ヘアピン（C03, `SHARP_CURVE`）≤ 5 m² |
| 交差点内の区画線 | ≤ 0.5 m² | なし |
| 誤配置デカール | 0 | なし |
| 車道多重描画 | ≤ 5 m² | なし |
| 車道欠け | ≤ 5 m² | 屈曲 ≤ 40 m² |
| 歩道欠け | ≤ 5 m² | 屈曲 ≤ 40 m² |

屈曲の例外は、外角を丸めることで、角が尖った理想形状との差が出るためである（欠けではなく意図した丸め）。ヘアピンの例外は、曲率半径が帯幅より小さいため、内側の歩道が反対側の車道へ重なることによる。

* 標高上の検証（地形密着・路面標示・崖のスロープ化）は、[terrain_elevation_and_road_draping_spec.md](./terrain_elevation_and_road_draping_spec.md) §10 に従い `tests/slope_patterns/` と `docs/artifacts/slope_patterns/` で行う。
* 目視確認: `node scripts/road_pattern_report.mjs after` → `node scripts/road_pattern_capture.mjs after` → `node scripts/road_pattern_compare.mjs before after`（実ゲームプレビューのカメラ「標準」で撮影）

## 9. 高架橋の高さ（10m 区切り）と異種高架の立体交差

`domain/road/viaductHeight.ts`

### 9.1 高架の高さ指定

* 高架エッジ（`elevationMode === 'viaduct'`）は、地形からの高さオフセット `viaductHeightMeters` を持つ。最小 **10m**、**10m 区切り**（10, 20, 30, …, 最大 60m）とし、未指定は 10m。
* `normalizeViaductHeight(v)`: 10m 単位に四捨五入して $[10, 60]$ に収める。数値でない値・未指定は 10m。エディタの入力値と道路生成の両方で使う。
* 路面標高 = 地形標高 + `viaductHeightMeters` + 立体交差の嵩上げ（§9.2）。
* 取付道路（`ramp`）の両端の高さは、その端のノードに接続する高架エッジの高さ（複数あれば最大値）とする。高架の無い端は 0m（地上）。両端とも高架が無い場合は従来どおり 0m → 10m。
* 高架交差点（全枝が高架または取付道路）の舗装高さは、接続する高架エッジの高さの最大値とする。
* エディタ: 線の選択中、標高モードが「高架橋」のとき右パネルに「高架の高さ (m)」セレクト（10〜60m、10m 刻み）を表示する。

### 9.2 異種の高架橋同士の交差（自動嵩上げ）

* `computeViaductCrossingRaises(nodes, edges)`: 線種（`kind`）が異なる 2 本の高架エッジが平面上でノード無しに交差し、かつ両者の `viaductHeightMeters` が同じ（差が 10m 未満）とき、片方を交差点付近で **更に +10m** 嵩上げする。
  * 嵩上げする側は線種の順位が高い方: `rail`（0）＜ `river`（1）＜ `road`（2）＜ `sidewalk`（3）。例: 道路の高架と鉄道の高架が交差すると道路側が +10m。
  * 交点の列挙は §7 の `findEdgeCrossings` と同じ生形状サンプル・同じ端点除外（1m）を使い、対象ペアの条件だけを差し替える（`pairFilter`）。
  * 既に高さが 10m 以上異なる場合は嵩上げしない（ユーザー指定を優先）。
* 嵩上げ量は交点 $c$ からの水平距離 $d$ に対して次の台形とする（平坦部 $P = 20$m、すり付け長 $L = 80$m、勾配 12.5%）。

$$\Delta z(d) = 10 \cdot \mathrm{clamp}\left(1 - \frac{d - P}{L},\ 0,\ 1\right)$$

* 同じエッジに複数の交点がある場合は各交点の $\Delta z$ の最大値を使う。
* 嵩上げは路面・床版・壁高欄・橋脚・歩行面（車両・歩行者の接地高さ）すべてに反映される（いずれも同じ路面標高関数から作るため）。
* エッジ長が $2(P + L)$ より短い場合、端のノードでも嵩上げが残ることがある（接続先との段差は許容する既知の制約）。
