import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readGameAppSource } from './helpers/gameAppSource';

// visual_update_daytime_tokyo_spec §6（ソース検査）
describe('ポストエフェクトの配線（ゲーム本体・実ゲームプレビュー・エディタ）', () => {
  const game = readGameAppSource();

  it('GameApp は描画機能からパイプラインを作り、描画はすべて renderScene を通す', () => {
    expect(game).toMatch(/createPostFxPipeline\(this\.renderer, toPostFxOptions\(this\.graphicsFeatures\), tod\)/);
    // 直接描く経路は renderScene の中（ポストエフェクト無効時）の 1 か所だけ
    expect(game.match(/this\.renderer\.render\(this\.scene, this\.cameraCtrl\.camera\)/g)).toHaveLength(1);
    expect(game.match(/this\.renderScene\(\)/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  });

  it('GameApp はリサイズ・画素比の変更・時間帯の変更・事前コンパイル・破棄をパイプラインへ伝える', () => {
    expect(game).toMatch(/this\.postFx\?\.setSize\(\)/);
    expect(game).toMatch(/this\.postFx\?\.setDayBlend\(look\.blend\)/);
    expect(game).toMatch(/this\.postFx\.warmUp\(/);
    // 破棄は DISPOSABLE_KEYS の各項目の dispose() で行う
    expect(game).toMatch(/'postFx',/);
    expect(game).toMatch(/target\[key\]\?\.dispose\(\)/);
    expect(game).toMatch(/this\.updatePostFx\(this\.cameraCtrl, rawDt\)[\s\S]*this\.renderScene\(\)/);
    expect(game).toMatch(/this\.postFx\.update\(rawDt, cameraCtrl\.camera\)/);
    expect(game).toMatch(/this\.postFx\.setZoomBlur\(/);
  });

  it('GameApp は爆発・火炎瓶の着弾で衝撃（陽炎・色収差）を起こす', () => {
    expect(game.match(/this\.triggerPostFxShock\(/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(game).toMatch(/computeShockStrength\(/);
  });

  it('実ゲームプレビューは map レイヤーへエントリポイントからパイプラインを注入し、X キーで衝撃を試せる', () => {
    const main = fs.readFileSync('src/game-app/main.ts', 'utf8');
    expect(main).toMatch(
      /createPostFx: \(renderer\) => createPostFxPipeline\(renderer, toPostFxOptions\(previewFeatures\), 'noon'\)/,
    );
    const runner = fs.readFileSync('src/game-app/app/V3PreviewRunner.ts', 'utf8');
    expect(runner).toMatch(/options\.createPostFx\?\.\(renderer\)/);
    expect(runner).toMatch(/postFx\.render\(scene, camera\)/);
    expect(runner).toMatch(/postFx\?\.setSize\(\)/);
    expect(runner).toMatch(/postFx\?\.triggerShock\(/);
  });

  it('エディタの 3D 簡易プレビューも同じパイプラインで描く', () => {
    const editor = fs.readFileSync('src/editor/main.ts', 'utf8');
    expect(editor).toMatch(/createPostFxPipeline\(renderer3d, toPostFxOptions\(editorFeatures\), 'noon'\)/);
    expect(editor).toMatch(/postFx3d\.render\(scene3d,/);
    expect(editor).toMatch(/postFx3d\?\.setSize\(\)/);
  });
});
