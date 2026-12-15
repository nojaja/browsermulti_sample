# スマホ操作方式 案F（`plan_f`）: ゲームパッド配色＋アナログスロットル型

スマホ仮想コントローラ（`TouchOverlay`）の操作方式に、VPad UI 設計ツールで設計した「ゲームパッド配色＋アナログスロットル型」（設計ツール上のプロジェクト ID `gamepad-throttle`）を **案F（`plan_f`）** として追加する。
本書は設計ツールの出力を本ゲームの既存入力（`InputAction` / `InputManager` / `TouchOverlay`）へ読み替えた**正の仕様**である。操作方式全体（案A/B/D/E・設定画面・ホットバー共通仕様）は [multiplayer_and_ui_controls.md](./multiplayer_and_ui_controls.md) §3.3 を参照。

---

## 1. スコープ

### 1.1 対象
* 設定画面「操作方式（スマホ）」（`#sel-touch`）の選択肢に **案F** を追加し、`urban25d_v1_settings.touchControlMode = 'plan_f'` として保存・復元できる。
* 徒歩（`on_foot`）／車両乗車（`in_vehicle`）の 2 状態で表示部品を切り替える。状態の正（SSOT）はゲーム側（ローカルプレイヤーの `vehicleId` 有無 → `TouchOverlay.setInVehicle()`）とし、UI 側で先行遷移しない。
* 左ゾーンの**浮遊原点スティック**（タッチ開始位置を原点とする）、右側の**照準射撃スティック**（徒歩）、乗車時の**アナログスロットル操舵**・押下中後進ボタン（設計書の紫ブレーキ）・クラクション・攻撃ボタン、左右 2 箇所の乗降ボタン、右側インベントリ（ホットバー）。
* 乗車可能車両への接近時の乗降ボタン強調表示（設計書の `contextMode`）。

### 1.2 対象外（設計書にあるが今回は採用しない）
| 設計書の項目 | 扱い |
| :--- | :--- |
| 左利き反転（`state.leftHanded`） | 外部設定の初期値 `false` のまま固定。設定項目は追加しない（将来拡張）。 |
| 黄色サブスティック（`gp_sub_aim`、`state.showAimStick`） | 初期値 `false`（非表示）のまま固定。部品は生成しない（将来拡張）。 |
| `state.floatingStick` / `state.layoutVariant`（tablet/phone） | 案F は常に浮遊原点・単一配列とする。 |
| 付録A のプレビュー用アクター（`player_1` 等） | 設計ツール専用データのため対象外。 |
| `hudClearanceZones` | 上端 52 論理px 帯には部品を置かない配置で満たす（実行時判定は行わない）。 |

---

## 2. 設計書アクション → 既存入力の読み替え

| 設計書の部品 (ID) | 状態 | 設計書アクション | 本ゲームでの実装 | DOM（`data-action`） |
| :--- | :--- | :--- | :--- | :--- |
| 左移動スティック (`gp_move`) | 徒歩 | `onMove → move_or_steer` | `InputManager.setTouchStick(x, y)`（移動＋移動方向照準。既存の徒歩スティックと同じ） | `.touch-left-zone` |
| 左操舵スティック (`ui_move_stick_*`、`moveMode: follow_direction`) | 乗車 | `onMove → move_or_steer` | 同上。乗車時は既存の `TOUCH_DIRECT_STEER` 経路により**倒した方向＝目標進行方向、倒し量 `mag`＝スロットル強度**（アナログスロットル）として車両が追従旋回する | `.touch-left-zone` |
| 照準射撃スティック (`ui_aim_stick_*`) | 徒歩 | `onMove → rotate_vision` / `onOuterHold → fire_manual` | 照準: `setTouchAim(angle)`＋エイム十字 `setTouchAimPreview(true, angle)`（`MOUSE_AIM`）。外周閾値超過中: `setTouchAction(FIRE, true)` | `fire`（`.touch-btn-fire.is-aim-stick`） |
| 攻撃ボタン (`ui_button_*`、`primary`) | 乗車 | `onPress → fire_auto` | 押下中 `FIRE`（車載武器・放水等の既存車両攻撃。連射間隔はゲーム側クールダウン） | `fire` |
| ジャンプボタン (`gp_jump`) | 徒歩 | `onPress → jump` | 押下中 `JUMP_HANDBRAKE`（既存の跳躍ボタンと同じ） | `jump` |
| 紫ブレーキ (`gp_brake`、`holdable`) | 乗車 | `onHold → brake` | **後進ボタンとして読み替える**。押下中は `setTouchReverse(true)`（`TOUCH_REVERSE`）で進行方向を逆転し、離上で前進へ戻す。ハンドブレーキ（`JUMP_HANDBRAKE`）は付与しない | `jump`（乗車時ラベル「↩️ 後進」、押下中 `is-reversing`） |
| クラクション (`gp_horn`) | 乗車 | `onPress → horn` | 押下中 `SPECIAL`（一般車はクラクション、緊急車両はサイレン切替・放水の既存特殊動作） | `horn`（`.touch-btn-horn`） |
| 乗降ボタン 右 (`gp_enter`) / 左 (`ui_button_*`) | 両方 | `onPress → transition_state (toggle on_foot⇔in_vehicle)` | `triggerOneShotAction(ENTER_EXIT)`（乗車/降車の可否はゲーム側が確定） | `enter` / `enter-sub` |
| インベントリスロット (`ui_inventory_slots_*`) | 両方 | `onTap → select_inventory_slot` | 既存ホットバー `#hud-hotbar`（スロットタップで武器選択、3 枠超は横スクロール） | `.hud-hotbar.is-plan-f` |

* 案F では**独立した後進トグルボタン（`reverse`）・案D のサブ跳躍は表示しない**。車両の後退は紫ボタン（押下中後進）で行い、押下中は左スティックの倒した方向へバックで進む（既存の直接操舵の `TOUCH_REVERSE` 経路）。紫ボタン非押下時は `TOUCH_REVERSE` を付与せず、スティックを後方へ倒すと車両がその方向へ旋回しながら前進する。
* 案F の乗車中はハンドブレーキ（`JUMP_HANDBRAKE`）のタッチ操作を持たない。
* キャンバス直接タッチ攻撃（案A 専用）は無効（`allowsCanvasDirectAim() === false`）。
* 基礎動作（操作プリセット）は、タッチ端末では保存済みの操作方式（PC）に関わらず **カジュアル（`casual`）** を適用する（案E と共通。[shadow_sfx_and_casual_controls.md](./shadow_sfx_and_casual_controls.md) §3.1）。

---

## 3. レイアウト（基準論理解像度 760 × 440、横向き固定）

### 3.1 スケーリングとアンカー
* 論理 1px の実寸 `u = min(画面幅 / 760, 画面高さ / 440)`（短辺基準スケール）。CSS では `.touch-overlay.is-plan-f` をサイズコンテナ（`container-type: size`）とし、`--vpad-u: min(100cqw / 760, 100cqh / 440)` で求める（スマホ縦持ち時の 90 度回転表示でも回転後の論理サイズに追従する）。
* 設計書のセーフエリア（top=10, right=14, bottom=10, left=14）は各部品オフセットに織り込み済みのため、追加オフセットは `extraSafe = max(0, env(safe-area-inset-*) - designSafe × u)` とする（CSS 変数 `--vpad-l` / `--vpad-r` / `--vpad-b`）。
* 左下アンカー＝`(extraSafe.left, 画面下端 - extraSafe.bottom)`、右下アンカー＝`(画面右端 - extraSafe.right, 画面下端 - extraSafe.bottom)`。設計書プレビューの左ノッチ帯（x=42）は実機の `safe-area-inset-left` に相当するものとして扱う。

### 3.2 部品配置（アンカーからの中心オフセット、単位は論理px）

| 部品 | アンカー | 中心オフセット (x, y) | サイズ | 表示状態 |
| :--- | :--- | :--- | :--- | :--- |
| 左スティック タッチ領域 | 左下 | 左上 `(0, -380)` | 334 × 380 | 両方 |
| 左スティック 初期位置 | 左下 | `(114, -104)` | 外周 r=56、ノブ r=23 | 両方 |
| 左乗降ボタン | 左下 | `(40, -176)` | r=22 | 両方 |
| 照準射撃スティック / 攻撃ボタン | 右下 | `(-100, -104)` | r=56 | 両方（徒歩は照準スティック、乗車は攻撃ボタン） |
| ジャンプ / クラクション | 右下 | `(-184, -56)` | r=25 | ジャンプ＝徒歩、クラクション＝乗車 |
| 後進（紫ブレーキ） | 右下 | `(-40, -44)` | r=20 | 乗車 |
| 右乗降ボタン | 右下 | `(-40, -176)` | r=22 | 両方 |
| インベントリ（ホットバー） | 右下 | `(-160, -200)` | 148 × 52（3 枠表示・最大 6 枠、横スクロール） | 両方（スマホ表示時のみ。PC 表示時は従来の中央下） |

* インベントリ（`#hud-hotbar`）は `TouchOverlay` 外の HUD レイヤーに属するため、サイズコンテナ単位を使わず論理px＝CSS px 固定で配置する（`right: env(safe-area-inset-right) + 86px`、`bottom: env(safe-area-inset-bottom) + 174px`、`max-width: 148px`）。
* 乗降ボタン・各ボタンは左スティックのタッチ領域と重なるが、ボタンを優先してヒットさせる（DOM 上で左ゾーンより手前に置く）。
* ラベル: 乗降「🚗 乗車」/「🚶 降車」、ジャンプ「🦘 跳躍」、後進（紫ブレーキ）「↩️ 後進」、クラクション「🔊 ホーン」、照準射撃・攻撃「◎ 攻撃」。配色・透過率等の演出は既存デザイン（`styles.css`）に委ねる。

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
* 後進（紫ブレーキ）: 押下でポインタをキャプチャし、離上・キャンセルまで `setTouchReverse(true)`（領域外へスライドしても継続）。離上で `setTouchReverse(false)`。徒歩⇔乗車切替・方式切替時も後進を解除する。
* クラクション: 押下中 `SPECIAL`。

### 4.4 状態遷移時の入力キャンセル
徒歩⇔乗車が切り替わった時点（`setInVehicle` の値変化）で、操作中の入力を張り付かせないよう以下を即時解除する。
* 左スティック: ポインタ追跡を解除し、ニュートラル通知・外周を初期位置へ戻す（徒歩スティックと操舵スティックは別部品扱い）。
* 照準射撃スティック: 既存の `resetFireStick()`（照準・エイム十字解除）。
* `FIRE` / `JUMP_HANDBRAKE` / `SPECIAL` のタッチ押下ビット: 解除（リリース相当）。
* 紫ボタンによる後進: `resetBrakeStick()` で後進（`TOUCH_REVERSE`）・`is-reversing` を解除し、ポインタ追跡も解除する。

### 4.5 乗車可能車両への接近強調（`contextMode`）
* ゲーム側は毎フレーム、ローカルプレイヤーが徒歩かつ乗車可能車両（乗車判定と同じ「車体 OBB 外周から 2.2m 以内・非爆発・非列車」）に近いかを判定し、`TouchOverlay.setNearEnterableVehicle(near)` で供給する（設計書の `near('vehicle', 105)` に相当）。
* 徒歩かつ接近中のみ、左右の乗降ボタンへ `is-context` クラスを付与して強調表示する（乗車中は付与しない）。本強調は全操作方式に共通で適用する（[multiplayer_and_ui_controls.md](./multiplayer_and_ui_controls.md) §3.3「乗降ボタン」）。

---

## 5. 操作ガイド
タッチ端末の操作ガイド（`getControlHelpRows(preset, true, 'plan_f')`）は、攻撃・跳躍行を次に置き換える。
* 狙って攻撃: 「◎ 照準スティックを外側まで倒すと連射」
* ジャンプ / ブレーキ: 「🦘 跳躍（乗車時は右下 ↩️ 後進を押している間バック / 🔊 ホーン）」

---

## 6. 受け入れ条件
- [ ] `normalizeTouchControlMode('plan_f') === 'plan_f'`、設定画面 `#sel-touch` の選択肢が `plan_a, plan_b, plan_d, plan_e, plan_f` の順で、`plan_f` を保存・読込できる。
- [ ] 案F 徒歩時: `is-plan-f` クラス、後進・サブ跳躍・クラクション非表示、乗降ボタン 2 箇所表示、攻撃ボタンが照準スティック（`is-aim-stick`）、キャンバス直接タッチ攻撃は無効。
- [ ] 左スティック: 初期位置から離れた位置のタッチで外周がタッチ位置へ移動し、その位置を原点とした入力になる。離上でニュートラル・初期位置に戻る。
- [ ] 照準スティック: タッチのみ／デッドゾーン内では射撃しない。`0.14 ≤ mag < 0.62` は照準のみ、`mag ≥ 0.62` で射撃。射撃後にデッドゾーンへ戻すと射撃停止し照準角を保持。離上で全解除。
- [ ] 乗車時: クラクション（`SPECIAL`）・攻撃（`FIRE`）が押下中のみ有効、独立した後進トグルボタン非表示、乗降ラベルは降車。
- [ ] 乗車時の紫ボタン（「↩️ 後進」）は押下中のみ `TOUCH_REVERSE`（`JUMP_HANDBRAKE` は付与しない）、離上で解除。後進中に降車すると後進が解除される。徒歩時の同ボタンは跳躍（`JUMP_HANDBRAKE`）。
- [ ] 徒歩⇔乗車の切替時、左スティック入力・押下中ボタン入力が即時ニュートラル／解除される。
- [ ] 徒歩で乗車可能車両に接近中のみ乗降ボタンが `is-context` になる。`VehicleDriveController.hasEnterableVehicleNear()` は乗車判定と同じ範囲で真になる。
- [ ] `styles.css`: `.touch-overlay.is-plan-f` がサイズコンテナで `--vpad-u` を定義し、`.hud-hotbar.is-plan-f` の配置変更はモバイル用メディアクエリ内に限定される。
- [ ] 操作ガイドが案F 用の行を返す。
- [ ] タッチ端末で案E / 案F 選択中は、保存済みの操作方式（PC）が `type1` でも入力プリセットが `casual` になり、保存値は書き換わらない。他方式へ戻すと保存値のプリセットに戻る。タッチ端末でない PC では変わらない。
