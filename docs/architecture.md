# システムアーキテクチャ（Architecture）

本ドキュメントでは、システム構成・技術スタック・ディレクトリ境界・描画/物理/通信の全体像を定義する。

---

## 1. モジュール分離とディレクトリ構成

本プロジェクトは **「共通ドメインロジック」「マップ構築・描画基盤」「共通描画・プレビューUI」「マップエディタ」「ゲーム本体 兼 実ゲームプレビュー」「変換・ビルド・検証 CLI 群」** の責務を明確に分離し、すべてのフロントエンド・ドメインコードを `src/` 配下に集約して単一の品質ゲート（`npm run qa`）で検証している。

以下は責務と主要な入口の抜粋。[ソースのフォルダ構成](implementation/source-tree.md) には、`npm run docs` で集計した各フォルダのファイル数と関連機能を掲載する。

```text
src/
├── domain/                     # 【共通ドメインロジック】DOM / Node.js / Three.js 非依存・単一ソース
│   ├── geo/                    # 地理座標の投影
│   ├── map/                    # v4 チャンクアーカイブ・tar
│   ├── plateau/                # PLATEAU のゾーニング
│   ├── water/                  # 河川網・水面
│   ├── schema/                 # プロジェクトJSON・asset-manifest.json・リージョンバイナリ型定義
│   ├── math/                   # 決定論的PRNG (Mulberry32) / Rendezvous Hashing / スプライン展開
│   ├── road/                   # 中心線評価・4レイヤー道路断面展開・交差点トリム・信号機生成・地形密着
│   ├── terrain/                # 25m地形表面（TerrainSurface 双線形）・サブ格子メッシュ・崖スロープ化
│   ├── placement/              # 多角形ゾーニング・10mマルチブロック衝突・プロシージャル建物/環境生成
│   ├── props/                  # 吹き飛ばせる配置物定義
│   ├── rail/                   # 環状列車・駅配置
│   └── vfx/                    # 昼夜サイクル・太陽軌道・夜間点灯・鳥スケジュール等の純粋計算
│
├── map/                        # 【マップ構築・描画基盤】Three.js 依存・game 非依存
│   ├── compiler/               # v3 マップコンパイラ
│   ├── V3SceneBuilder.ts       # 共通 v3 シーンビルダー（組み立ての順序。部品は scene/）
│   ├── buildings/              # 建物・屋上
│   ├── roads/                  # 道路描画
│   ├── geometry/               # メッシュ生成に使う幾何処理
│   ├── environment/            # 環境描画
│   ├── lighting/               # 照明
│   ├── preview/                # 時刻スライダーなどのプレビュー操作
│   ├── runtime/                # 実行時のマップ処理
│   ├── shaders/                # 透過表現などのシェーダ
│   ├── storage/                # マップの保存・読み込み
│   └── surfaces/               # 地表・水面
│
├── shared/                     # 【共通描画・プレビュー基盤】game-app と editor が共有
│   ├── DaylightScene.ts        # 昼夜ライティング・トーンマッピングセットアップ
│   ├── PostFxPipeline.ts       # ブルーム・カラーグレーディング等のポストエフェクト
│   ├── BaseCameraController.ts # カメラ姿勢計算・モード定義（computeCameraPose 等）
│   ├── PreviewCameraRig.ts     # 共通プレビューカメラリグ
│   └── PreviewCameraModeSelect.ts # プレビューカメラモード選択 UI
│
├── editor/                     # 【マップエディタ】完全ローカル静的Webアプリ（editor.html）
│   ├── main.ts                 # ナビゲーションドロワー（メタ情報 / 2D編集 / 3D簡易プレビュー / Linter）
│   ├── Editor2DInput.ts        # 2D編集のマウス・ホイール操作
│   ├── EditorMapFiles.ts       # ドラフト・JSON・OPFS・配布マップの保存と読み込み
│   ├── Editor2DRenderer.ts     # 2Dベクター描画
│   ├── SelectionDetailPanel.ts # 選択要素プロパティ編集パネル
│   ├── EditorToolControls.ts   # 編集ツールの操作
│   ├── EditorPreviewScene.ts   # 3Dプレビューのシーン
│   ├── EditorPreviewCamera.ts  # 3D簡易プレビュー用カメラ制御
│   └── ...                     # MapEditorStore / GraphEditOps / EditorLayerController 等
│
└── game-app/                   # 【ゲーム本体 兼 実ゲームプレビュー】（index.html）
    ├── main.ts                 # エントリポイント（本番 / ?preview=1 実ゲームプレビュー切替）
    ├── app/                    # GameApp, V3PreviewRunner, PreviewMobs, PreviewAudio, PreviewBridge, DebugSeed, HiddenMode, StorageService
    ├── engine/                 # 描画・カメラ・音響・VFX（audio/, camera/, world/, lighting/, vfx/, sprite/）
    ├── game/                   # WorldState, WorldActor/VehicleActor/VehiclePool, GameRandom,
    │   ├── config/             # 設定
    │   ├── data/               # 生成 JSON
    │   ├── rules/              # ゲームルール
    │   ├── systems/            # bot, collision, combat, mission, player, tutorial, vehicle
    │   └── npc/                # pedestrian, police, traffic（driving, emergency, lane, spawning）
    ├── net/                    # RoomSignaling(Trystero), LobbyState, BinaryProtocol, PeerSync,
    │                           # SeedSync, ReplayRecorder, ReplayFile, ReplayPlayer
    ├── input/                  # InputManager(統一入力 PlayerInputState), TouchOverlay
    └── ui/                     # 画面群(Title/Lobby/Join/Result/Settings), HUD

scripts/                        # 【変換・ビルド・検証 CLI 群】
├── generate_assets.mjs         # 4面図PNG→スライスシート・建物アトラス・UIアイコン生成 (assets:generate)
├── build_game_data.mjs         # assets_src からゲームパラメータ JSON 集約 (assets:data)
├── cli_runner.mjs              # build:assets / import:map / lint:map / build:map 実行
├── check_assets.mjs            # public/assets が現在のソースから生成されたかの確認 (assets:check)
├── build_v3_maps.mjs           # 本番ビルド用 v3 マップ生成
├── build_v4_maps.mjs           # 配信用 v4 マップ (public/maps/v4) 生成。dev / build / qa / テスト開始時に実行
├── audit_dist.mjs              # 監査: ビルド成果物の大きさ・画像寸法・未参照ファイル (npm run audit:dist)
├── audit_startup.mjs           # 監査: 実ブラウザでの起動確認 (npm run audit:startup)
├── audit_resources.mjs         # 監査: 連戦での資源の増減 (npm run audit:resources)
└── qa_runner.mjs               # 一括品質ゲート (npm run qa)
```

### 依存関係ルール（`dependency-cruiser` 強制）
* `src/domain/` は DOM・Node.js API・Three.js・他すべての `src/*` に依存しない純粋ロジック。
* `src/map/` は `src/shared/`・`src/editor/`・`src/game-app/` への依存禁止（下位の `src/domain/` のみ参照可能）。
* `src/shared/` は `src/editor/`・`src/game-app/` への依存禁止（下位の `src/domain/`・`src/map/` のみ参照可能）。
* `src/editor/` と `src/game-app/` の相互依存（`editor` ⇔ `game-app`）を禁止。
* `src/game-app/` 内部では、`app` への逆依存禁止、`net` → (`ui`, `engine`) 禁止、`WorldActor.ts` → `CharacterActor.ts` / `VehicleActor.ts` → `VehiclePool.ts` → `WorldTypes.ts` の一方向依存を保ち、循環依存（`no-circular`）を禁止する。

### ワールドと車両の型を探すとき

ゲーム本体では型の名前から定義元を辿れるように、次の経路でインポートする。型だけを使う場合は `import type` または名前付きの `type` を使う。

| 調べる対象 | 定義元 |
| --- | --- |
| 具象クラス `WorldState` と生成設定 `WorldStateOptions` | [WorldState.ts](../src/game-app/game/WorldState.ts) |
| システムが受け取る `IWorldState`・`INpcVehicleManager`、エンティティ型・イベント型 | [WorldTypes.ts](../src/game-app/game/WorldTypes.ts) |
| 車両 `VehicleActor` と列車 `RailVehicle` | [VehicleActor.ts](../src/game-app/game/VehicleActor.ts) |

インターフェースは宣言名で参照する。具象クラスだけを調べる場合は `rg -w WorldState src/game-app`、ワールドの項目を変えたときの影響を調べる場合は `rg "'項目名'" src/game-app/game` を使う。既存の再エクスポートは互換性のため残している。参照経路は [回帰テスト](../tests/integration/world_imports.test.ts) で確認する。

---

## 2. 技術スタック

| レイヤー | 採用技術 | 選定理由・役割 |
| :--- | :--- | :--- |
| **言語 / ビルド** | **TypeScript 5.x / Vite 6** | 型安全性と高速な ESM バンドル（`base: './'` でサブパス配信対応）。 |
| **3D 描画** | **Three.js** | 透視投影カメラ、プロシージャル道路/地形/建物メッシュ、`InstancedMesh` による Sprite Stacking、カスタム GLSL シェーダ。 |
| **物理演算** | **Rapier2D（`@dimforge/rapier2d-compat`）** | シングルスレッド WASM により COOP/COEP 非依存で決定論的 2D 剛体衝突を実現＋高度バンド別多層フィルタ。 |
| **オーディオ** | **Web Audio API** | 空間音響（`PannerNode`）、エンジン音ピッチ変調、カーラジオ・環境音ミキシング。 |
| **マルチプレイ** | **WebRTC DataChannel + Trystero (Nostr)** | サーバーレス手動シグナリング（ルームID）と低遅延バイナリ同期。 |
| **品質管理** | **Vitest / Oxfmt / Oxlint / depcruise / jscpd / mutator / tsdoc-markdown** | `npm run qa` による自動検証と `docs/tsdoc-md/` 生成。 |

---

## 3. 実行ループと描画アーキテクチャ

```text
[Browser Main Thread]
 ├── InputManager (Keyboard / Mouse / Gamepad / Touch) ──▶ PlayerInputState
 ├── Fixed Timestep Loop (60Hz / dt = 16.66ms)
 │    ├── Network Receive & Reconciliation (WebRTC DataChannel)
 │    ├── Physics Step (Rapier2D WASM + Z-Layer / TerrainSurface)
 │    ├── Vehicle Dynamics / Combat / Train / Spawner Systems
 │    └── AI Systems (Host only in Multiplayer)
 ├── Render Loop (requestAnimationFrame)
 │    ├── State Interpolation & CameraController (classic / aerial)
 │    ├── 3D Chunk Renderer (Terrain + 4-Layer Road + Procedural Buildings)
 │    ├── Instanced Sprite Stack Renderer (Vehicles / Characters / Props)
 │    ├── See-Through (X-Ray) Shader & Shadow / PostFX Pipeline
 │    ├── Decal & Particle Pool (Ring Buffer)
 │    └── HTML/CSS Responsive HUD Overlay
 └── Web Audio Engine
```

* **ハイブリッド描画方式**:
  * **車両・キャラクター・アイテム・草**: 2D スプライトスタッキング（`InstancedMesh` 実3D積層）。
  * **道路・歩道・分離帯**: 中心線単一ソースからの 4 レイヤープロシージャルメッシュ（路面 → 連続ライン → 局所デカール → 沿道プロップ/信号機）。
  * **建物・擁壁・高架・水域**: プロシージャルメッシュ ＋ 4面図 PNG モジュールテクスチャアトラス（`NEAREST` フィルタリングでドット質感統一）。

---

## 4. 空間アーキテクチャとストリーミング

| 階層 | 構成単位 | 物理サイズ | 主な責務 |
| :--- | :--- | :---: | :--- |
| **リージョン** | $4 \times 4$ チャンク | $800\text{m} \times 800\text{m}$ | 静的配信・ファイルバンドルの単位 |
| **チャンク** | 管理の基本区画 | $200\text{m} \times 200\text{m}$ | 動的ロード/アンロード、バイオーム基準 |
| **地形グリッド** | $8 \times 8$ セル / チャンク | $25\text{m} \times 25\text{m}$ | 標高 $Z$、スロープ補間 / 崖フラグ |
| **ゾーニング** | 優先度付き多角形 | 任意形状 | 区画役割・ブループリント・密度制御 |
| **配置ブロック** | $20 \times 20$ セル / チャンク | $10\text{m} \times 10\text{m}$ | 建物配置・衝突判定の最小単位 |

* **3段階ロードリング**:
  1. **Active Ring（自機周辺 $3 \times 3$）**: フル物理・NPC・描画稼働。
  2. **Visual Ring（外周 $5 \times 5$）**: 静的結合メッシュのみ描画。
  3. **Summary Only（それ以遠）**: ジオメトリ解放。常駐サマリで広域・周回列車進行度 $t$ を維持。
* **試合終了時の解放**: 描画器・キャンバスは試合ごとに作り直す。描画器は使ったマテリアルとテクスチャに破棄の通知先を登録するため、モジュール全体で使い回すものも試合の終わりに `dispose()` し、登録を外す（`SceneDisposal.ts`。外さないと前の試合の描画器が丸ごと残る）。CPU 側の内容は残り、次の試合で送り直される。`window` への入力の登録も同時に解除する。

---

## 5. エンティティ・アクター階層

* `WorldActor`（`src/game-app/game/WorldActor.ts`）を共通基底とし、`CharacterActor` と `VehicleActor` が継承する。
* `VehicleActor` は振る舞いに応じて 5 サブクラスへ分類される：
  1. `StandardVehicle`（一般・商用・スポーツ等）
  2. `TransitVehicle`（バス・タクシー）
  3. `EmergencyVehicle`（パトカー・救急車・消防車・エージェントカー）
  4. `ArmoredCombatVehicle`（戦車・APC・SWAT・武装車両）
  5. `RailVehicle`（環状列車：旧 `TrainState` を統合）
* 生成・破棄の GC スパイクを防ぐため、`VehiclePool`（サブクラス別バケット）でインスタンスを再利用する。

### 5.1 処理の組み立て（継承ではなく合成）

アクター以外の処理は、親クラスの連なりではなく、依存する部品だけをコンストラクタで受け取る部品に分ける（[ADR 0007](./adr/0007-composition-over-inheritance-chains.md)）。

* **ゲーム本体**: `GameApp` が次の部品を組み立て、試合の開始・ゲームループ・終了を進める。依存は上から下への一方向とする。
  * `GameMenus`（画面遷移）→ `GameReplayControls`（リプレイ・参照モード）/ `GameSceneRuntime`（シーン構築・描画）→ `GameSceneLighting`（描画資源・照明）→ `GameViewport`（画面の枠）/ `GameSession`（試合の状態）
  * `GameMenus` から試合の開始・終了を頼むときは、`MatchFlow` インターフェースを通す。
* **ワールドの受け取り方**: 各処理は `IWorldState` を丸ごと受け取らず、使う項目だけを `Pick` した型（例: `TrafficSpawnerWorld`）を自分のファイルに宣言して受け取る。下位の部品へ渡す分は、その部品の型を `&` で足す。丸ごと参照できるのは実装（`WorldEntities`）と組み立て役だけとする。
* **Bot**: `BotAiController` が `BotWorldSense`・`BotPathFollowing`・`BotVehicleDriving`・`BotFootMovement`・`BotVehicleDecisions` を組み立てる。

---

## 6. 画面遷移・マルチプレイ通信構成

```text
[タイトル画面]
 ├── 「すぐ遊ぶ（ソロ / Bot戦）」 ──▶ [マッチ設定] ──▶ [インゲーム]
 ├── 「ルームを作る（ホスト）」  ──▶ [ホストロビー（IDマスク/URL/QR）] ──▶ [インゲーム]
 ├── 「ルームに参加（ゲスト）」  ──▶ [参加画面] ──▶ [ロビー待機] ──▶ [インゲーム]
 └── 「設定・戦績・クレジット」  ──▶ [設定モーダル]
[インゲーム] ──▶ ポーズメニュー / 決着 ──▶ [リザルト画面]
```

* **ホスト権威型スター型 P2P**: ホストが全物理・AI・ヒット判定の権威を持ち、ゲストはホストとのみ WebRTC 接続する。
* **2本の DataChannel**:
  * `state`（`ordered: false, maxRetransmits: 0`）: 入力・エンティティスナップショット（AOI カリング＋固定長バイナリ圧縮）。
  * `event`（`ordered: true`）: `match_seed`, `match_start`, VFX/SFX イベント、乗降、チャット。
* **リプレイ（`?hidden=1`）**: 観戦ゲストが受け取るパケットを時刻付きで `ReplayRecorder` に記録し、`ReplayPlayer` が擬似チャネルへ流して再生する。

## 継承と合成の適用範囲

独立した操作は専用オブジェクトに分ける。エディタの選択操作は `EditorLayerController.selection`、地表照会は `MapCollisionQuery.surface`、車両ミッションの進行は各ミッションの担当オブジェクトから追う。

次の2組は状態の所有者と利用側の関係を考慮して継承を維持する。

* `WorldState` は `WorldEntities` の初期化時に各システムへ渡すワールドそのものに、入力処理とシミュレーションの進行を加える。各システムは同じワールドを参照する。
* `AudioEngine` は `AudioPlayback` の再生処理と同じオーディオコンテキストを使い、音声の有効化から停止までを管理する。呼び出し元には一つの再生エンジンとして公開する。
