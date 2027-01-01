<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->
# チュートリアル・グリフ

[機能別索引](INDEX.md) ｜ 関連仕様 [チュートリアル](../specs/tutorial_mode.md)

| 変更内容 | 最初に読む箇所 | 変更に応じて確認する箇所 | 関連テスト |
| --- | --- | --- | --- |
| 目標・ステップ追加 | [tutorialSchema](../../src/domain/schema/tutorialSchema.ts)、[TutorialSystem.isObjectiveSatisfied](../../src/game-app/game/systems/TutorialSystem.ts#L268) | 初期値と編集UIは [TutorialEditing.addStep](../../src/editor/layers/TutorialEditing.ts#L76)、[TutorialDetailPanel](../../src/editor/TutorialDetailPanel.ts)。敵や車両を生成する場合は [TutorialWorldPort.createTutorialWorldPort](../../src/game-app/game/TutorialWorldPort.ts#L110) | [tutorialSchema](../../tests/tutorialSchema.test.ts)、[tutorialSystem](../../tests/tutorialSystem.test.ts)、[editorTutorialLayer](../../tests/editorTutorialLayer.test.ts) ／ 自動 [controllerGlyphs](../../tests/controllerGlyphs.test.ts)、[tutorialHud](../../tests/tutorialHud.test.ts) |
| 開始・再挑戦・次ステージ | [GameApp.startTutorialMatch](../../src/game-app/app/GameApp.ts#L1369)、[TutorialSystem.restartFromPreviousStep](../../src/game-app/game/systems/TutorialSystem.ts#L208) | 開始条件は [WorldEntities.initTutorialSystem](../../src/game-app/game/WorldEntities.ts#L341)、クリア時は [GameApp.startTutorialNextStage](../../src/game-app/app/GameApp.ts#L1390) | [tutorialSystem](../../tests/tutorialSystem.test.ts) |
| 操作制限と機器検出 | [InputManager.sampleMoveWithTutorialOverride](../../src/game-app/input/InputManager.ts#L678) | 機器の反映は [GameApp.applyDetectedTutorialControlMode](../../src/game-app/app/GameApp.ts#L1352)、グリフの選択は [ControllerGlyphs.resolveGlyphInputDevice](../../src/shared/ControllerGlyphs.ts#L37) | [tutorialInput](../../tests/tutorialInput.test.ts)、[controllerGlyphs](../../tests/controllerGlyphs.test.ts) |
| 説明と成功演出 | [TutorialHud.renderStepCard](../../src/game-app/ui/TutorialHud.ts#L152)、[TutorialHud.playSuccessEffect](../../src/game-app/ui/TutorialHud.ts#L102) | 本文内のグリフは [ControllerGlyphs.renderTutorialDescriptionHtml](../../src/shared/ControllerGlyphs.ts#L367)、ステップ更新は [GameApp.updateTutorialPresentation](../../src/game-app/app/GameApp.ts#L1320) | [tutorialHud](../../tests/tutorialHud.test.ts)、[controllerGlyphs](../../tests/controllerGlyphs.test.ts) |

一般試合と共有する操作は [入力](input-hud.md)、編集の履歴と保存は [エディタ](editor.md) を参照。
