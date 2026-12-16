# スマホ操作方式 案F（`plan_f`）: ゲームパッド配色＋アナログスロットル型

スマホ仮想コントローラ（`TouchOverlay`）の操作方式に、VPad UI 設計ツールで設計したゲームパッド配色の仮想パッド（設計ツール上のプロジェクト ID `gamepad-throttle`）を **案F（`plan_f`）** として追加する。
本書は設計ツールの出力を本ゲームの既存入力（`InputAction` / `InputManager` / `TouchOverlay`）へ読み替えた**正の仕様**である。操作方式全体（案A/B/D/E・設定画面・ホットバー共通仕様）は [multiplayer_and_ui_controls.md](./multiplayer_and_ui_controls.md) §3.3 を参照。

### 改訂履歴
| 版 | 元にした設計書 | 主な変更 |
| :--- | :--- | :--- |
| 初版 | 設計書 第13版「ゲームパッド配色＋アナログスロットル型」 | 案F を追加。紫ブレーキ（`gp_brake`）を押下中後進として読み替え。 |
| 第2版 | 設計書 第15版「ゲームパッド配色＋インベントリスロット型」 | 配置を 4 色クラスタ＋ピル型乗降ボタンへ変更。紫ブレーキ（`BRK`）はハンドブレーキ、新設の紫ボタン（`REV`）を押下中後進とする。アンカー原点を画面端（x=0）へ変更し、ノッチ除外のスケーリング規約へ更新。 |
| 第3版 | 設計書 第15版 | 配置を CSS の手計算値から、設計書の解決手順（アンカー起点 + 相対座標 × scale）を実行時に適用する方式へ変更（§3.1）。インベントリも同じ解決結果・スロット規約で配置。 |
| 第4版 | 設計書 第15版 | 左移動/操舵スティックを徒歩・乗車で同一部品（`gp_move` + `stateOverrides`）として扱い、乗降時に操作を継続する（§4.4）。 |

---

## 1. スコープ

### 1.1 対象
* 設定画面「操作方式（スマホ）」（`#sel-touch`）の選択肢に **案F** を追加し、`urban25d_v1_settings.touchControlMode = 'plan_f'` として保存・復元できる。
* 徒歩（`on_foot`）／車両乗車（`in_vehicle`）の 2 状態で表示部品を切り替える。状態の正（SSOT）はゲーム側（ローカルプレイヤーの `vehicleId` 有無 → `TouchOverlay.setInVehicle()`）とし、UI 側で先行遷移しない。
* 左ゾーンの**浮遊原点スティック**（タッチ開始位置を原点とする。徒歩・乗車で同一部品）、右側の**照準射撃スティック**（徒歩）、乗車時の**アナログスロットル操舵**・押下中後進ボタン（設計書の `REV`）・ハンドブレーキボタン（設計書の紫ブレーキ `BRK`）・クラクション・攻撃ボタン、左右 2 箇所のピル型乗降ボタン、右上側のインベントリ（ホットバー）。
* 乗車可能車両への接近時の乗降ボタン強調表示（設計書の `contextMode`）。

### 1.2 対象外（設計書にあるが今回は採用しない）
| 設計書の項目 | 扱い |
| :--- | :--- |
| 左利き反転（`state.leftHanded`） | 外部設定の初期値 `false` のまま固定。設定項目は追加しない（将来拡張）。 |
| 黄色サブスティック（`gp_sub_aim`、`state.showAimStick`） | 初期値 `false`（非表示）のまま固定。部品は生成しない（将来拡張）。 |
| 付録A のプレビュー用アクター（`player_1` 等） | 設計ツール専用データのため対象外。 |
| `hudClearanceZones`（上端 52 論理px 帯） | 帯に部品を置かない配置で満たす（実行時判定は行わない）。左乗降ボタンの `ignoreHudClearance: true` は配置上帯と重ならないため影響しない。 |
| 中段アンカー（`middle-left` / `middle-center` / `middle-right`） | 設計書第15版で追加されたが、案F の部品は下端アンカー（`left` / `right`）のみを使うため実装しない。 |

---

## 2. 設計書アクション → 既存入力の読み替え

| 設計書の部品 (ID) | 状態 | 設計書アクション | 本ゲームでの実装 | DOM（`data-action`） |
| :--- | :--- | :--- | :--- | :--- |
| 左移動/操舵スティック (`gp_move`) | 徒歩 | `onMove → move_or_steer` | `InputManager.setTouchStick(x, y)`（移動＋移動方向照準。既存の徒歩スティックと同じ） | `.touch-left-zone` |
| 同上（`stateOverrides`: 乗車時 `STEER`・`moveMode: follow_direction`） | 乗車 | `onMove → move_or_steer` | 同上。乗車時は既存の `TOUCH_DIRECT_STEER` 経路により**倒した方向＝目標進行方向、倒し量 `mag`＝スロットル強度**（アナログスロットル）として車両が追従旋回する | `.touch-left-zone` |
| 照準射撃スティック (`ui_aim_stick_*`) | 徒歩 | `onMove → rotate_vision` / `onOuterHold → fire_manual` | 照準: `setTouchAim(angle)`＋エイム十字 `setTouchAimPreview(true, angle)`（`MOUSE_AIM`）。外周閾値超過中: `setTouchAction(FIRE, true)` | `fire`（`.touch-btn-fire.is-aim-stick`） |
| 車両攻撃 (`ui_button_mxm2h3mt_0`、`primary`) | 乗車 | `onPress → fire_auto` | 押下中 `FIRE`（車載武器・放水等の既存車両攻撃。連射間隔はゲーム側クールダウン） | `fire` |
| 赤ジャンプボタン (`gp_jump`) | 徒歩 | `onPress → jump` | 押下中 `JUMP_HANDBRAKE`（既存の跳躍ボタンと同じ） | `jump` |
| 紫ブレーキ Copy (`ui_button_mxoujna1_0`、`REV`、注釈 `REVERSE`、`holdable`) | 乗車 | `onHold → brake` | **後進ボタンとして読み替える**。押下中は `setTouchReverse(true)`（`TOUCH_REVERSE`）で進行方向を逆転し、離上で前進へ戻す。ハンドブレーキ（`JUMP_HANDBRAKE`）は付与しない。徒歩時の跳躍ボタンと同位置のため、同じ DOM ボタンを状態で切り替える | `jump`（乗車時ラベル「↩️ 後進」、押下中 `is-reversing`） |
| 紫ブレーキ (`gp_brake`、`BRK`、`holdable`) | 乗車 | `onHold → handbrake` | 押下中 `JUMP_HANDBRAKE`（車両時はハンドブレーキ／ドリフト。既存の乗車時ブレーキボタンと同じ） | `handbrake`（`.touch-btn-handbrake`、ラベル「🛑 ブレーキ」） |
| クラクション (`gp_horn`) | 乗車 | `onPress → horn` | 押下中 `SPECIAL`（一般車はクラクション、緊急車両はサイレン切替・放水の既存特殊動作） | `horn`（`.touch-btn-horn`） |
| 乗降ボタン 右 (`gp_enter`) / 左 (`ui_button_mxlyi7v4_0`) | 両方 | `onPress → transition_state (toggle on_foot⇔in_vehicle)` | `triggerOneShotAction(ENTER_EXIT)`（乗車/降車の可否はゲーム側が確定） | `enter` / `enter-sub` |
| インベントリスロット (`ui_inventory_slots_*`) | 両方 | `onTap → select_inventory_slot` | 既存ホットバー `#hud-hotbar`（スロットタップで武器選択、3 枠超は横スクロール） | `.hud-hotbar.is-plan-f` |

* 設計書の `brake`（スロットル抑制）と `handbrake` は、本ゲームでは前者を**押下中後進**（ユーザー指定の読み替え）、後者を既存の `JUMP_HANDBRAKE` に割り当てる。
* 案F では**独立した後進トグルボタン（`reverse`）・案D のサブ跳躍は表示しない**。車両の後退は `REV` ボタン（押下中後進）で行い、押下中は左スティックの倒した方向へバックで進む（既存の直接操舵の `TOUCH_REVERSE` 経路）。`REV` 非押下時は `TOUCH_REVERSE` を付与せず、スティックを後方へ倒すと車両がその方向へ旋回しながら前進する。
* キャンバス直接タッチ攻撃（案A 専用）は無効（`allowsCanvasDirectAim() === false`）。
* 基礎動作（操作プリセット）は、タッチ端末では保存済みの操作方式（PC）に関わらず **カジュアル（`casual`）** を適用する（案E と共通。[shadow_sfx_and_casual_controls.md](./shadow_sfx_and_casual_controls.md) §3.1）。

---

## 3. レイアウト（基準論理解像度 760 × 440、横向き固定）

### 3.1 実行時のレイアウト解決（設計書 §1 の規約 1〜4 をそのまま実装）
各部品の位置・寸法は CSS の固定値ではなく、**実行時に設計書の手順で解決する**（`src/game-app/input/vpadLayout.ts`）。
1. **有効領域とスケール**（`notchPolicy: exclude`）: `usableW = realW - osNotch.left - osNotch.right`、`usableH = realH - osNotch.top - osNotch.bottom`、`scale = min(usableW / 760, usableH / 440)`（`resolveVpadFrame`）。
2. **残余セーフエリア**: `extraSafe = max(0, (osSafeArea - osNotch) - designSafeArea × scale)`（`designSafeArea` = top 10, right 14, bottom 10, left 14）。
3. **アンカー起点**: `usableLeft = osNotch.left + extraSafe.left`、`usableRight = realW - osNotch.right - extraSafe.right`、`usableTop` / `usableBottom` も同様、中央系は有効領域の中心。9 アンカー（`top-left` / `top-center` / `top-right` / `middle-*` / `left` / `center` / `right`）を解決する。
4. **部品本体**（中心基準）: 中心 `(anchorX + x × scale, anchorY + y × scale)`、寸法 `w × scale`・`h × scale`（`resolveVpadPart`）。**touchArea**（左上基準）: 左上 `(anchorX + x × scale, anchorY + y × scale)`（`resolveVpadTouchArea`）。

本ゲームでの入力値と適用:
* `realW` / `realH` はタッチオーバーレイ（画面全体の `position: fixed` 要素）の実寸 `clientWidth` / `clientHeight`。スマホ縦持ちの 90 度回転表示中も回転後のローカル寸法になる。
* `osNotch` / `osSafeArea` は `env(safe-area-inset-*)` を padding に持つ不可視の計測要素（`.touch-safe-area-probe`）から読み取る。CSS ではノッチとホームバー等を区別できないため**セーフエリア全量を `osNotch` とみなす**（このとき `extraSafe` は 0）。90 度回転表示中は端末の辺をローカル座標の辺へ読み替える（ローカル左＝端末上、右＝端末下、上＝端末右、下＝端末左。`insetsForRotatedView`）。
* `TouchOverlay.relayout()` が解決結果を各要素のインラインスタイル（`position: absolute` と `left` / `top` / `width` / `height`）として適用し、論理 1px の実寸をルートの CSS 変数 `--vpad-u` に設定する（ノブ寸法・角丸などの見た目用）。スティック外周は左ゾーン（touchArea）内の相対位置へ変換して適用する。
* インベントリ（`#hud-hotbar`）は `TouchOverlay` 外の HUD レイヤーにあるため、`TouchOverlay.getInventoryPlacement()` の解決結果を `MatchHudUpdater.applyHotbarPlacement()` が適用する（`position: fixed`、`--vpad-u` も設定）。
* 再解決のタイミング: 操作方式の変更、回転状態の変更、HUD 構築時、画面サイズ変更（`resize` / `orientationchange`）、設定画面での即時反映時（`GameApp.applyTouchLayout()`）。
* 案F 以外の方式、またはオーバーレイ非表示（実寸 0。PC 表示）のときはインライン配置と `--vpad-u` を解除し、スタイルシートの配置に戻す。

### 3.2 部品配置（アンカーからの中心オフセット、単位は論理px）

| 部品 | アンカー | 中心オフセット (x, y) | サイズ | 表示状態 |
| :--- | :--- | :--- | :--- | :--- |
| 左スティック タッチ領域 | 左下 | 左上 `(0, -380)` | 334 × 380 | 両方 |
| 左スティック 初期位置 | 左下 | `(78, -140)` | 外周 r=56、ノブ r=23 | 両方（乗車時ラベル STEER 相当） |
| 左乗降ボタン | 左下 | `(54, -236)` | ピル型 80 × 30 | 両方 |
| 右乗降ボタン | 右下 | `(-64, -236)` | ピル型 80 × 30 | 両方 |
| インベントリ（ホットバー） | 右下 | `(-100, -296)` | 148 × 52（3 枠表示・最大 6 枠、横スクロール） | 両方（スマホ表示時のみ。PC 表示時は従来の中央下） |
| 照準射撃スティック / 攻撃ボタン | 右下 | `(-100, -140)` | r=56 | 両方（徒歩は照準スティック、乗車は攻撃ボタン） |
| ジャンプ / 後進（`REV`） | 右下 | `(-52, -56)` | r=32 | ジャンプ＝徒歩、後進＝乗車 |
| ハンドブレーキ（紫ブレーキ `BRK`） | 右下 | `(-136, -56)` | r=32 | 乗車 |
| クラクション | 右下 | `(-136, -236)` | r=32 | 乗車 |

* 上表の値は設計書の `transform` をそのまま転記したもの（`PLAN_F_LAYOUT`）であり、外接矩形の端への換算はランタイムの解決処理に任せる（手計算した端の値をスタイルシートへ書かない）。
* 基準解像度等倍（760 × 440、セーフエリア 0）では、解決結果の中心が設計書 §3 の絶対座標（例: 跳躍 `(708, 384)`、ハンドブレーキ `(624, 384)`、クラクション `(624, 204)`、右乗降 `(696, 204)`、インベントリ `(660, 144)`）と完全一致する。
* インベントリの内部は設計書のスロット規約（バー 148 × 52、余白 4、間隔 4、スロット 44 × 44）を論理px × `--vpad-u` で適用する（3 枠表示、4 枠以上は横スクロール）。
* 乗降ボタンは左スティックのタッチ領域と重なるが、ボタンを優先してヒットさせる（DOM 上で左ゾーンより手前に置く）。
* ラベル: 乗降「🚗 乗車」/「🚶 降車」、ジャンプ「🦘 跳躍」、後進（`REV`）「↩️ 後進」、ハンドブレーキ（`BRK`）「🛑 ブレーキ」、クラクション「🔊 ホーン」、照準射撃・攻撃「◎ 攻撃」。配色は設計書に合わせ、跳躍＝赤、後進・ハンドブレーキ＝紫、クラクション・乗降＝灰、攻撃＝緑、スティック＝青とする。透過率等の演出は既存デザイン（`styles.css`）に委ねる。

---

## 4. 操作挙動

### 4.1 左スティック（浮遊原点）
1. 左タッチ領域内の `pointerdown` で、**タッチ開始位置をスティック原点**とし、スティック外周（`.touch-stick-base`）をその位置へ移動表示する（原点はタッチ開始位置に固定し、指を追うリーシュ追従は行わない）。
2. 半径 `r` は外周要素の表示半径（`幅 / 2`、0 の場合は既定 52px）とし、ドラッグ量を `r` でクランプしたベクトル `(kx / r, ky / r)` を `setTouchStick` へ渡す。デッドゾーン・リマップは `InputManager` 既存仕様に従う。
3. 指がタッチ領域外へ出ても離上まで追従する（ポインタキャプチャ）。
4. 離上・キャンセル時はニュートラル（`setTouchStick(0, 0)`）を通知し、外周・ノブを初期位置へ戻す。
5. 90 度回転表示中は、外周の移動量・ドラッグ量とも既存の `mapPointerOffsetToStick` でローカル座標へ変換する。

### 4.2 照準射撃スティック（徒歩）
* 中心からの距離 `dist`、外周半径 `R`（ボタン表示半径）から `mag = min(1, dist / R)` を求める。
* `mag < 0.14`（デッドゾーン）: 射撃しない。**このタッチ中に一度でも照準していれば直前の照準角を保持**（`setTouchAim(前回角)`・エイム十字も前回角）し、未照準なら照準を解除してエイム十字のみ表示する。
* `0.14 ≤ mag < 0.62`: 倒した方向へ照準（`MOUSE_AIM`）・エイム十字を更新し、射撃しない。
* `mag ≥ 0.62`（`outerFireThreshold`）: 照準を更新しつつ、閾値以上の間は `FIRE` を継続する（連射間隔は武器クールダウン）。
* 離上で `FIRE` 解除・照準解除・エイム十字非表示。照準解除後の向きは既存仕様どおり移動方向追従に戻る。
* ノブは外周半径 `R` までクランプして表示する。

### 4.3 乗車時のボタン
* 攻撃: 押下中 `FIRE`、離上で解除（スティック化しない）。
* 後進（`REV`）: 押下でポインタをキャプチャし、離上・キャンセルまで `setTouchReverse(true)`（領域外へスライドしても継続）。離上で `setTouchReverse(false)`。徒歩⇔乗車切替・方式切替時も後進を解除する。
* ハンドブレーキ（`BRK`）: 押下中 `JUMP_HANDBRAKE`、離上・キャンセル・領域外への離脱で解除。後進ボタンと同時押しできる（後進しながらのブレーキ）。
* クラクション: 押下中 `SPECIAL`。

### 4.4 状態遷移時の入力キャンセル
設計書の入力キャンセル規約（§4-6）は、操作中の部品が**非表示になった場合のみ**を対象とする。徒歩⇔乗車が切り替わった時点（`setInVehicle` の値変化）で、非表示になる部品の入力を張り付かせないよう以下を即時解除する。
* **左移動/操舵スティック（`gp_move`）は解除しない。** 徒歩・乗車の両方で表示される基本レイヤー（`layer_default`）の同一部品であり、乗車時は `stateOverrides` でラベル（`STEER`）と `moveMode: follow_direction` を上書きするだけのため、ポインタ追跡・浮遊原点・入力値を維持し、同じ指のまま移動→操舵（またはその逆）へ操作を継続する（例: 押し続けたまま乗車すると、そのままアナログスロットルで発進する）。離上・キャンセル時のみニュートラルへ戻す。
* 照準射撃スティック: 既存の `resetFireStick()`（照準・エイム十字解除）。
* `FIRE` / `JUMP_HANDBRAKE`（跳躍・ハンドブレーキ） / `SPECIAL` のタッチ押下ビット: 解除（リリース相当）。
* 後進（`REV`）: `resetBrakeStick()` で後進（`TOUCH_REVERSE`）・`is-reversing` を解除し、ポインタ追跡も解除する。

### 4.5 乗車可能車両への接近強調（`contextMode`）
* ゲーム側は毎フレーム、ローカルプレイヤーが徒歩かつ乗車可能車両（乗車判定と同じ「車体 OBB 外周から 2.2m 以内・非爆発・非列車」）に近いかを判定し、`TouchOverlay.setNearEnterableVehicle(near)` で供給する（設計書の `near('vehicle', 105)` に相当）。
* 徒歩かつ接近中のみ、左右の乗降ボタンへ `is-context` クラスを付与して強調表示する（乗車中は付与しない）。本強調は全操作方式に共通で適用する（[multiplayer_and_ui_controls.md](./multiplayer_and_ui_controls.md) §3.3「乗降ボタン」）。

---

## 5. 操作ガイド
タッチ端末の操作ガイド（`getControlHelpRows(preset, true, 'plan_f')`）は、攻撃・跳躍行を次に置き換える。
* 狙って攻撃: 「◎ 照準スティックを外側まで倒すと連射」
* ジャンプ / ブレーキ: 「🦘 跳躍（乗車時は右下 ↩️ 後進を押している間バック / 🛑 ブレーキ / 🔊 ホーン）」

---

## 6. 受け入れ条件
- [ ] `normalizeTouchControlMode('plan_f') === 'plan_f'`、設定画面 `#sel-touch` の選択肢が `plan_a, plan_b, plan_d, plan_e, plan_f` の順で、`plan_f` を保存・読込できる。
- [ ] 案F 徒歩時: `is-plan-f` クラス、後進トグル・サブ跳躍・クラクション・ハンドブレーキ非表示、乗降ボタン 2 箇所表示、攻撃ボタンが照準スティック（`is-aim-stick`）、キャンバス直接タッチ攻撃は無効。
- [ ] 左スティック: 初期位置から離れた位置のタッチで外周がタッチ位置へ移動し、その位置を原点とした入力になる。離上でニュートラル・初期位置に戻る。
- [ ] 照準スティック: タッチのみ／デッドゾーン内では射撃しない。`0.14 ≤ mag < 0.62` は照準のみ、`mag ≥ 0.62` で射撃。射撃後にデッドゾーンへ戻すと射撃停止し照準角を保持。離上で全解除。
- [ ] 乗車時: クラクション（`SPECIAL`）・攻撃（`FIRE`）・ハンドブレーキ（`JUMP_HANDBRAKE`、「🛑 ブレーキ」）が押下中のみ有効、独立した後進トグルボタン非表示、乗降ラベルは降車。
- [ ] 乗車時の後進ボタン（「↩️ 後進」）は押下中のみ `TOUCH_REVERSE`（`JUMP_HANDBRAKE` は付与しない）、離上で解除。後進中に降車すると後進が解除される。徒歩時の同ボタンは跳躍（`JUMP_HANDBRAKE`）。
- [ ] 徒歩⇔乗車の切替時、左移動/操舵スティックは入力・浮遊原点・ポインタ追跡を維持して同じ指のまま操作を継続でき（離上でニュートラル）、非表示になる部品の押下中ボタン入力（跳躍・ハンドブレーキ・クラクション・攻撃・後進）は即時解除される。他方式へ切り替えるとハンドブレーキボタンは非表示になる。
- [ ] 徒歩で乗車可能車両に接近中のみ乗降ボタンが `is-context` になる。`VehicleDriveController.hasEnterableVehicleNear()` は乗車判定と同じ範囲で真になる。
- [ ] レイアウト解決: 760 × 440・セーフエリア 0 で全部品の中心が設計書 §3 の絶対座標と一致し、左スティックのタッチ領域は `(0, 60, 334, 380)`。ノッチがある場合は有効領域で短辺基準スケールを求め、アンカーは有効領域の端を起点とする。残余セーフエリアは `designSafeArea × scale` を超えた分だけ内側へ寄せる。90 度回転表示中はセーフエリアの辺を読み替える。
- [ ] `TouchOverlay.relayout()`: 案F かつ表示中は解決結果を各部品へ絶対配置し `--vpad-u` を設定する（画面サイズに比例して拡大）。他方式・非表示では解除する。ホットバーは `applyHotbarPlacement()` で同じ解決結果に置かれ、スロット寸法（余白 4・間隔 4・スロット 44）は `--vpad-u` 基準で、モバイル用メディアクエリ内に限定される。
- [ ] 操作ガイドが案F 用の行を返す。
- [ ] タッチ端末で案E / 案F 選択中は、保存済みの操作方式（PC）が `type1` でも入力プリセットが `casual` になり、保存値は書き換わらない。他方式へ戻すと保存値のプリセットに戻る。タッチ端末でない PC では変わらない。
