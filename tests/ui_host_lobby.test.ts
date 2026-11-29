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

  it('GameApp.ts のリザルト「もう一度遊ぶ」ボタンはホスト状態を維持して showLobbyScreen(this.isMultiplayerHost) を呼ぶ', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/GameApp.ts'), 'utf8');
    expect(src).toContain('this.showLobbyScreen(this.isMultiplayerHost)');
    expect(src).toContain('hud-spectate-banner');
    expect(src).toContain('loadHostLobbySettings');
    expect(src).toContain('saveHostLobbySettings');
  });
});
