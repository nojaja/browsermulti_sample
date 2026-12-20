# v3 マップ仕様変更・エディタ機能拡充 設計記録 (v0.1.0)

## 1. 変更概要と設計判断

1. **v3 マップスキーマ統合 (`src/domain/schema/mapSchema.ts`)**
   - `spec.width` / `spec.height` を廃止し、`spec.chunksX` / `spec.chunksY` へ統合。
   - ルートの `seed` と `spec.seed` を `spec.seed` のみへ統合。
   - バイオーム定義をランタイムハードコードから `spec.biomes`（複数種類のバイオーム定義配列）へ移行。
   - チャンク単位のバイオーム割り当てを `chunkBiomes` (`Record<string, string>`) で管理。
   - `EdgeGeometryKind` から `'orthogonal'`（カギ線）を廃止し、`'line' | 'spline'` のみとする（フェールバック・データ移行なし、`assets/map/v3/*.json` も同時に修正）。
2. **標高変化量 (`ELEVATION_STEP_METERS`)**
   - `src/map/MapTypes.ts` の `ELEVATION_STEP_METERS` を `1.5` から `0.5` へ変更し、より滑らかな地形表現を可能にする。
3. **自動生成オブジェクトの廃止 (`src/domain/placement/objects.ts`)**
   - 街灯・信号機・自販機・武器アイテムの自動生成ロジックおよび `suppressedObjectIds` を完全廃止し、すべて `objects`（エディタの Object レイヤー手動配置）へ一本化。
4. **エディタ機能の拡充 (`src/editor/`)**
   - ミニ表示対応ナビゲーションドロワーによる「メタ情報編集」「2D編集」「3D簡易プレビュー」の切り替え。
   - メタ情報編集ビュー（`spec`・`biomes`・`style` の編集）とヘッダのサイズ入力廃止。
   - `chunk` レイヤー追加（`tile` と同等の操作性でチャンク別バイオーム設定）。
   - 左ペインを `object` レイヤー専用化し、建物スタンプを配置オブジェクト種別「その他アセット (`other_asset`)」へ統合。
   - 配置オブジェクトの向き (`rotationRad`) 設定と 2D 向き表示、高さモード (`terrain` / `manual`) 設定、武器アイテムの武器種別 (`weaponId`) 設定。
   - 2D 編集での `Delete` キー削除とプロパティパネルの削除ボタン新設。
   - グラフ層の直線・曲線における半透明中間操作点表示・ドラッグ実体化による複数操作点変形。

## 2. 受け入れ条件

- `assets/map/v3/*.json` 全 6 ファイルが新スキーマ（`spec.chunksX/Y/seed/biomes`、`orthogonal` なし、`suppressedObjectIds` なし）に準拠していること。
- `scripts/cli_pipeline.ts` および `scripts/build_v3_maps.mjs` が新スキーマで正常動作すること。
- 共通ドメイン・ランタイム・エディタ・CLI の単体テストが新規要件を含めてすべてパスすること。
- `npm run qa` の全品質ゲートが設定変更・除外なしで通過すること。

## 3. 2026-12-05 追加改修（7 項目）

1. **壁ずり移動**
   - 徒歩（プレイヤー・NPC）は建物ポリゴン・段差・高架バリア等で `isPointBlocked` に当たった場合、X/Y 軸個別判定に加え角度探索（±15°〜±75°）で壁沿いへ滑らかにスライド移動する（直角衝突のみ停止）。
   - 車両は建物・壁面 SAT 衝突解決時に横方向減衰や車体向きが壁方向のまま張り付かないよう、接線方向へ車体向きと速度を誘導して壁ずり走行を行う。
2. **エディタ 3D 簡易プレビューのカメラ回転・角度変更と座標表示**
   - `PreviewCameraRig` の `free` モード（斜め 33°）に方位角 `yaw`・俯角 `pitch` を持たせ、エディタ 3D 簡易プレビューで**左ドラッグ**により注視点中心の回転（ヨー）＋角度変更（チルト）、**右ドラッグ**によりマップの平行移動（パン）を行う。
   - 回転方向はマウス位置がビューポートの上半分か下半分かに応じて符号を調整し、マウス移動と逆方向に回転しない直感的な操作とする。また、`freeHeight` はカメラ〜注視点の距離として扱い、角度（チルト）を変更してもズーム距離が変化しないようにする。
   - `h` キー押下でホームポジション（他カメラモードと同じ回転角度 `yaw = 0` および初期チルト角）へリセットする。
   - 3D 簡易プレビュー上でマウス位置から地形表面との交点 $(x, y)$ を求め、画面左下 `#status-coords` をリアルタイム更新する。
3. **バイオーム定義 (`spec.biomes`) の NPC 人数指定への完全移行**
   - `pedDensity` / `pedMultiplier` および 1000 分率の `*Ratio` を廃止し、`civilianCount` を含む 6 種別（`civilianCount`, `policePedCount`, `carthiefCount`, `muggerCount`, `sideBySideWalkerCount`, `hansyaCharCount`）の**目標人数**で指定する方式へ完全移行する。ランタイムの従来 `ped_density` フォールバック処理は削除する。
4. **信号機のプロシージャル生成化と配置物レイヤー廃止**
   - 配置物レイヤーの `traffic_light` を廃止し、`src/domain/road/trafficSignals.ts` による交差点プロシージャル生成（`layer4PropPlacements` および `trafficLightZones` / `LaneNetwork`）へ一本化。
5. **高架橋の標高 10m 区切り変更と異種高架の立体交差 (+10m)**
   - `MapEdge.viaductHeightMeters`（最小 10m・10m 区切り）を追加し、`SelectionDetailPanel` から変更可能とする。
   - 異なる `kind` の高架橋同士が同高度で交差する際、片方を交差点付近で更に `+10m` 嵩上げして立体交差させる（`src/domain/road/viaductHeight.ts`）。

## 4. 2026-12-06 追加改修（品質・操作性・AI・描画・同期改善）

1. **エディタ 3D 簡易プレビューカメラ（`free` モード）操作性変更**
   - 左ドラッグで回転（ヨー）＋角度変更（チルト）、右ドラッグでパン移動、`h` キーでホームポジション（`yaw = 0`、初期チルト角）へ戻る。
2. **バイオーム定義 (`spec.biomes`) 歩行者 NPC 人数への完全移行**
   - `NpcTrafficManager` の `spawnAmbientPedestriansLegacy`（`ped_density` フォールバック）を完全削除し、`ped_counts` 参照へ一本化する。
3. **複数タイル統合ビルの袖看板接続修正**
   - `src/domain/placement/proceduralStructures.ts` の袖看板アンカー算出において、描画メッシュ（`insetPolygonRing`）と同一のインセット位置およびワインディング順ベースの外向き法線を使用し、複数タイル統合ビル（`collisionParts` / 凹型ポリゴン）の凹んだ壁面でも確実に壁と接続させる。
4. **車両・NPC スポーンの描画距離外保証**
   - `MapCollisionQuery.isOutsideAllPlayersVisibility` にカメラ先読み中心と速度連動ズームに応じた動的視界半径を統合し、`PED_SPAWN_MAX_DIST` / `SPAWN_MIN_DIST` / `SPAWN_MAX_DIST` を拡大して高速車両移動中でも描画距離内スポーンを防止する。
5. **ゲーム開始時全アセットロード完了待機とロケットランチャーラグ解消**
   - BGM 以外の全アセット（スプライト・v3 建物シーン・SFX 音声）の読み込み完了を待機し、Three.js `renderer.compile`（VFX シェーダー事前ウォームアップ含む）をゲーム開始前に完了する。
6. **炎上死亡後のリスポーン炎上継続修正**
   - `CombatSystem.respawnPlayer` で `onFire`, `isBurning`, `burnTimer` を初期化する。
7. **マルチプレイ時メニュー開閉による全体停止の解消**
   - マルチプレイ時はポーズメニュー表示中もシミュレーション・同期を継続する。
8. **スマホ＋カジュアル操作時のタッチ方向攻撃**
   - タッチ操作かつ `casual` プリセット時、画面タッチ位置方向へ照準し攻撃を行う。
9. **歩行時カメラズームの拡大（表示範囲 0.8 倍）**
   - `CameraController` の歩行時基準高度を `26m → 20.8m`（速度連動係数 `0.9 → 0.72`）とし、表示範囲を従来の約 0.8 倍へ調整する。
10. **操作ガイドのスマホ対応およびマップ設置アイテム画像説明**
    - タッチデバイス時はスマホ用操作ガイドを表示し、マップ設置アイテム（武器・ヘルス等）のアイコン画像説明を併記する。
11. **Bot ビル間スタック防止およびターゲット遠方・乗車時の車両移動**
    - Bot の停滞検知＋脱出行動を追加し、ターゲットが画面外（20m超）または車両乗車中の場合は近隣車両を探して乗車移動する。
12. **他プレイヤー方向表示の距離によるサイズ・透明度減衰**
    - 近距離を現在サイズ（`scale = 1.0`, `alpha = 1.0`）とし、距離に応じて縮小・透過し、2 チャンク分（`2 * CHUNK_METERS` = `400m`）で完全透明（非表示）とする。

## 5. 2026-12-06 追加改修（操作性・X-Ray・Bot AI・ガイド表示）

1. **エディタ 3D 簡易プレビューの回転方向・角度変更時ズーム維持**
   - 上半分/下半分のカーソル位置に応じたヨー符号調整と標準チルト符号によりマウス移動と直感的に一致する回転を実現し、`free` モードのカメラ距離を `freeHeight` 一定（球面座標）として角度変更によるズーム変動をなくす。
2. **スマホ表示時のビル X-Ray（See-Through）修正**
   - `SeeThroughShader` の `uPlayerDepth` / `uPlayerScreenPos` / `uResolution` / `vSeeThroughWorldY` 等に `highp` 精度を明示してモバイル GPU の 16-bit 精度不足による深度比較破綻を解消し、`getDrawingBufferSize` 参照およびカメラ行列更新の即時反映を行う。
3. **カジュアル操作時の非攻撃時向き制御**
   - 攻撃（`FIRE` / `SPECIAL`）入力時のみ `MOUSE_AIM` でカーソル・タッチ方向を向き、非攻撃時は移動方向を向く。
4. **Bot の斜め壁・狭い道・進行方向車両への対応**
   - 斜め壁スライド角を ±105° まで拡張し、スタック脱出時の角度再上書きを防止する。
   - 車両乗車時の A* クリアランスを `1.6m` に引き上げ、狭路で到達不能または車両スタック時は降車して徒歩で向かう。
   - 歩行時に進行方向前方の車両で進めない場合は、ジャンプで乗り越えるか空き車両へ乗車するかを選択する。
5. **操作ガイドのアイテムアイコン 2 倍サイズ化**
   - `.controls-help-pickup-icon` を `22px` → `44px`（2 倍）へ拡大する。

## 6. 2026-12-06 追加改修（反社勢制御・マルチ同期・X-Ray・広場影/タイヤ痕）

1. **バイオーム別反社勢発生制御の徹底**
   - `NpcTrafficManager.resolveEffectiveZone` の既定 `hansya_car_ratio` を `0` に変更し、`ped_counts.hansya_member === 0` のバイオームでは反社勢車両および降車反社勢も発生させない。`shibuya.json` の `shibuya_neon` からも `hansyaCarRatio` を削除する。
2. **マルチプレイ VFX/SFX・投擲物・ハザード・延焼同期の補完**
   - バイナリスナップショットの `z` 精度を `1m` → `0.25m` へ向上し、グレネード/火炎瓶の `isThrowable` を復元する。
   - `VFX_EVENTS` パケットにより爆発・火炎瓶着弾・銃撃・出血・火花・近接ヒット・放水をゲストへ即時同期し、`WorldSyncPayload` に `fireZones` と `hazards` を追加する。
3. **See-Through (X-Ray) シェーダーの標準 GLSL 精度指定化**
   - `ST_HIGHP` マクロおよび頂点/フラグメント間の `varying` 修飾子差異を撤廃し、`THREE.ShaderLib.lambert` 結合時にも整合する標準形式へ統一する。
4. **広場・公園タイル上の影・タイヤ痕表示修正**
   - `WalkSurfaceIndex` が `tileRoles` の `'plaza'` / `'park'` セル（地形 + `+0.12m`）も接地面高さとして返すようにし、広場上の建物影とタイヤ痕がタイル下に埋まらないようにする。

## 7. 2026-12-06 追加改修（車両バイオーム設定・公園影/タイヤ痕・カジュアル向き・X-Rayシェーダ検証）

1. **バイオーム定義 (`spec.biomes`) の車両カテゴリ別設定**
   - `MetaInfoPanel` の各バイオーム行に車両カテゴリ比率（高級・スポーツ `goodCarRatio`、一般・商用 `badCarRatio`、パトカー `policeCarRatio`、反社勢車 `hansyaCarRatio`）の個別入力欄を追加し、歩行者 NPC と同様にバイオーム単位で個別設定・保存できるようにする。
   - ランタイム（`V3RuntimeBridge` / `NpcTrafficManager`）は `spec.biomes` で個別設定された比率をそのまま参照して交通車両を抽選・出現させる。
2. **公園タイル上の影・タイヤ痕表示の完全修正**
   - `WalkSurfaceIndex` は `tileRoles` の明示指定だけでなく、`proceduralStructures` が実際に `park` / `plaza` パッドを配置するブロック（`tileRoles` 未登録の既定 `'park'`、急斜面、重み抽選で公園・広場になったブロック）すべてで `terrain + 0.12m` を返すようにし、公園タイル上の影とタイヤ痕がパッド下面へ埋没しないようにする。
3. **See-Through (X-Ray) 不定停止防止とシェーダコンパイル検証**
   - `attachSeeThroughShader` はモジュールキャッシュされた共有マテリアル（`grassMaterialCache` / `texturedMatCache` / 共有 GLTF 等）に対して別セッションの新しい `SeeThroughUniforms` で呼ばれた場合でも、共有ユニフォーム参照を更新・再バインドして X-Ray が無効化されないようにする。また、`#include <project_vertex>` / `#include <dithering_fragment>` を持たないマテリアルでは安全にスキップする。
   - Three.js の `ShaderLib` と `ShaderChunk` を完全展開し、`#include` 置換漏れ・`varying` 不一致・`uniform` 未バインド・GLSL 構文不整合を検査するシェーダコンパイル検証を TDD テストへ組み込む。

## 8. 2026-12-06 追加改修（スマホ全体表示・バイオーム車両台数個別設定）

1. **スマホ表示時の全体表示（フルスクリーン表示）**
   - スマホ等のタッチデバイス（`isTouchDevice`）表示時、試合中 HUD 右上（`#hud-fullscreen`）に加えてタイトル・ロビー・ポーズ・リザルト等のオーバーレイ画面上でも右上に最前面の全画面切替ボタン（`#app-fullscreen-btn`）を表示し、ゲーム画面内外を問わず Fullscreen API（`requestFullscreen` / `webkitRequestFullscreen` および `exitFullscreen`）で全体表示と解除を切り替えられるようにする。
   - `fullscreenchange` / `webkitfullscreenchange` を監視してボタン表記を同期し、ビューポート回転・レンダラーリサイズを再適用する。全画面突入時は対応端末で横画面ロックを試行する。
2. **バイオーム定義 (`spec.biomes`) の車両発生台数による個別設定**
   - `MetaInfoPanel` の各バイオーム行から従来の車両密度（`carDensity`）および比率（`...Ratio`）入力欄を廃止し、歩行者 NPC と同様に発生する台数で指定する 4 種別（`goodCarCount`：高級・スポーツ台数、`badCarCount`：一般・商用車台数、`policeCarCount`：パトカー台数、`hansyaCarCount`：反社勢車台数）の個別入力欄を設ける。
   - ランタイム（`V3RuntimeBridge` / `NpcTrafficManager`）は `car_counts` を参照し、各カテゴリの現在生存台数が目標台数に達するまで `MAX_TRAFFIC_NPCS` の範囲内で補充スポーンする。`v3` マップ JSON（`assets/map/v3/*.json`）も各バイオームの車両台数定義へ移行する。

## 9. 2026-12-06 追加改修（縦向きカジュアル照準・全端末フルスクリーン・ロケット初回発射ラグ解消）

1. **スマホ縦向き＋カジュアル操作時のタッチ照準90度ズレ修正**
   - `#app.is-portrait-rotated` による90度時計回り回転時、ポインター正規化デバイス座標（`computePointerNdc`）が物理クライアント座標を回転後の論理 NDC 座標へ変換し、タッチ位置と攻撃方向を一致させる。
2. **全端末・全画面での全体表示（フルスクリーン表示）対応**
   - `shouldShowFullscreenControl` の `isTouchDevice` 制限を撤廃し、PC・スマホを問わず Fullscreen API 対応環境で全画面／全画面解除ボタンを表示する。
   - タイトル・ロビー・設定・ロード画面・ポーズ・リザルト等のゲーム画面以外でも常設ボタン（`#app-fullscreen-btn`）を最前面に表示し、どの画面でも全画面および全画面解除を押下可能にする。
3. **ロケットランチャー初回発射・初回爆発ラグの解消**
   - `RocketTrailVfx` の `PointLight` をスロットの `visible` 切替配下から分離して常時アクティブ（未使用時 `intensity = 0`）な固定数プールとし、初回発射時の `NUM_POINT_LIGHTS` 変化による全マテリアルシェーダー再コンパイルを防止する。
   - `ExplosionVfxManager` にシェーダー・ジオメトリの事前ウォームアップ（`warmUp`）を追加し、`warmUpSceneShaders()` 実行時に爆発 VFX の GLSL シェーダーを事前コンパイルして初回着弾時のコンパイルラグを解消する。

## 10. 2026-12-20 追加改修（Bot・救急車・歩行者NPC 異常行動修正）

1. **Bot の警察脅威認識・近接敵対応改善**
   - `wantedLevel > 0` 時に近傍の警察車両および至近（`8m` 以内）の警察系歩行 NPC（`cop` / `swat_trooper` / `agent` / `soldier`）を脅威として検知する。ただし射線が通る他プレイヤーが近距離（`12m` 以内）にいる場合は、回復・武器アップグレード探索・警察脅威対応のいずれよりも他プレイヤーとの交戦を最優先する。
   - `type1`（旋回移動）操作時の警官対応では、射撃と逃走移動を同時に行って後ろ向きに発砲するのを防ぐため、射撃時はその場で照準角へ向いて発砲し、逃走時は発砲せず全力で離脱する。また `type1` では前進許可角を `0.58π` まで広げ、中距離での斜めストレイフを行わず、素手時の武器探索にも停滞脱出を適用して停止時間を抑える。
   - 既存ターゲットより大幅に近く視認できる他プレイヤーが出現した際はターゲットロック（4秒タイマー）中でも切り替え、射撃条件は `hasShotLine` かつ（`hasDirectLine` または `10m` 以内）で射程内であれば許可する。
2. **救急車の暴走抑制・車道走行・歩道回避・撤収通常走行化**
   - `assets_src/vehicles/ambulance/ambulance.json` に `aiMaxSpeed: 20` を設定し、AI 運転時の最高速度を制限する。
   - `responding_emergency` 中でも現場まで `18m` 超の区間は `LaneDriver` による車道走行を優先し、救急車の `isStaticRoadBlockedAt` では `SIDEWALK` / `PARK` を回避対象に含める。
   - `TrafficDriving` の救急車走行（`responding_emergency` / `leaving_scene`）でも `hasActorAhead`（速度連動で先読み距離 `max(6.0, speed * 0.55)`）による減速・停止を有効化する。
   - `responding_emergency` の到着タイムアウト（25秒）を追加し、到達不能のまま暴走し続けるのを防ぐ。
   - `leaving_scene` 遷移時に `aggression = false` へ戻して車線走行（`LaneDriver`）を優先し、撤収開始から 15 秒経過かつ全プレイヤーの可視範囲外でもデスポーンさせる。
3. **歩行者・緊急隊員 NPC の埋没スポーン防止・停滞脱出リカバリ・横断待ちタイムアウト**
   - `TrafficSpawner.findWalkableSpawnPoint` で `isPointBlocked(sx, sy, 0.45)` および（v3 マップの `roadSurfaces` がある場合は）`!roadSurfaces.isRoad` 判定を必須化する。
   - `spawnEmergencyCrewPair` で車両両側 `2.0m` が `isPointBlocked` の場合は周囲8方向の安全な空き座標へ展開する。
   - `turnAlongSidewalk` で `!isPointBlocked` の方向のみを選択する。
   - 平常歩行（`walk`）・逃走（`flee`）・車両帰還（`returning_to_vehicle`）で `1.5秒` 以上移動距離 `0.5m` 未満の停滞を検知した際に空き方向へ脱出旋回し、繰り返し抜け出せない場合は全プレイヤー可視範囲外でデスポーンする。横断待ち（`wait_crosswalk`）が `30秒` を超えた場合は `crossingAngle` を解除して `walk` へ復帰する。
