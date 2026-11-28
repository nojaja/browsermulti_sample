# トップダウン 2.5D アーバンアクション・ゲーム 仕様書一覧

本ディレクトリには、Webブラウザ完結型（TypeScript / Vite / Three.js / 完全クライアントサイド）のトップダウン 2.5D アーバンアクション・ゲームの設計仕様書一式を格納する。

---

## 1. ドキュメント構成と参照順序

| 優先度 | ファイル名 | 役割・内容 | 備考 |
| :--- | :--- | :--- | :--- |
| **1（必読）** | [master_game_spec.md](./master_game_spec.md) | **統合ゲーム仕様書**。1〜6人マルチプレイ専用のスコープ定義、Bot戦仕様、画面遷移、武器・車両・手配度のマスターデータ、山手線アリーナ構成。 | 本プロジェクトの最終仕様基準。 |
| **2（必読）** | [client_architecture_and_ui_spec.md](./client_architecture_and_ui_spec.md) | **クライアント完結・UI/UX仕様書**。Viteプロジェクト構成、サーバーレスWebRTC接続（QR/URL SDP交換）、PC・スマホ操作、モバイル最適化、`localStorage` 保存。 | `topdown_25d_engine_spec.md` のサーバー依存部分を上書き。 |
| **3** | [topdown_25d_engine_spec.md](./topdown_25d_engine_spec.md) | **エンジン技術仕様書**。Three.js 3Dブロック地形＋Sprite Stacking インスタンシング、カメラ、Rapier2D、Web Audio、WebRTC バイナリ同期。 | 4.2節のシグナリングサーバー記述のみ [2] で上書き。 |
| **4** | [yamanote_map_generation_spec.md](./yamanote_map_generation_spec.md) | **山手線内マップ生成パイプライン仕様書**。OSM / PLATEAU からの骨格抽出、2車線正規化、2層構造、Linter、チャンクバイナリ生成。 | 全域＋切り出しアリーナ生成に利用。 |
| **5** | [topdown_25d_asset_procurement_spec.md](./topdown_25d_asset_procurement_spec.md) | **アセット調達・制作パイプライン仕様書**。MagicaVoxel 車両、Blender 人物、SE/ラジオ音源、パレット統一、ライセンス台帳運用。 | 段階的調達・権利管理基準。 |
| **参考** | [multiplayer_spec.md](./multiplayer_spec.md) | **マルチプレイ基本ルール（原案）**。参考ゲーム PC版準拠の対戦ルール・HUD・スコアリング定義。 | [1] にて1人〜対応へ拡張済み。 |
| **参考** | [singleplayer_spec.md](./singleplayer_spec.md) | **シングルプレイ基本ルール（参考）**。ミッション・勢力・残機等。本プロジェクトでは原則実装対象外（車両・武器・警察仕様のみ流用）。 | スコープ外項目の確認用。 |

---

## 2. 仕様書間の整合性ルール（Conflict Resolution）

事前検討資料から本プロジェクトの要件（完全クライアントサイド・サーバーレス・1人〜マルチプレイ・PC/スマホ対応）へ統合するにあたり、以下の通り仕様を上書き・確定している。

1. **シグナリング方式**: `topdown_25d_engine_spec.md`（4.2節）の「WebSocket シグナリングサーバ・TURN・Host Migration」は採用せず、`client_architecture_and_ui_spec.md`（第2章）の**サーバーレス手動シグナリング（Vanilla ICE ＋ 圧縮 SDP の QR/URL 交換）**を正とする。
2. **最小プレイ人数**: `multiplayer_spec.md`（2.1節）の「2〜6人」を拡張し、`master_game_spec.md`（第2章）の**「1〜6人（ソロ即開始・AI Bot 最大5体追加可能）」**を正とする。
3. **WASM スレッディング**: 静的ホスティング（GitHub Pages 等）での COOP/COEP ヘッダ制約を回避するため、Rapier2D は `SharedArrayBuffer` 非依存のシングルスレッド版（`@dimforge/rapier2d-compat`）を使用する。

---

## 3. 推奨実装ロードマップ

1. **Milestone 1（基盤・ローカル検証）**:
   * Vite + TypeScript + Three.js + Rapier2D プロジェクト初期化。
   * テスト用ミニグリッドマップ（または渋谷 $96 \times 96$ プロトタイプ）と 3D チャンク描画、Sprite Stacking 車両、PC/スマホ統一 `InputManager` の実装。
2. **Milestone 2（1人プレイ・コアゲームループ）**:
   * 徒歩・車両乗降・武器射撃・爆発・デカール・Web Audio エンジン音・警察手配度・AI Bot プレイヤーの実装。
   * 1人＋Bot での Points / Frag / Tag ルール完結。
3. **Milestone 3（サーバーレス WebRTC マルチプレイ）**:
   * `ServerlessSignaling`（圧縮SDP・QRコード表示/読取）と `PeerHost` / `PeerClient`（2チャネルバイナリ同期・AOI・クライアント予測/補間）の実装。
4. **Milestone 4（山手線マップ・アセット本番化・モバイル最適化）**:
   * 山手線全域および3アリーナの `map_chunks.bin` 組込み、ライセンス台帳（`assets_manifest.csv`）の検証、モバイル実機での画質プリセット・タッチUI調整。
