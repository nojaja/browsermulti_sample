# トップダウン 2.5D ゲームエンジン タイヤ痕（スキッドマーク）グラフィック詳細仕様書

* **対象システム**: 参考ゲーム型トップダウン 2.5D ブラウザゲームエンジン（Three.js / WebGL2 ＋ Sprite Stacking ＋ Rapier2D WASM ＋ WebRTC 対戦対応）
* **適用範囲**: タイヤ痕（スキッドマーク）およびタイヤ由来の路面トレイル（泥・血・水）の発生条件、描画アーキテクチャ、スロープ・段差対応、フェード制御、メモリ最適化、マルチプレイ同期方針
* **主な調査ソース・リファレンス**:
  * **参考ゲーム オブジェクト定義解析**: スクリプトオブジェクト体系（`SMALL_GREY_SKID` 〜 `HUGE_WHITE_SKID`、`RED_FOOTPRINTS` 等）
  * **参考ゲーム レンダラ改修知見**: パストレーシング改修におけるスキッドマーク・血痕トレイルの路面浮遊補正および画面外デカールの即時リサイクル挙動に関するエンジン解析知見
  * **Three.js / WebGL 実装事例**: *APEX FORMULA*（Three.js による単一動的ストリップの永続スキッドマーク実装）、*AV-Racer Devlog*（オフスクリーン RenderTarget 焼き付け方式）
  * **トップダウン車両開発動画リファレンス**:
    * [Pretty Fly Games: Skid Marks & Smoke in 2D Arcade Top Down Car Controller (Part 2)](http://www.youtube.com/watch?v=PpYTNc7B8A8)（横滑り速度によるスキッド判定とタイヤ煙連動）
    * [Pretty Fly Games: Surface Grip in 2D Arcade Top Down Car Controller (Part 16)](http://www.youtube.com/watch?v=yccKJ-DdcAs)（路面種別ごとのグリップ変化とトレイル切替）
    * [Imphenzia: Donuts and Smoke Testing - Top-Down Racing](http://www.youtube.com/watch?v=-ZLVwSONXTw)（ドーナツターン時の連続タイヤ痕と煙の密度設計）

---

## 1. 参考ゲームにおけるタイヤ痕の振る舞い分析

参考ゲームの内部オブジェクト定義およびレンダリング解析から、オリジナルエンジンのタイヤ痕は以下の極めて割り切った 2.5D スプライト設計で構築されていることが確認できる。

### 1.1 4 サイズ × 4 色（計 16 種）の離散スタンプ体系

参考ゲームでは、連続ポリゴン（リボン）ではなく、**円形・ドット状の小さな 2D スプライトオブジェクトをタイヤ接地点へ連続配置（スタンプ）する方式**を採用している。定義されているスキッドマーク種別は以下のマトリクスで構成される。

| 色・種別 | サイズバリエーション（4 段階） | 主な用途・挙動 |
| :--- | :--- | :--- |
| **`GREY`**（黒〜濃灰） | `SMALL` / `MEDIUM` / `BIG` / `HUGE` | アスファルト・舗装路面上の通常ゴム痕。車格・タイヤ幅（普通車、バン、大型トラック、戦車等）に応じてサイズを選択。 |
| **`BROWN`**（茶） | `SMALL` / `MEDIUM` / `BIG` / `HUGE` | 草地・公園・未舗装路（ダート）走行時の泥・土のタイヤ痕。 |
| **`RED`**（赤） | `SMALL` / `MEDIUM` / `BIG` / `HUGE` | 歩行者轢過直後や血溜まり通過後にタイヤへ付着した血が路面へ転写される「血のタイヤ痕」。歩行者用には別途 `RED_FOOTPRINTS`（血の足跡）が存在。 |
| **`WHITE`**（白） | `SMALL` / `MEDIUM` / `BIG` / `HUGE` | 急発進・ブレーキ時や特殊路面向けの白系痕跡。仕様上**極めて短時間で急速に消滅**する（路面上の白煙的残像・水飛沫表現）。 |

### 1.2 深度・寿命・メモリ管理の特徴

* **路面からの浮き（Z オフセット問題）**: オリジナルでは路面との Z ファイティングを避けるため、スキッドマークおよび血痕トレイルを路面より大きめに浮かせて描画していた。2D 俯瞰の固定視点では目立たないが、実 3D 光源・パストレーシング環境では「タイヤ痕が宙に浮いて影を落とす」不具合として露呈するため、ブラウザ 3D 実装では適切な微細オフセットと `polygonOffset` による路面密着が必須となる。
* **寿命とカリング**: 路面デカール群は一定数の固定プールで管理され、一定時間経過または画面外（Off-screen）へ抜けた古いスロットから順次破棄・再利用されることで、長時間のプレイでもフレームレートを一定に保っている。

---

## 2. 発生トリガーと物理連動モデル

アーケード挙動でありながら「走っていて気持ちいい」タイヤ痕を実現するため、車両物理（Rapier2D ＋ 自作アーケードタイヤモデル）から以下の条件を毎物理ステップ（$60\text{ Hz}$）で評価する。

### 2.1 4 輪ワールド接地点の算出

Sprite Stacking 車両は車体中心 $(x, y, z)$ とヨー角 $\theta$（`heading`）、スロープ上のピッチ角 $\phi$ を持つ。各車両マスタデータに 4 輪（`FL, FR, RL, RR`）のローカルオフセット $(l_x, l_y)$ を定義し、毎ステップで接地点を算出する。

$$
\vec{p}_{\text{wheel}, k} = \begin{pmatrix} x \\ y \end{pmatrix} + \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix} \begin{pmatrix} l_{x,k} \\ l_{y,k} \end{pmatrix}
$$

* **駆動方式・挙動による出し分け**:
  * **ドリフト・横滑り時**: 基本は後輪 2 本（`RL, RR`）から強く発生し、スリップ角が大きい極端な横滑り時は 4 輪すべてから発生させる。
  * **急制動（ブレーキロック / ハンドブレーキ）**: ハンドブレーキ時は後輪 2 本が即座にロックして濃い黒痕を引き、フルブレーキ時は前輪荷重移動により前輪（`FL, FR`）からも発生する。
  * **急発進（ホイールスピン）**: 停止状態からのフルスロットル時に駆動輪（FR なら後輪、FF なら前輪）から短い黒痕＋白煙を発生させる。
  * **地形高度追従（Elevation Offset）**: 各車輪の接地座標 $(x, y)$ における接地面の高さ $z_{\text{ground}}$（`world.getGroundElevationAt`。v3 マップでは地形メッシュより上に貼られた地上の車道 +0.05m・歩道 +0.12m の上面を含む。[terrain_elevation_and_road_draping.md](./terrain_elevation_and_road_draping.md) §8.1）を取得し、白線・横断歩道・停止線等の区画線（+0.15m）および歩道の点字ブロック（+0.162m）の上にも確実に描かれるようタイヤ痕頂点の Y 座標を $z_{\text{ground}} + 0.18\text{m}$（`SKID_MARK_LIFT`）に配置する。焦げ跡・血痕のデカール（`DecalParticlePool`）は `DECAL.yOffset`（0.04m）に置く。
  * **滞空判定（Grounded チェック）**: ジャンプ台や段差飛び出しにより $z_{\text{wheel}} - z_{\text{ground}} > \epsilon$（例：$\epsilon = 0.05$ ブロック）となっている間は、**強制的にタイヤ痕出力を切断（Emit OFF）**する。

### 2.2 スリップ強度（不透明度 $\alpha$）の計算式

車両の前方単位ベクトルを $\hat{f}$、右方単位ベクトルを $\hat{r}$、速度ベクトルを $\vec{v}$ とすると、前進速度 $v_{\text{fwd}} = \vec{v} \cdot \hat{f}$、横滑り速度 $v_{\text{lat}} = |\vec{v} \cdot \hat{r}|$ となる。タイヤ痕の不透明度（強度）$I \in [0, 1]$ は次式で連続的に算出する。

$$
I_{\text{drift}} = \text{clamp}\left(\frac{v_{\text{lat}} - v_{\text{thresh}}}{v_{\text{max}} - v_{\text{thresh}}}, 0, 1\right)
$$

$$
I = \max\left(I_{\text{drift}},\; I_{\text{brakeLock}},\; I_{\text{wheelSpin}},\; I_{\text{coat}}\right)
$$

* $v_{\text{thresh}}$: 横滑り開始閾値（例：`spec.skidThreshold * 2.2` ≒ $1.1\text{ m/s}$）。通常直進では出さず、高速コーナリング・急ハンドル・ドリフト時にしっかりタイヤ痕を出力する。
* $I_{\text{brakeLock}}$: ブレーキロック時（前進速度が閾値以上かつブレーキ／サイドブレーキ入力中）に $0.7\text{〜}0.9$。
* $I_{\text{coat}}$: 後述の「汚れ付着状態（血・泥・水）」中は、**スリップしていなくても通常走行だけでタイヤ痕を出力**する（$I_{\text{coat}} > 0$）。
* **連動演出**: $I_{\text{drift}}$ または $I_{\text{brakeLock}} > 0.3$ の区間では、同一のホイール座標からタイヤ煙（または土埃）パーティクルをスポーンし、Web Audio API のスキール音ゲインを $I$ に連動させる。

### 2.3 路面属性と「汚れ付着（Tire Coating）」ステートマシン

参考ゲームらしい演出の核となる「路面色変化」と「踏んだ直後の転写トレイル」をタイヤ単位の軽量ステートで管理する。

```ts
type SurfaceType = 'ASPHALT' | 'GRASS_DIRT' | 'WATER_PUDDLE' | 'BLOOD_POOL' | 'OIL_SLICK';
type SkidColorType = 'GREY' | 'BROWN' | 'RED' | 'WHITE' | 'OIL_BLACK';

interface WheelTrailState {
  isEmitting: boolean;
  lastPos: { x: number; y: number; z: number };
  lastRight: { x: number; y: number }; // リボン法線（ねじれ防止用）
  coatType: SkidColorType | null;      // 付着した汚れ種別
  coatRemainingDist: number;           // 残り転写可能距離（m）
  coatMaxDist: number;                 // 減衰計算用の初期距離（例: 18.0m）
}
```

1. **路面サンプリング**: ホイール座標 $(x, y, z)$ の路面サーフェス（道路プロファイル／地形・緑地サーフェス）および付近のデカール（血溜まり・水たまり・オイル）を判定する。
2. **付着トリガー**:
   * `BLOOD_POOL` / 歩行者轢過地点を通過 → `coatType = 'RED'`, `coatRemainingDist = 16.0 m`
   * `GRASS_DIRT` 上を走行 → `coatType = 'BROWN'`, `coatRemainingDist = 10.0 m`（アスファルトへ戻った直後も数メートルだけ泥痕を引きずる）
   * `WATER_PUDDLE` を通過 → `coatType = 'WHITE'`, `coatRemainingDist = 12.0 m`（半透明の濡れ痕＋水飛沫、寿命は通常の $1/3$ で急速乾燥）
3. **距離ベース指数減衰**: タイヤが $\Delta d$ だけ移動するたびに `coatRemainingDist -= Δd` を減算し、転写強度を次式で滑らかに薄める。

$$
I_{\text{coat}} = \left(\frac{\text{coatRemainingDist}}{\text{coatMaxDist}}\right)^{1.5}
$$

---

## 3. ブラウザ実装（Three.js / WebGL2）における描画方式の比較選定

WebGL / Three.js でタイヤ痕を実装する代表的手法は以下の 3 方式に大別される。

| 項目 | 方式 A：離散スタンプ方式（`InstancedMesh` リングバッファ） | 方式 B：動的クワッドストリップ / リボン方式（単一 `BufferGeometry` リングバッファ） | 方式 C：路面 FBO / RenderTarget 焼き付け方式（AV-Racer / RVT 型） |
| :--- | :--- | :--- | :--- |
| **仕組み** | 参考ゲーム原典と同様、円形／短冊クワッドをホイール軌跡へ一定距離間隔で配置 | 前フレームと現フレームのホイール左右端を結ぶ 2 三角形（クワッド）を単一メッシュへ追記 | 路面テクスチャ用 FBO へタイヤ痕を直接描画し続ける |
| **高速走行時の連続性** | 移動距離に応じたサブサンプリング補間が必須（怠ると点線になる） | **常に完全に途切れない滑らかな連続線**を描画可能 | ライン描画プリミティブを使えば連続する |
| **トレッド模様・エッジ表現** | ドット絵風の粗いスタンプ質感が出しやすい | UV の $V$ 座標を累積移動距離に連動させることで、**タイヤ溝（トレッドパターン）や戦車のキャタピラ模様**まで綺麗に描ける | 解像度が FBO サイズに依存し、ズーム時にボケやすい |
| **多層 3D マップ対応（高架橋・スロープ）** | 各インスタンスが $(x, y, z)$ と傾斜姿勢を持つため**完全対応** | 各頂点が 3D 座標 $(x, y, z)$ を持つため**高架上・高架下・スロープすべてに完全対応** | 同一 $(x, y)$ に多層階が存在する 3D マップではレイヤー別 FBO が必要となり破綻しやすい |
| **ドローコール / GPU 負荷** | 1 ドローコール（例：最大 4,096 インスタンス） | **1 ドローコール**（例：最大 8,192 セグメント＝固定長 `BufferGeometry`） | 描画自体は 0 追加負荷だが、広大な環七全域（$4,000\text{m} \times 6,000\text{m}$）の VRAM 消費が膨大 |
| **時間経過フェードアウト** | 頂点属性 `aSpawnTime` で個別に滑らかフェード可能 | 頂点属性 `aSpawnTime` でセグメント単位に滑らかフェード可能 | 個別の時間フェードアウトが困難（全体を薄くクリアすると滲みが残る） |

### 結論・推奨アーキテクチャ

本エンジン（山手線内の広大な 3D 多層ブロックマップ ＋ スロープ ＋ Sprite Stacking ドット絵表現）では、**「方式 B：単一動的クワッドストリップ（リボンメッシュ）＋ 固定長リングバッファ」を主軸とし、フラグメントシェーダ側でピクセルアート調の量子化・ディザ消滅を適用する方式**を標準仕様とする。

* **採用理由**:
  1. 1 ドローコール・ゼロ GC（事前確保した `Float32Array` のみ書き換え）で 100 台以上の車両・マルチ対戦時にも $60\text{ fps}$ を維持できる。
  2. 高架上・高架下・階段・スロープなど多層 3D ジオメトリにそのまま追従できる。
  3. 頂点ごとに `spawnTime`・色種別・不透明度を持たせることで、開始端・終了端の滑らかなフェードイン／アウトと、古いタイヤ痕の自然な時間消滅を GPU 側だけで完結できる。
  4. **戦車のキャタピラや大型トラックのダブルタイヤ**も、UV テクスチャ（アトラスの $U$ オフセット切替）だけで追加コストゼロで描き分けられる。

---

## 4. 破綻しやすいエッジケースと対策仕様

タイヤ痕の実装で実務上必ず発生する 6 つの視覚的バグと、その回避仕様を定義する。

### 4.1 ドリフト切断・ジャンプ時の「ワープ線（ゴミポリゴン）」防止
* **問題**: 車両 A がドリフトを終了し、別の場所で再度ドリフトを開始した際、前回の終了頂点と今回の開始頂点が 1 つのストリップで繋がってしまうと、マップを横断する巨大な黒い帯が発生する。
* **対策**: 独立したクワッド（1 セグメント＝4 頂点・6 インデックス、または独立トライアングルペア）をリングバッファの 1 スロットとして管理する。
  * ストリップ継続中は、前スロットの終端 2 頂点 `(prevLeft, prevRight)` を現スロットの始端 2 頂点へそのままコピーして隙間なく接続する。
  * ドリフト終了・滞空・テレポート・一定距離超過（例：$\Delta d > 1.5\text{ m}$）を検知したら `wheelState.isEmitting = false` とし、次回再開時は前頂点へ繋げず新規始端（$\alpha = 0$ のフェードイン始点）から開始する。

### 4.2 急旋回・スピン時のリボンねじれ（Bowtie 現象）と重なり濃化
* **問題**: 車両がその場で急激に $180^\circ$ スピンすると、タイヤ進行方向ベクトルが急反転し、クワッドの左右頂点が交差して砂時計型（Bowtie）に潰れたり、前後のクワッドが重なって半透明アルファが 2 倍に濃く見える。
* **対策**:
  1. **最小発行距離（Min Segment Length）**: 前回発行点からの移動距離が $\Delta d_{\min}$（例：$0.25\text{〜}0.40\text{ m}$）未満の場合は新規セグメントを発行しない。
  2. **向きベクトルの整合**: クワッド幅方向ベクトル $\vec{w}$ は、移動差分ベクトル $\vec{d} = \vec{p}_{\text{curr}} - \vec{p}_{\text{prev}}$ の法線（$\vec{n}_{\text{surface}} \times \hat{d}$）から算出し、前スロットの $\vec{w}_{\text{prev}}$ との内積が負（$\vec{w} \cdot \vec{w}_{\text{prev}} < 0$）になった場合はストリップを一旦切断してねじれを防ぐ。
  3. **ステンシル / 最大値ブレンド抑制**: 重なりによる極端な黒潰れを防ぐため、タイヤ痕の最大アルファ上限を `0.65` に抑えつつ、シェーダ内で両端の $U$ エッジ（`0.0`〜`0.15` および `0.85`〜`1.0`）をわずかに減衰させる。

### 4.3 スロープ（傾斜ブロック）上でのめり込み・浮遊防止
* **問題**: 水平な平面クワッドのまま坂道へタイヤ痕を置くと、クワッドの半分が地面へめり込み、もう半分が空中に浮く。
* **対策**: 路面高さ関数 `getGroundInfo(x, y, zHint)` から接地点の高さ $z_{\text{ground}}$ と**路面法線ベクトル $\vec{n}$** を取得し、左右エッジ頂点位置を路面法線方向へ微小オフセット $\vec{p} + \vec{n} \cdot 0.010$ して配置する。さらに、スロープ境界（平面↔坂道の折れ目）を跨ぐセグメントは自動的に境界位置で分割するか、各頂点 `(left, right)` の高さを個別に `getGroundHeight()` でサンプリングして路面形状へ完全密着させる。
* **実装**: 左右の端ごとに `world.getGroundElevationAt(x, y, 車両の高さ)` で路面の高さを取る（`SkidMarkSystem.ts`）。チャンク読み込み中の高さの扱いは [terrain_elevation_and_road_draping.md](./terrain_elevation_and_road_draping.md) §8.2。

### 4.4 Z ファイティング（路面とのちらつき）防止
* `graphics_shadow_and_occlusion.md` の深度規約に準拠し、以下の 3 点を同時適用する。
  1. **基準高度オフセット**: 路面から法線方向へ $+0.010$ ブロック（路面 `0.000` ＜ **タイヤ痕 `0.010`** ＜ 車両影 `0.020` ＜ Sprite Stacking 車体 `0.030`）。
  2. **Depth 設定**: `depthTest: true`、`depthWrite: false`（タイヤ痕同士や影が互いに遮蔽し合わないようにする）。
  3. **Polygon Offset**: `polygonOffset: true`, `polygonOffsetFactor: -1`, `polygonOffsetUnits: -1`。

### 4.5 リングバッファ周回時の「突然消滅（Pop-out）」防止
* **問題**: 最大セグメント数（例：4,096 個）に達してリングバッファの先頭を上書きする際、視界内に残っていた濃いタイヤ痕が突然パッと消えると不自然になる。
* **対策**:
  * **時間ベースの自動フェード**: 各頂点に生成時刻 `aSpawnTime` と寿命 `aLifetime`（通常ゴム痕 $25\text{〜}40\text{ 秒}$、血痕 $45\text{ 秒}$、白/水痕 $4\text{〜}8\text{ 秒}$）を埋め込み、フラグメントシェーダ内で寿命の後半 $30\%$ をかけて滑らかにフェードアウトさせる。
  * **バッファ圧力連動のフェード加速**: 1 秒あたりの発行量が多い激戦区（マルチ対戦の 16 人同時ドリフト等）でバッファが 1 周しそうな場合、最古の 256 スロットに対して追加の強制フェード係数を掛けることで、視界内での急消失を完全に隠蔽する。

### 4.6 ピクセルアート（Sprite Stacking）との絵柄調和
* 滑らかなアンチエイリアス付きの帯をそのまま描くと、周囲のドット絵・Sprite Stacking 車両から浮いて見える。
* **対策**:
  1. タイヤ痕用テクスチャアトラス（4 パターン：通常タイヤ、太タイヤ/ダブルタイヤ、キャタピラ、泥・血スプラッタ）を低解像度ドット絵で用意し、`THREE.NearestFilter` でサンプリングする。
  2. フェードアウト時に単純な半透明グラデーションにするのではなく、**4×4 Bayer ディザリングによるピクセル単位の段階的消滅**（またはアルファ 4 段階量子化）を適用することで、レトロかつ統一感のあるドット絵の質感を維持する。

---

## 5. Three.js 実装詳細設計（リングバッファ ＋ GLSL シェーダ）

### 5.1 バッファメモリ設計（ゼロ GC・1 ドローコール）

* **最大セグメント数**: `MAX_SEGMENTS = 4096`（品質設定 `low: 1024 / medium: 2048 / high: 4096 / ultra: 8192`）
* **頂点数**: $4096 \times 4 = 16,384$ 頂点
* **インデックス数**: $4096 \times 6 = 24,576$ インデックス（初期化時に 1 回のみ構築、静的バッファ）
* **頂点属性レイアウト**:
  * `position` (`vec3`): ワールド座標 $(x, y, z)$
  * `uv` (`vec2`): $U \in [0, 1]$（タイヤ幅方向＋アトラス列）、$V$（累積距離に応じたリピート）
  * `aColor` (`vec4`): RGB（色種別カラー）＋ A（スリップ強度・開始/終了フェード）
  * `aTiming` (`vec2`): `(spawnTime, lifetime)`

### 5.2 セグメント追記アルゴリズム（TypeScript 擬似コード）

```ts
// 単一 BufferGeometry リングバッファによるタイヤ痕マネージャ
export class SkidMarkSystem {
  private readonly maxSegments: number;
  private writeIndex = 0;

  private readonly positions: Float32Array;
  private readonly uvs: Float32Array;
  private readonly colors: Float32Array;
  private readonly timings: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  public readonly mesh: THREE.Mesh;

  // GC 回避用の再利用バッファ
  private dirtyStart = -1;
  private dirtyEnd = -1;

  constructor(maxSegments = 4096, material: THREE.ShaderMaterial) {
    this.maxSegments = maxSegments;
    const vertCount = maxSegments * 4;

    this.positions = new Float32Array(vertCount * 3);
    this.uvs = new Float32Array(vertCount * 2);
    this.colors = new Float32Array(vertCount * 4);
    this.timings = new Float32Array(vertCount * 2);

    const indices = new Uint16Array(maxSegments * 6);
    for (let i = 0; i < maxSegments; i++) {
      const v = i * 4;
      const idx = i * 6;
      indices[idx + 0] = v + 0;
      indices[idx + 1] = v + 1;
      indices[idx + 2] = v + 2;
      indices[idx + 3] = v + 2;
      indices[idx + 4] = v + 1;
      indices[idx + 5] = v + 3;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(this.uvs, 2));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 4));
    this.geometry.setAttribute('aTiming', new THREE.BufferAttribute(this.timings, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    // リングバッファ全体がマップ全域に広がるためフラスタムカリングは無効化
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2; // 路面(1)の後、影(3)の前
  }

  /**
   * 1 セグメント（前フレームの左右端 -> 現フレームの左右端）をリングバッファへ書き込む
   */
  public pushSegment(
    p0L: Vec3, p0R: Vec3, p1L: Vec3, p1R: Vec3,
    uStart: number, uEnd: number, v0: number, v1: number,
    r: number, g: number, b: number, alpha0: number, alpha1: number,
    nowSec: number, lifetimeSec: number
  ): void {
    const slot = this.writeIndex;
    const vBase = slot * 4;

    // 4 頂点の位置・UV・色・タイムスタンプをインプレース更新（ゼロアロケーション）
    this.writeVertex(vBase + 0, p0L, uStart, v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 1, p0R, uEnd,   v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 2, p1L, uStart, v1, r, g, b, alpha1, nowSec, lifetimeSec);
    this.writeVertex(vBase + 3, p1R, uEnd,   v1, r, g, b, alpha1, nowSec, lifetimeSec);

    if (this.dirtyStart === -1) this.dirtyStart = slot;
    this.dirtyEnd = slot;
    this.writeIndex = (this.writeIndex + 1) % this.maxSegments;
  }

  /**
   * フレーム末尾に更新された範囲のみ GPU へ部分転送（addUpdateRange）
   */
  public flushToGPU(nowSec: number): void {
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uTime.value = nowSec;
    if (this.dirtyStart === -1) return;

    // 簡易実装では各 BufferAttribute の needsUpdate を立てる
    // （最適化時は dirtyStart..dirtyEnd のみ addUpdateRange で部分転送）
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aTiming.needsUpdate = true;

    this.dirtyStart = -1;
    this.dirtyEnd = -1;
  }
}
```

### 5.3 ピクセルアート調ディザフェード対応シェーダ（GLSL 抜粋）

```glsl
// --- Fragment Shader ---
uniform sampler2D uSkidAtlas; // NEAREST フィルタ設定（トレッド／キャタピラ模様）
uniform float uTime;
uniform float uUsePixelDither; // 1.0 でドット絵風ディザ消滅を有効化

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming; // x: spawnTime, y: lifetime

const mat4 BAYER_4X4 = mat4(
   0.0/16.0,  8.0/16.0,  2.0/16.0, 10.0/16.0,
  12.0/16.0,  4.0/16.0, 14.0/16.0,  6.0/16.0,
   3.0/16.0, 11.0/16.0,  1.0/16.0,  9.0/16.0,
  15.0/16.0,  7.0/16.0, 13.0/16.0,  5.0/16.0
);

void main() {
  float age = uTime - vTiming.x;
  float life = vTiming.y;
  if (age < 0.0 || age >= life) discard;

  // 寿命の後半 30% で滑らかにフェードアウト
  float lifeRatio = age / life;
  float lifeFade = 1.0 - smoothstep(0.7, 1.0, lifeRatio);

  vec4 tex = texture2D(uSkidAtlas, vUv);
  float finalAlpha = tex.a * vColor.a * lifeFade;
  if (finalAlpha <= 0.02) discard;

  // ピクセルアート調のディザ消滅（任意切替）
  if (uUsePixelDither > 0.5 && lifeFade < 0.99) {
    int bx = int(mod(gl_FragCoord.x, 4.0));
    int by = int(mod(gl_FragCoord.y, 4.0));
    if (lifeFade < BAYER_4X4[by][bx]) discard;
    // ディザで抜いた残存ピクセルは視認性を保つため元の濃さを維持
    finalAlpha = tex.a * vColor.a;
  }

  gl_FragColor = vec4(tex.rgb * vColor.rgb, min(finalAlpha, 0.72));
}
```

---

## 6. WebRTC マルチプレイヤー同期仕様

広大な都市マップで最大 16 人がドリフト・急制動を行う際、タイヤ痕の頂点やイベントをネットワーク同期すると帯域を圧迫するため、**完全ローカル生成（ゼロ追加帯域）**を原則とする。

| 同期項目 | 送信方式 | クライアント側処理 |
| :--- | :--- | :--- |
| **タイヤ痕の座標・頂点データ** | **送信しない** | 各クライアントの補間済み車両ポーズ $(x, y, z, \theta)$ および速度 $(v_x, v_y)$ から、ローカルの `SkidMarkSystem` が独立して自動生成する。 |
| **スキッド・ロック状態フラグ** | 既存エンティティスナップショットの 8bit `stateFlags` に 1bit（`IS_SKIDDING`）を割り当て | ホスト権威でブレーキロック／ハンドブレーキが発生した瞬間にフラグを立て、リモート車両でも確実にタイヤ痕とスキール音を再生させる。 |
| **汚れ付着（血・泥・水）** | `stateFlags` 内の 2bit（`TIRE_COAT`: `0=None, 1=Mud, 2=Blood, 3=Water`）で伝達 | リモート車両が歩行者轢過や水たまりを通過した際、全クライアントで同じ色のトレイル（赤い血痕等）を一貫して描画する。 |
| **途中参加（Late Join）** | 過去のタイヤ痕は復元不要 | 参加時点以降の走行分からローカルで蓄積を開始する。 |

---

## 7. 検証用テストチェックリスト（グラフィック受入基準）

実装後、以下のテストケースにより視覚品質とパフォーマンスを検証する。

* [ ] **ドーナツターン・急スピンテスト**: その場で $360^\circ$ ドーナツターンを連続実行しても、リボンが砂時計型にねじれず、タイヤ煙・スキール音と完璧に同期すること。
* [ ] **高速ドリフト連続性テスト**: 最高速付近からのドリフトおよび急制動時、タイヤ痕が点線にならず滑らかな 2 本（または 4 本）の軌跡として描画されること。
* [ ] **ジャンプ・高架飛び出し切断テスト**: スロープからのジャンプ滞空中に空中で黒い帯が描かれず、着地した瞬間の接地点から途切れた状態できれいに再開すること。
* [ ] **スロープ密着・Z ファイティングテスト**: 階段やスロープ上でブレーキロックしても路面へのめり込みやカメラズーム時のちらつきが一切発生しないこと。
* [ ] **汚れ付着・減衰テスト**: 血溜まり・草地・水たまりを通過した直後、アスファルトへ戻ってから一定距離にわたり色付きタイヤ痕が滑らかに薄れながら通常状態へ戻ること。
* [ ] **リングバッファ周回テスト**: 複数台で上限（4,096 セグメント）を超えて連続ドリフトしても、GC スパイクが発生せず（メモリ割り当てゼロ）、古い痕が不自然にパッと消えないこと。
* [ ] **影・車両とのレイヤー整合テスト**: タイヤ痕が常に「路面の上、車両の影の下、車両本体の下」の順序で正しく重なって見えること。