---
name: sprite-stack-from-image
description: "添付画像（写真・イラスト・4面図・完成品スライス画像）から、このゲーム（Tokyo Car Thief）の sprite-stacking 用ソース一式（assets_src/カテゴリ/ID/ に置く ID_4view.png = 2×2 正投影 4面図、ID_lights.png = 車両の灯火マスク、ID.json = sprite 設定・credit・車両 spec）をまとめて作るときに使う。車両に限らず人物・アイテムにも使う。大きさは車両なら実寸 ×10px（1px = 0.1m）。付属スクリプト（Python 版・Node 版）はゲームの取り込み処理の移植で、リポジトリなしで単独動作する（Claude.ai でも可）。"
---

# 画像 → sprite-stacking ソース一式（4面図・灯火マスク・JSON）

ゲームは **4面図そのものをソースとして git 管理**し、ビルド（`npm run assets:generate`）でスライスシート・UI アイコン・
黒焦げ差分・灯火位置・台帳を生成する。このスキルの成果物は**スライスシートではなく `assets_src` のソース一式**である。

- **スキル単独で動く**。ゲームのリポジトリやそのフォルダへのアクセスは不要なので、場所を尋ねない。
  付属スクリプトはゲームの取り込み処理（リポジトリの `scripts/lib/sprite_stack_pipeline.mjs`・`sprite_cook_slicer.mjs`・
  `sprite_source.mjs`）をスキル内へ移植したもので、取り込み結果（スライス・灯火位置・UI アイコン）はゲームのビルドと一致する
- 付属スクリプトは **Python 版（`.py`、Pillow のみ）と Node 版（`.mjs`、依存なし）** が同名・同じ引数・同じ出力で揃っている。
  Python が使える環境（Claude.ai など）は Python 版、Node しか無い環境（Claude Code on Windows など）は Node 版を使う
- 正とする仕様（リポジトリ内）: `docs/spec/core/topdown_25d_asset_procurement_spec.md` §2.1〜2.4
- 画像は利用時にユーザーが添付する。添付がなければ画像を求める

## 成果物

| ファイル | 対象 | 内容 |
|---|---|---|
| `<id>_4view.png` | 全カテゴリ（必須） | 2×2 正投影 4面図。下記「4面図の規約」 |
| `<id>.json` | vehicles は必須（spec が無いと `assets:data` が失敗）、他は推奨 | `sprite` / `credit` / `display` / `spec` |
| `<id>_lights.png` | vehicles（任意だが原則作る） | 4面図と同じサイズ・配置の灯火マスク |
| モデルスクリプト `<id>_model.py` / `.mjs` | ボクセルから作った場合 | 再生成用。assets_src には置かず、作業ディレクトリに残す（納品時は添えて渡す） |
| 確認用画像 | 納品時に提示 | `check_source` の出力（スライス・8 方向描画・灯火の重ね表示など） |

置き場所は `assets_src/<category>/<id>/`（`category` = `vehicles` / `characters` / `items`、`id` は英小文字とアンダースコア）。
建物（`assets_src/buildings`）は別の仕組み（建物モジュールのアトラス）なので対象外。

## 座標と向きの規約（全カテゴリ共通）

| 軸 | 規約 |
|---|---|
| y（全長） | 前方 = 上面図の**下**（y = L−1 が前端） |
| x（幅） | x = 0 が物体の**右側面**（上から見て前方を下にしたとき画像の左） |
| z（高さ） | z = 0 が接地、z = H−1 が最上面。スライスシートは左端が z = 0 |

### 4面図の規約（取り込み `cook` が前提とする形）

- 画像を縦横 2 等分した象限に `[[TOP, SIDE], [FRONT, BACK]]` を置く。**幅・高さとも偶数**。各ビューは象限内の任意の位置でよい
- TOP = 真上から（前方が下）／ SIDE = **左側面**を見た絵（前方が左）／ FRONT = 前から／ BACK = **後ろから見た絵**（左右は見たまま）
- 背景は完全透過（推奨）か単色。**半透明画素禁止**（α は 0 か 255）、アンチエイリアス・ディザ・グラデーションなし
- 各ビューの外側に **1px の暗色輪郭 (30,28,40)** を付ける。取り込み時に「外周の暗い画素（RGB 平均 < 70）」は内側の色へ置き換えられる。
  輪郭が無いと車体外周のタイヤ・黒い部品が色を失うため付ける。置き換えで画素は消えないので、**立体は各軸 +2px（輪郭ぶん）太る**
- 寸法: 外接矩形で切り出し、`W = TOP の幅`、`L = TOP の高さ`、`H = round(SIDE の高さ × L / SIDE の幅)`。
  SIDE は L×H、FRONT・BACK は W×H へ最近傍で伸縮される（縮尺がずれていても取り込めるが、最初から揃えて描く）
- **TOP の画素数がそのままゲーム内の大きさ**になる。拡大表示の画像は `normalize_4view` で 1 倍に戻す
- 取り込みの彫り出し: `TOP ∧ SIDE ∧ (FRONT ∨ 左右反転した BACK)`。凹み（荷台・座席）は表せないので、必要なら低い壁で縁取る
- 着色: 上が空いたボクセル = TOP の色、側面 2px = 向いている面のビューの同じ高さの行の色、`sprite.shade`（既定 0.2）で低い層ほど側面を暗く

### サイズの決め方（カテゴリ別）

| カテゴリ | 表示サイズの決まり方 | 目安（外形 = 輪郭込み、W×L×H px） | `sprite` の推奨 |
|---|---|---|---|
| vehicles | **1px = 0.1m**（`display` で上書き可） | 実寸 ×10。軽・小型 26×44×17、ワゴン/パトカー 26×43×17、4t 級トラック 30×79×35 | `{"slicer":"cook","bakeUiIcon":true}` |
| characters | 幅 1.35m の枠に引き伸ばし、高さも同じ縮尺 | TOP 10×6・高さ 8 程度 | `frame: {sliceW:16, sliceH:16, sliceCount:8, zOffset:0}`（歩行脚・武器腕のパーツと重ねるため既存と同じ枠）。倒れ姿 `<id>_downed` は `frame 16×20×4` で対に作る |
| items | 最大辺が 1.05m になる縮尺 | 6〜10px 四方・高さ 6〜8 | `frame` は既存（12×10×7 等）に合わせる、`bakeUiIcon: true` |

- 車両の外形と spec の関係: **`spec.widthMeters / lengthMeters / heightMeters` = スライス外形 px ÷ 10** に揃える
  （描画は外形 px × 0.1m、当たり判定・影・凹みは spec の値を使うため、ずれると見た目と判定が食い違う。幅はミラー込みの外形）
- ボクセルで作るときは**塗る範囲 = 目標外形 − 2**（輪郭ぶん）。例: 外形 26×43×17 なら 24×41×15 を塗る
- `frame` を付けると立体は枠の XY 中央・`zOffset` 層目から配置される。立体が枠より大きいとビルドがエラーになる

### 灯火マスク `<id>_lights.png`（車両）

- 4面図と**同じ画像サイズ・同じ 2×2 配置**。背景は透過、灯の範囲だけを純色で塗る（下絵は残さない）

| 色 (RGB) | 意味 |
|---|---|
| 黄 (255,255,0) | ヘッドライト |
| 赤 (255,0,0) | テールライト（ブレーキランプ） |
| 青 (0,0,255) | 回転灯（点滅） |
| マゼンタ (255,0,255) | 回転灯（回転） |
| 緑 (0,255,0) | 乗員用の扉（右側でいちばん前が運転席） |
| シアン (0,255,255) | 乗客専用の扉（バスなど） |

- 扉は SIDE に塗ると左右両側、TOP の端に塗るとその側だけに付く（TOP は左が車体の右側）。
  高さも塗りで決まるため、SIDE では絵の扉の下端から上端までを塗る。TOP に塗った扉の高さは、FRONT の同じ側の端に同じ色で縦に塗る。
  前後に並ぶ扉は 1px 以上空け、1 台 2〜6 枚にする。塗りが無ければ全長から左右 1 枚ずつ決まる

- 塗った画素はそのビューの視線で最初に当たるボクセルを灯にする。FRONT は前から、BACK は後ろから、SIDE は左右両側（左右対称とみなす）、
  TOP は真上から。接するボクセルは 1 灯にまとめる
- **前照灯・尾灯は FRONT / BACK（と SIDE）に塗り、TOP には塗らない**（TOP の塗りは屋根の高さから厚みを推定する扱いになるため）。
  回転灯は TOP に塗ってよい（屋根の 1 層上から灯の上面までが範囲になる）
- 塗りが無い種類は自動（前照灯・尾灯は前後面の幅 20%/80%・高さ 35% の 3×2px、回転灯は屋根中央に 2 層の点滅）。
  回転灯が実際に光るのはパトカー・救急車・消防車など、ゲーム側でサイレン車種に登録された車両だけ
- ボクセルモデルでは `m.light()` / `m.lightBox()` で灯を指定すれば、4面図と同時にマスクが書き出される

### `<id>.json`

```json
{
  "sprite": { "slicer": "cook", "bakeUiIcon": true },
  "credit": { "author": "Project Team", "license": "Original", "attributionRequired": false },
  "spec": { "...": "vehicles のみ" }
}
```

| 項目 | 内容 |
|---|---|
| `sprite.slicer` | 新規は必ず `cook`（既定）。`legacy` は blueprint 書き出し専用で、`cook` 以外は `npm run assets:export-blueprints` で上書きされうる |
| `sprite.frame` | 描画枠 `{ sliceW, sliceH, sliceCount, zOffset }`（任意） |
| `sprite.shade` | 側面陰影の強さ（既定 0.2） |
| `sprite.bakeUiIcon` | 32px UI アイコン `assets/ui/icon_<id>.png`（車両の黒焦げ差分は全車両で自動。破損差分は廃止） |
| `display` | 表示サイズの上書き `{ widthMeters?, lengthMeters?, heightMeters? }` |
| `credit` | `author` / `license` / `attributionRequired` / `sourceUrl`（任意）。台帳 `assets_manifest.csv` と `credits.json` に載る。素材の出典があれば必ず書き、不明ならユーザーに確認する |
| `spec` | vehicles のゲームパラメータ（`src/game/GameTypes.ts` の `VehicleSpec`）。色は `"#rrggbb"` |

#### 車両 `spec` の必須項目と車種別目安

新車種は下記の近いボディタイプから写して調整する。
- **寸法の換算:** 表中の外形 `W / L / H` [px] は **1px = 0.1m**（幅 `W` はミラー込み・左右対称の偶数 px）。`spec` には各値を `÷ 10` して `widthMeters` / `lengthMeters` / `heightMeters` に記入する
- **既存アセットとの幅バランス:** 既存の軽・セダン系アセット（幅 26px 目安）は実寸より幅広にデフォルメされているため、既存車種と並べた際の見栄えを揃える場合は乗用車の `W` を `+2〜4px` 広げて調整する
- **パラメータ項目の意味:** `maxSpeed`/`accel` = 最高速・加速、`turnRate` = 旋回、`maxHp` = 耐久、`seats` = 運転者を含む乗車可能人数（必須。運転席の無い荷台は 0）、`massRatio` = 質量比、`rearEndStability`/`brakeFriction` = 後部安定・ブレーキ、`handbrakeSlide`/`skidThreshold`/`antiStrength` = 滑り・横滑りしきい値・アンチ強度、`colorHex` = 代表色（ミニマップ等）、`specialAction` = `none` / `siren` / `siren_heal` / `water_cannon` / `armored` / `rail` / `cannon` / `turret`

##### 乗用車（軽自動車〜普通車）

| 種類（`name` 例） | `maxSpeed` / `accel` | `turnRate` | `maxHp` | `massRatio` | `rearEndStability` / `brakeFriction` | `handbrakeSlide` / `skidThreshold` / `antiStrength` | `colorHex` | 外形 `W / L / H` [px] | `specialAction` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **軽セダン / 軽ハッチ** | 28 / 22 | 3.7 | 160 | 0.65 | 1.6 / 2.4 | 0.68 / 0.42 / 1.55 | `#d8dce0` | 18 / 34 / 15 | `none` |
| **軽スーパーハイトワゴン** | 27 / 21 | 3.5 | 175 | 0.72 | 1.7 / 2.3 | 0.62 / 0.45 / 1.45 | `#e8dfd1` | 18 / 34 / 18 | `none` |
| **コンパクトカー** *(既存基準)* | 31 / 24 | 3.4 | 200 | 0.80 | 1.8 / 2.2 | 0.65 / 0.45 / 1.40 | `#3b82c4` | 20 / 40 / 15 | `none` |
| **コンパクトハイトワゴン** | 30 / 23 | 3.3 | 210 | 0.85 | 1.9 / 2.1 | 0.58 / 0.48 / 1.30 | `#5b9aa0` | 20 / 37 / 17 | `none` |
| **セダン（ミドル）** *(既存基準)* | 36 / 27 | 2.8 | 260 | 1.00 | 2.2 / 2.0 | 0.55 / 0.50 / 1.00 | `#cfd4da` | 20 / 46 / 14 | `none` |
| **セダン（ラージ）** | 38 / 29 | 2.7 | 285 | 1.15 | 2.4 / 2.1 | 0.52 / 0.50 / 0.90 | `#1f242b` | 22 / 50 / 15 | `none` |
| **ステーションワゴン** | 36 / 27 | 2.7 | 270 | 1.08 | 2.3 / 2.0 | 0.54 / 0.50 / 0.95 | `#4a5568` | 20 / 46 / 15 | `none` |
| **クーペ / スポーツカー** | 44 / 34 | 3.3 | 240 | 0.95 | 2.0 / 2.9 | 0.72 / 0.38 / 1.05 | `#d62828` | 20 / 43 / 13 | `none` |
| **コンパクトSUV** | 33 / 25 | 3.0 | 250 | 1.05 | 2.1 / 2.0 | 0.55 / 0.50 / 1.05 | `#c96a2b` | 20 / 42 / 16 | `none` |
| **ミドルSUV** | 35 / 26 | 2.6 | 300 | 1.30 | 2.4 / 1.9 | 0.48 / 0.54 / 0.90 | `#2f4f4f` | 22 / 47 / 17 | `none` |
| **大型SUV** | 34 / 25 | 2.2 | 370 | 1.75 | 2.7 / 1.6 | 0.40 / 0.58 / 0.75 | `#3d4035` | 24 / 50 / 19 | `none` |
| **ミニバン（Mクラス）** | 33 / 24 | 2.5 | 290 | 1.35 | 2.4 / 1.8 | 0.45 / 0.55 / 0.90 | `#e5e7eb` | 20 / 47 / 19 | `none` |
| **ミニバン（Lクラス）** | 34 / 25 | 2.3 | 330 | 1.60 | 2.6 / 1.7 | 0.42 / 0.58 / 0.80 | `#181a1f` | 22 / 50 / 19 | `none` |

##### 商用車・トラック・バス

| 種類（`name` 例） | `maxSpeed` / `accel` | `turnRate` | `maxHp` | `massRatio` | `rearEndStability` / `brakeFriction` | `handbrakeSlide` / `skidThreshold` / `antiStrength` | `colorHex` | 外形 `W / L / H` [px] | `specialAction` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **軽バン / 軽トラ** | 27 / 21 | 3.4 | 210 | 0.85 | 2.0 / 2.0 | 0.55 / 0.50 / 1.25 | `#f0f0ec` | 18 / 34 / 19 *(軽トラH=18)* | `none` |
| **ライトバン（営業車）** | 33 / 25 | 3.0 | 260 | 1.05 | 2.2 / 2.0 | 0.55 / 0.50 / 1.00 | `#e2e5e9` | 20 / 43 / 15 | `none` |
| **ワンボックスバン（標準）** *(郵便バン準拠)* | 31 / 24 | 2.2 | 360 | 1.80 | 2.6 / 1.6 | 0.40 / 0.60 / 0.80 | `#d6d9de` | 20 / 47 / 20 | `none` |
| **ワンボックスバン（大型）** | 30 / 22 | 2.0 | 390 | 2.05 | 2.7 / 1.4 | 0.38 / 0.62 / 0.72 | `#ebeef2` | 22 / 54 / 23 | `none` |
| **2tトラック（小型）** *(既存トラック準拠)* | 28 / 21 | 2.0 | 400 | 2.40 | 2.8 / 1.2 | 0.35 / 0.65 / 0.65 | `#e8ecf0` | 22 / 50 / 28 *(平ボディH=20)* | `none` |
| **4tトラック（中型）** | 26 / 18 | 1.7 | 480 | 2.75 | 3.0 / 1.0 | 0.30 / 0.70 / 0.55 | `#cfd8e3` | 28 / 82 / 32 | `none` |
| **10tトラック（大型）** | 24 / 15 | 1.4 | 600 | 3.40 | 3.3 / 0.8 | 0.22 / 0.76 / 0.40 | `#9aa7b8` | 30 / 120 / 36 | `none` |
| **大型路線バス** | 25 / 16 | 1.5 | 550 | 3.20 | 3.2 / 0.9 | 0.25 / 0.75 / 0.45 | `#4c9a6e` | 30 / 106 / 31 | `none` |

##### 緊急車両・特殊車両（上記ボディからの派生目安）

| 特殊車種 | ベース種類 | `maxSpeed` / `accel` | `turnRate` | `maxHp` | `massRatio` | `rearEndStability` / `brakeFriction` | `handbrakeSlide` / `skidThreshold` / `antiStrength` | `colorHex` | 外形 `W / L / H` [px] | `specialAction` / 任意項目 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **警視庁パトカー** *(既存値)* | セダン（ラージ） | 42 / 32 | 3.1 | 300 | 1.15 | 2.6 / 3.2 | 0.60 / 0.40 / 0.85 | `#ffffff` | 22 / 50 / 17 *(回転灯+2)* | `siren` / `isLawEnforcement: true` |
| **救急車（高規格）** *(推論)* | ワンボックスバン（大型） | 35 / 26 | 2.2 | 420 | 2.10 | 2.8 / 2.2 | 0.40 / 0.58 / 0.70 | `#f8fafc` | 22 / 54 / 25 *(回転灯+2)* | `siren_heal` |
| **消防ポンプ車** *(推論)* | 2t〜4tトラック | 30 / 22 | 1.9 | 460 | 2.60 | 2.9 / 1.5 | 0.32 / 0.65 / 0.60 | `#c81e1e` | 24 / 58 / 29 *(回転灯+2)* | `water_cannon` |
| **SWAT 装甲車** *(既存値)* | 大型特殊（4t級ベース） | 34 / 26 | 2.0 | 700 | 2.80 | 3.4 / 1.8 | 0.30 / 0.70 / 0.35 | `#262b33` | 26 / 62 / 26 | `armored` / `isLawEnforcement: true` |

任意: `aiMaxSpeed`（NPC 走行時の最高速）、`isLawEnforcement`（警察系）、`music`（周囲に流す BGM。仕様書 §2.4 の `spec.music`）。

## 手順

入力の優先順位（上ほど優先。複数あるときは上を使う）:

1. **4面図** → A
2. **完成品スライス画像**（スライスを並べたシートやそのスクリーンショット）→ B
3. **写真・イラスト**（斜め視点など）→ C

`S` はこのスキルの `scripts/` ディレクトリ（SKILL.md と同じ階層の `scripts`）。以下は Python 版で書く。
Node 版は `python3 $S/<名前>.py` を `node $S/<名前>.mjs` に読み替える（引数・出力は同じ）。
Python 版は Pillow が必要（無ければ `pip install pillow`）。作業ファイルは作業ディレクトリ（Claude.ai なら作業用のフォルダ、
Claude Code ならスクラッチパッド）に置き、最終的なソースだけを納品する（リポジトリで作業しているなら `assets_src/<category>/<id>/` へ置く）。

### A. 4面図から

1. 規約（配置・向き・偶数サイズ・透過・輪郭）を満たすか確認する。向きが違うビュー（前方が上の TOP、前方が右の SIDE 等）は反転して直す
2. `python3 $S/normalize_4view.py <入力画像> <作業>/<id>/<id>_4view.png [--top-length L]` で 1 倍・目標サイズにする
   （表示倍率は自動推定。`--top-length` は TOP の外形全長 px = 全長[m] × 10）
3. 灯火マスクを作る: 4面図と同じサイズの透明画像に、前照灯を FRONT、尾灯を BACK、回転灯を TOP の該当画素へ純色で塗る
   （作り方は「スクリプト片」参照。灯の位置は 4面図を目視して決める）
4. `<id>.json` を作る → 「検証」へ

### B. 完成品スライスから

1. 表示倍率 k（色が変わる位置の間隔）とスライス幅を求め、各 k×k ブロックが単色か確かめる
2. `python3 $S/slices_to_sources.py <シート.png> <sliceW> <作業>/<id> <id> [--scale k] [--flip] [--lights lights.json] [--no-outline]`
   - 前方が上（y=0 側）のシートは `--flip`（上から見て 180° 回転）
   - 灯は `lights.json` に `[{"kind":"head","box":[x0,x1,y0,y1,z0,z1]}]`（切り詰め・回転後のモデル座標）で指定
   - 既定は輪郭付きで外形が +2px になる。元と同じ外形にしたいときは `--no-outline`（外周の暗い画素は内側の色に置き換わる点に注意）
3. `<id>.json` を作る → 「検証」へ

### C. 写真・イラストから（ボクセルモデル）

1. `python3 $S/pixelize.py <入力画像> <作業>/<id>` で縮小・減色し、色一覧（出現数順）をパレット候補にする
   （背景除去はゲームの取り込みと同じ処理。Node 版は PNG のみ読めるので JPEG は PNG に変換してから）。x8 画像を目視して比率・部品配置を読む
2. 目標外形を決める（車両は実寸 ×10、他はカテゴリの目安）。塗る範囲 = 外形 − 2
3. `cp $S/model_template_vehicle.py <作業>/<id>_model.py` として、パレット・モデル・灯・JSON を書き換える
   （テンプレートは郵便軽バン。Python 版は先頭の `SKILL_SCRIPTS` を `$S` の絶対パスに、Node 版は import パスを `$S/voxel_model.mjs` に直す）
4. `python3 <作業>/<id>_model.py <作業>/<id>` で `<id>_4view.png`・`<id>_lights.png`・`<id>.json` を同時に書き出す。
   ログの「ゲーム内外形」が目標どおりか、spec の寸法と一致するか確認する → 「検証」へ

### 検証（全ルート共通）

```bash
python3 $S/check_source.py <作業>/<id> <作業>/<id>_check --category <category>
```

- ゲームのビルドと同じ処理でスライス化し、`<id>_slices.png`（本番と同じスライス）、`_slices_x6.png`、`_render_topdown.png`（squash 1.0・8 方向。
  ゲーム画面中央の見え方）、`_render_squash075.png`（squash 0.75・8 方向）、`_render_40.png`（基準ショット 40°）、`_icon_x4.png`、
  `_4view_x8.png`、`_lights_overlay_x8.png`（灯火の塗り位置）、`_lights.json`（ゲームに渡る灯火位置）を出す
- 警告を読む: 半透明画素、ビューの寸法不一致、1px 幅の部品（回転でちらつく → 2px 以上に）、灯火マスクの対象外の色・透明部分への塗り、
  spec と表示サイズのずれ、vehicles の spec 必須項目
- 画像を開いて目視し、穴・欠け・向き違い（前後・左右）・灯の位置を確認する。破綻があれば作り直す
- 既存アセット（cook のもの）と見比べるとき: `python3 $S/check_source.py <リポジトリ>/assets_src/vehicles/postvan <出力>`。
  `sprite.slicer: legacy` の既存ソースは blueprint 専用の取り込みなのでスキルでは扱わない

### リポジトリへの組み込み（リポジトリで作業できるとき。できなければ納品時に手順として書く）

1. ソース一式を `assets_src/<category>/<id>/` へ置く（確認用画像やモデルスクリプトは置かない）
2. `npm run assets:generate`（スライス・UI アイコン・黒焦げ差分・atlas メタ・台帳 `assets_manifest.csv` を再生成）と `npm run assets:data`
3. 新しい ID をゲームで使うにはコード側の登録が要る（既存 ID の差し替えなら不要）
   - vehicles: `src/game/GameTypes.ts` の `VehicleCategory`、`src/net/PeerSync.ts` の車種リスト（**末尾に追加**。既存の種別コードを変えない）、
     `src/engine/SpriteStackRenderer.ts` のタイヤ痕サイズ表 `VEHICLE_SKID_SIZE`（回転灯を光らせるなら `SIREN_CATEGORIES` も）、
     出現させるなら `src/game/npc/NpcTrafficManager.ts` 等の出現プール
   - characters / items: `CharacterStackVisuals.ts` の `getRoleAppearance` や `SpriteStackRenderer.ts` の `PICKUP_ITEM_IDS`
   - 色違いだけなら新しい ID は作らず、`<id>_palette.png` に列を足す（docs/specs/asset_procurement_and_pipeline.md §2.4）
4. `npm run type-check` と関連テストで確認する

### 納品

- 成果物（ID_4view.png・ID_lights.png・ID.json）をファイルとして渡す（Claude.ai ではダウンロードできる形で添付する）。
  リポジトリに置いた場合は置いたパスを書く
- ファイルの一覧、ルート（A/B/C）、目標外形と実寸（車両は m）、spec の根拠にした既存車種、
  灯の指定内容、`check_source` の警告とその扱いを書く
- 確認用画像（`_render_squash075.png`・`_render_topdown.png`・`_lights_overlay_x8.png`）を提示する
- ゲームに組み込んでいない場合は「リポジトリへの組み込み」の残作業を書く

## モデリングの指針（車両。塗る範囲 24×41×15 = 外形 26×43×17 の例）

- z0: タイヤ接地部（前後を 1px 短く＝丸み）／ z1: タイヤ＋車体下面（黒）
- z2〜4: タイヤ上部＋下部車体（暗めの色）、前後バンパー（さらに暗い色）
- z5〜8: 車体側面。グリル（前面）、ヘッドライト（前角を回り込む。**灯として登録**）、テールランプ（**灯として登録**）、
  側面ロゴ・ドアノブ・ドア継ぎ目は外周ピクセル（x=1 / x=W−2）に描く
- z9: ボンネット上面（見える上面は明るい色）、ミラー（x=0 / x=W−1。幅の外形に含まれる）
- z10〜12: 窓の層。外周をガラス色、内部はキャビン色。フロントガラスは 1 層ごとに 2px 後退させて傾斜をつける
- z13〜14: 屋根。屋根は長くしすぎない（フロントガラス上端より後ろ）。最上面は明るい色、リブはさらに明るい線
- 共通: 各層の四隅を 1px 削って角を丸める（`body()`）。下ほど暗く上ほど明るく。ホイールは最後に上書きし、外側面にホイールキャップ（白）
- 回転灯: 屋根の 1 層上に 2 層程度で載せ、`lightBox('sirenFlash' | 'sirenRotate', ...)` で登録（層が足りなければ H を増やす）
- 細い部品（アンテナ・ポール）は 2px 以上にする（1px は回転でちらつく）
- 色数は目安 10〜16 色（広告・ラッピングは 24 色まで）。輪郭を付けて書き出せば車体外周の暗色（タイヤ等）はそのまま残る
  （輪郭なし `--no-outline` のときだけ、外周の RGB 平均 < 70 の画素が内側の色へ置き換わる）

### 大型車（箱型トラック・バス等）

- 外形 = 実寸 ×10（例: 3.0×7.9×3.5m の宣伝トラック → 外形 30×79×35、塗る範囲 28×77×33）
- y 配置: 荷台（後ろ側）→ 1px の隙間 → キャブ（前側、前面が y = L−1）。キャブオーバーのフロントガラスはほぼ垂直（4 層ごとに 1px 後退）
- タイヤは直径 ≈ 高さの 30%（円形断面）。前輪は単輪でキャブ中央、後輪はダブルタイヤで荷台後端から約 1/3。前輪まわりはホイールアーチを切り欠く
- 下回り: 燃料タンク、サイドガード、リアバンパー、後面下部のテールランプ（外側から赤・橙・灰。赤の部分を灯として登録）
- 広告面は 2D パネル（行=上から、列=左から）として描いてから外周ピクセルに貼る。+x 側（右側面 x=1…）と −x 側で列の向きを逆にし、
  どちらから見ても文字が読めるようにする。縁取り文字は字間 2px 以上

## スクリプト片

ボクセルモデルの API（Python 版 `voxel_model.py`。Node 版 `voxel_model.mjs` は同名の camelCase）:

```python
import sys; sys.path.insert(0, S)                # S = このスキルの scripts ディレクトリ
from voxel_model import create_model, export_sources
m = create_model(W, L, H)                        # x=0 右側面 / y=L-1 前端 / z=0 接地
m.put(z, x, y, (r, g, b))                        # None で削除
m.rect(z, x0, x1, y0, y1, c)                     # 層 z の矩形（両端含む）
m.box(x0, x1, y0, y1, z0, z1, c)                 # 直方体
m.body(z, y0, y1, c, x0=1, x1=W - 2, round_=True)  # 四隅を丸めた断面
m.light('head' | 'tail' | 'sirenFlash' | 'sirenRotate', z, x, y, c=None)  # 灯の登録（c で色も塗る）
m.light_box(kind, x0, x1, y0, y1, z0, z1, c=None)
export_sources(m, out_dir, id_, json_obj)        # 4view・lights・json を同時に書き出し
```

```js
import { createModel, exportSources } from '<S>/voxel_model.mjs';
const m = createModel(W, L, H);
m.body(z, y0, y1, c, { x0: 1, x1: W - 2, round: true });
m.lightBox(kind, x0, x1, y0, y1, z0, z1, c);
await exportSources(m, { outDir, id, json });
```

4面図に対して灯火マスクを手で塗る（A ルート。Python 版）:

```python
import sys; sys.path.insert(0, S)
import sprite_core as core
sheet = core.read_png(f'{work}/{id_}/{id_}_4view.png')
r = core.measure_four_view_rects(sheet)          # {top, side, front, back} の外接矩形（シート座標）
mask = core.create_canvas(sheet.width, sheet.height)
def paint(view, x0, x1, y0, y1, rgb):            # ビュー内座標（外接矩形の左上 = 0,0、両端含む）
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            core.set_pixel(mask, r[view]['x'] + x, r[view]['y'] + y, (*rgb, 255))
paint('front', 1, 4, 7, 8, (255, 255, 0))        # 前照灯（右）
paint('front', r['front']['width'] - 5, r['front']['width'] - 2, 7, 8, (255, 255, 0))  # 前照灯（左）
paint('back', 1, 2, 8, 10, (255, 0, 0))          # 尾灯
paint('top', 9, 16, 20, 21, (0, 0, 255))         # 回転灯（点滅）
core.write_png(f'{work}/{id_}/{id_}_lights.png', mask)
```

Node 版は `import * as core from '<S>/sprite_core.mjs'` で `core.readPng` / `core.measureFourViewRects` / `core.createCanvas` /
`core.setPixel` / `core.writePng` を同じように使う。

## 付属ツール一覧（すべて `.py` と `.mjs` の両方がある）

| スクリプト | 用途 |
|---|---|
| `check_source` | ソース一式の検証とプレビュー（ゲームのビルドと同じ取り込み・灯火計算） |
| `voxel_model` | ボクセルモデル → 4面図・灯火マスク・JSON の同時書き出し、スライスシート → モデル |
| `model_template_vehicle` | 車両モデルのテンプレート（郵便軽バン、灯・JSON 付き） |
| `slices_to_sources` | 完成品スライスシート → ソース |
| `normalize_4view` | 4面図の表示倍率除去・目標サイズへの縮尺・偶数化 |
| `pixelize` | 参考画像の縮小・減色・パレット抽出 |
| `sprite_core` | 取り込み処理の移植（ライブラリ）。Node 版の PNG 読み書きは `png.mjs`、確認画像の小物は `util.mjs` |
| `verify_parity.mjs` | 保守用（リポジトリ内で実行）。移植とリポジトリの処理、Node 版と Python 版の一致を確認する。ゲーム側の取り込み処理を変えたら `node verify_parity.mjs --python python3` を実行し、ずれたら sprite_core を移植し直す |