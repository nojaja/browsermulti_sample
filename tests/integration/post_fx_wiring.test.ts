import { describe, expect, it } from 'vitest';
import { readGameAppSource } from '../helpers/app/gameAppSource';

// visual_update_daytime_tokyo_spec §6。部品どうしの受け渡しは gameapp_*・v3_preview_runner・editor_entry のテストで確かめる
describe('ゲーム本体の描画の経路', () => {
  it('ポストエフェクトを通さずに直接描くのは、ポストエフェクトが無効なときの 1 か所だけ', () => {
    const direct = readGameAppSource().match(/this\.renderer\.render\(this\.scene, this\.cameraCtrl\.camera\)/g);
    expect(direct).toHaveLength(1);
  });
});
