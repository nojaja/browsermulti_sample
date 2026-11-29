import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('ホスト設定永続化・再戦時ホストロビー遷移・参照モード表示', () => {
  it('styles.css の .hud-spectate-banner に視認性向上のための白縁 text-shadow が設定されている', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');
    expect(css).toContain('.hud-spectate-banner');
    const blockMatch = css.match(/\.hud-spectate-banner\s*\{[\s\S]*?\}/);
    expect(blockMatch).not.toBeNull();
    expect(blockMatch![0]).toContain('text-shadow');
    expect(blockMatch![0]).toContain('#ffffff');
  });

  it('GameApp.ts のリザルト画面・ロビーUI・テキスト入力・スマホ縦画面90度回転表示が新仕様に準拠している', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/GameApp.ts'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');

    // 名前変更ボタンを廃止し、フォーカスアウト (blur) で反映
    expect(src).not.toContain('btn-host-rename');
    expect(src).not.toContain('btn-guest-rename');
    expect(src).toContain("addEventListener('blur'");

    // テキストボックス内での矢印キー保護
    expect(src).toContain('isTextInputElement');

    // マッチ設定・ルーム参加画面のキー操作説明
    expect(src).toContain('buildKeyControlsHelpHtml');

    // スマホ縦画面時は横表示強制オーバーレイを出さず、90度回転表示にする
    expect(src).not.toContain('orientation-lock-overlay');
    expect(css).not.toContain('orientation-lock-overlay');
    expect(src).toContain('is-portrait-rotated');
    expect(css).toContain('is-portrait-rotated');

    // リザルト画面: ホスト3ボタン + 1分タイムアウト、ゲスト2ボタン
    expect(src).toContain('btn-again');
    expect(src).toContain('btn-lobby');
    expect(src).toContain('btn-quit');
    expect(src).toContain('return_to_lobby');
    expect(src).toContain('60');
    expect(src).toContain('hud-spectate-banner');
    expect(src).toContain('loadHostLobbySettings');
    expect(src).toContain('saveHostLobbySettings');

    // ポーズメニューから設定画面を開ける & Escキー開閉 & BGM/SE個別音量スライダー
    expect(src).toContain('btn-pause-settings');
    expect(src).toContain("e.code === 'Escape'");
    expect(src).toContain('inp-bgm-vol');
    expect(src).toContain('inp-se-vol');
    expect(src).toContain('setBgmVolume');
    expect(src).toContain('setSeVolume');

    // 時間帯ライティング・操作方式・モバイル操作の即時反映
    expect(src).toContain('applyTimeOfDay');
    expect(src).toContain("addEventListener('change'");
  });
});
