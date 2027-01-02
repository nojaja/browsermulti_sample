<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->
# ソースのフォルダ構成

[設計と責務](../architecture.md) ｜ [機能別索引](INDEX.md) ｜ 件数は直下の索引対象 TypeScript ファイル。機能欄は直下のファイルを入口・影響先に指定したページ。

| フォルダ | 直下の件数 | 関連機能 |
| --- | ---: | --- |
| [src](../../src/) | 0 | — |
| [src/domain](../../src/domain/) | 1 | — |
| [src/domain/geo](../../src/domain/geo/) | 1 | — |
| [src/domain/map](../../src/domain/map/) | 2 | [マップ生成・配信・ストリーミング](map-generation.md) |
| [src/domain/math](../../src/domain/math/) | 11 | — |
| [src/domain/placement](../../src/domain/placement/) | 33 | [建物・街並み・環境](buildings.md) |
| [src/domain/placement/structures](../../src/domain/placement/structures/) | 24 | [道路・地形・河川](road.md) ／ [建物・街並み・環境](buildings.md) ／ [鉄道・駅](rail.md) |
| [src/domain/placement/structures/buildings](../../src/domain/placement/structures/buildings/) | 5 | [建物・街並み・環境](buildings.md) |
| [src/domain/plateau](../../src/domain/plateau/) | 1 | [建物・街並み・環境](buildings.md) |
| [src/domain/props](../../src/domain/props/) | 1 | — |
| [src/domain/rail](../../src/domain/rail/) | 7 | [鉄道・駅](rail.md) |
| [src/domain/road](../../src/domain/road/) | 34 | [車両ミッション](vehicle-mission.md) ／ [NPC交通・歩行者](npc-traffic.md) ／ [音声・効果音](audio.md) ／ [道路・地形・河川](road.md) ／ [鉄道・駅](rail.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/domain/road/network](../../src/domain/road/network/) | 19 | [道路・地形・河川](road.md) ／ [鉄道・駅](rail.md) |
| [src/domain/schema](../../src/domain/schema/) | 3 | [チュートリアル・グリフ](tutorial.md) ／ [NPC交通・歩行者](npc-traffic.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) |
| [src/domain/terrain](../../src/domain/terrain/) | 3 | [道路・地形・河川](road.md) |
| [src/domain/vfx](../../src/domain/vfx/) | 17 | [車両・乗降・物理](vehicle.md) ／ [描画・カメラ・ライティング](rendering.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) |
| [src/domain/water](../../src/domain/water/) | 3 | [道路・地形・河川](road.md) |
| [src/editor](../../src/editor/) | 28 | [チュートリアル・グリフ](tutorial.md) ／ [NPC交通・歩行者](npc-traffic.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [鉄道・駅](rail.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/editor/layers](../../src/editor/layers/) | 9 | [チュートリアル・グリフ](tutorial.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/game-app](../../src/game-app/) | 1 | — |
| [src/game-app/app](../../src/game-app/app/) | 29 | [試合進行・得点・プレイヤー](rules.md) ／ [操作・HUD](input-hud.md) ／ [車両ミッション](vehicle-mission.md) ／ [チュートリアル・グリフ](tutorial.md) ／ [通信・状態同期](multiplayer.md) ／ [リプレイ・観戦](replay.md) ／ [描画・カメラ・ライティング](rendering.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) ／ [音声・効果音](audio.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [鉄道・駅](rail.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/game-app/app/screens](../../src/game-app/app/screens/) | 7 | [試合進行・得点・プレイヤー](rules.md) ／ [通信・状態同期](multiplayer.md) ／ [描画・カメラ・ライティング](rendering.md) |
| [src/game-app/engine](../../src/game-app/engine/) | 2 | [描画・カメラ・ライティング](rendering.md) |
| [src/game-app/engine/audio](../../src/game-app/engine/audio/) | 29 | [音声・効果音](audio.md) |
| [src/game-app/engine/camera](../../src/game-app/engine/camera/) | 2 | [リプレイ・観戦](replay.md) |
| [src/game-app/engine/lighting](../../src/game-app/engine/lighting/) | 5 | [描画・カメラ・ライティング](rendering.md) |
| [src/game-app/engine/sprite](../../src/game-app/engine/sprite/) | 12 | [車両・乗降・物理](vehicle.md) ／ [描画・カメラ・ライティング](rendering.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) |
| [src/game-app/engine/vfx](../../src/game-app/engine/vfx/) | 17 | [車両ミッション](vehicle-mission.md) ／ [描画・カメラ・ライティング](rendering.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) |
| [src/game-app/engine/world](../../src/game-app/engine/world/) | 6 | [描画・カメラ・ライティング](rendering.md) ／ [建物・街並み・環境](buildings.md) |
| [src/game-app/game](../../src/game-app/game/) | 18 | [試合進行・得点・プレイヤー](rules.md) ／ [操作・HUD](input-hud.md) ／ [武器・戦闘・ダメージ](weapon.md) ／ [車両・乗降・物理](vehicle.md) ／ [チュートリアル・グリフ](tutorial.md) ／ [NPC交通・歩行者](npc-traffic.md) ／ [警察・手配度](police.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) ／ [建物・街並み・環境](buildings.md) ／ [鉄道・駅](rail.md) |
| [src/game-app/game/config](../../src/game-app/game/config/) | 4 | [武器・戦闘・ダメージ](weapon.md) ／ [車両・乗降・物理](vehicle.md) |
| [src/game-app/game/npc](../../src/game-app/game/npc/) | 6 | [NPC交通・歩行者](npc-traffic.md) ／ [警察・手配度](police.md) ／ [道路・地形・河川](road.md) |
| [src/game-app/game/npc/pedestrian](../../src/game-app/game/npc/pedestrian/) | 9 | [武器・戦闘・ダメージ](weapon.md) ／ [NPC交通・歩行者](npc-traffic.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) |
| [src/game-app/game/npc/police](../../src/game-app/game/npc/police/) | 8 | [警察・手配度](police.md) |
| [src/game-app/game/npc/traffic](../../src/game-app/game/npc/traffic/) | 2 | [NPC交通・歩行者](npc-traffic.md) |
| [src/game-app/game/npc/traffic/driving](../../src/game-app/game/npc/traffic/driving/) | 5 | [車両・乗降・物理](vehicle.md) ／ [車両ミッション](vehicle-mission.md) ／ [NPC交通・歩行者](npc-traffic.md) |
| [src/game-app/game/npc/traffic/emergency](../../src/game-app/game/npc/traffic/emergency/) | 2 | [NPC交通・歩行者](npc-traffic.md) |
| [src/game-app/game/npc/traffic/lane](../../src/game-app/game/npc/traffic/lane/) | 4 | [NPC交通・歩行者](npc-traffic.md) |
| [src/game-app/game/npc/traffic/spawning](../../src/game-app/game/npc/traffic/spawning/) | 4 | [NPC交通・歩行者](npc-traffic.md) |
| [src/game-app/game/rules](../../src/game-app/game/rules/) | 2 | [試合進行・得点・プレイヤー](rules.md) ／ [武器・戦闘・ダメージ](weapon.md) |
| [src/game-app/game/systems](../../src/game-app/game/systems/) | 0 | — |
| [src/game-app/game/systems/bot](../../src/game-app/game/systems/bot/) | 14 | [車両ミッション](vehicle-mission.md) ／ [対戦Bot](bot.md) ／ [リプレイ・観戦](replay.md) |
| [src/game-app/game/systems/collision](../../src/game-app/game/systems/collision/) | 5 | [試合進行・得点・プレイヤー](rules.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [道路・地形・河川](road.md) |
| [src/game-app/game/systems/combat](../../src/game-app/game/systems/combat/) | 5 | [試合進行・得点・プレイヤー](rules.md) ／ [武器・戦闘・ダメージ](weapon.md) ／ [警察・手配度](police.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) |
| [src/game-app/game/systems/mission](../../src/game-app/game/systems/mission/) | 14 | [車両ミッション](vehicle-mission.md) |
| [src/game-app/game/systems/player](../../src/game-app/game/systems/player/) | 1 | [操作・HUD](input-hud.md) |
| [src/game-app/game/systems/tutorial](../../src/game-app/game/systems/tutorial/) | 1 | [チュートリアル・グリフ](tutorial.md) |
| [src/game-app/game/systems/vehicle](../../src/game-app/game/systems/vehicle/) | 15 | [試合進行・得点・プレイヤー](rules.md) ／ [武器・戦闘・ダメージ](weapon.md) ／ [車両・乗降・物理](vehicle.md) ／ [対戦Bot](bot.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) ／ [鉄道・駅](rail.md) |
| [src/game-app/input](../../src/game-app/input/) | 7 | [試合進行・得点・プレイヤー](rules.md) ／ [操作・HUD](input-hud.md) ／ [チュートリアル・グリフ](tutorial.md) |
| [src/game-app/net](../../src/game-app/net/) | 19 | [試合進行・得点・プレイヤー](rules.md) ／ [操作・HUD](input-hud.md) ／ [武器・戦闘・ダメージ](weapon.md) ／ [車両・乗降・物理](vehicle.md) ／ [車両ミッション](vehicle-mission.md) ／ [通信・状態同期](multiplayer.md) ／ [リプレイ・観戦](replay.md) ／ [戦闘VFX・車体損傷](combat-vfx.md) |
| [src/game-app/ui](../../src/game-app/ui/) | 17 | [操作・HUD](input-hud.md) ／ [チュートリアル・グリフ](tutorial.md) ／ [対戦Bot](bot.md) ／ [描画・カメラ・ライティング](rendering.md) |
| [src/map](../../src/map/) | 8 | [武器・戦闘・ダメージ](weapon.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/map/buildings](../../src/map/buildings/) | 13 | [建物・街並み・環境](buildings.md) ／ [鉄道・駅](rail.md) |
| [src/map/compiler](../../src/map/compiler/) | 5 | [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/environment](../../src/map/environment/) | 3 | [建物・街並み・環境](buildings.md) |
| [src/map/geometry](../../src/map/geometry/) | 8 | [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/lighting](../../src/map/lighting/) | 5 | [描画・カメラ・ライティング](rendering.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/preview](../../src/map/preview/) | 3 | — |
| [src/map/roads](../../src/map/roads/) | 9 | [マップ生成・配信・ストリーミング](map-generation.md) ／ [道路・地形・河川](road.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/runtime](../../src/map/runtime/) | 10 | [NPC交通・歩行者](npc-traffic.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [道路・地形・河川](road.md) ／ [建物・街並み・環境](buildings.md) ／ [鉄道・駅](rail.md) ／ [マップエディタ・プレビュー](editor.md) |
| [src/map/scene](../../src/map/scene/) | 11 | [描画・カメラ・ライティング](rendering.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/shaders](../../src/map/shaders/) | 7 | [描画・カメラ・ライティング](rendering.md) ／ [道路・地形・河川](road.md) ／ [建物・街並み・環境](buildings.md) |
| [src/map/storage](../../src/map/storage/) | 3 | [通信・状態同期](multiplayer.md) ／ [マップ生成・配信・ストリーミング](map-generation.md) |
| [src/map/surfaces](../../src/map/surfaces/) | 4 | [道路・地形・河川](road.md) |
| [src/shared](../../src/shared/) | 10 | [チュートリアル・グリフ](tutorial.md) ／ [描画・カメラ・ライティング](rendering.md) ／ [マップエディタ・プレビュー](editor.md) |
