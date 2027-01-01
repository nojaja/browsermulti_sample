import disposal from '../src/game-app/app/SceneDisposal.ts?raw';
import { describe, expect, it } from 'vitest';
import editor from '../src/editor/main.ts?raw';
import runner from '../src/game-app/app/V3PreviewRunner.ts?raw';
import main from '../src/game-app/main.ts?raw';
import { checkWiring, readGameAppSource } from './helpers/gameAppSource';

// visual_update_daytime_tokyo_spec §6（ソース検査）
describe('ポストエフェクトの配線（ゲーム本体・実ゲームプレビュー・エディタ）', () => {
  const game = readGameAppSource();

  it('GameApp は描画機能からパイプラインを作り、描画はすべて renderScene を通す', () => {
    checkWiring(game, /createPostFxPipeline\(this\.renderer, toPostFxOptions\(this\.graphicsFeatures\), tod\)/);
    // 直接描く経路は renderScene の中（ポストエフェクト無効時）の 1 か所だけ
    expect(game.match(/this\.renderer\.render\(this\.scene, this\.cameraCtrl\.camera\)/g)).toHaveLength(1);
    expect(game.match(/this\.renderScene\(\)/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  });

  it('GameApp はリサイズ・画素比の変更・時間帯の変更・事前コンパイル・破棄をパイプラインへ伝える', () => {
    checkWiring(game, /this\.postFx\?\.setSize\(\)/);
    checkWiring(game, /this\.postFx\?\.setDayBlend\(look\.blend\)/);
    checkWiring(game, /this\.postFx\.warmUp\(/);
    // 破棄は DISPOSABLE_KEYS の各項目の dispose() で行う
    checkWiring(disposal, /'postFx',/);
    checkWiring(disposal, /target\[key\]\?\.dispose\(\)/);
  });

  it('GameApp は爆発・火炎瓶の着弾で衝撃（陽炎・色収差）を起こす', () => {
    expect(game.match(/this\.triggerPostFxShock\(/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    checkWiring(game, /computeShockStrength\(/);
  });

  it('実ゲームプレビューは map レイヤーへエントリポイントからパイプラインを注入し、X キーで衝撃を試せる', () => {
    checkWiring(
      main,
      /createPostFx: \(renderer\) => createPostFxPipeline\(renderer, toPostFxOptions\(previewFeatures\), 'noon'\)/,
    );
    checkWiring(runner, /options\.createPostFx\?\.\(renderer\)/);
    checkWiring(runner, /postFx\.render\(scene, camera\)/);
    checkWiring(runner, /postFx\?\.setSize\(\)/);
    checkWiring(runner, /postFx\?\.triggerShock\(/);
  });

  it('エディタの 3D 簡易プレビューも同じパイプラインで描く', () => {
    checkWiring(editor, /createPostFxPipeline\(renderer3d, toPostFxOptions\(editorFeatures\), 'noon'\)/);
    checkWiring(editor, /postFx3d\.render\(scene3d,/);
    checkWiring(editor, /postFx3d\?\.setSize\(\)/);
  });
});
