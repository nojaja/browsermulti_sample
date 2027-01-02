import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('UI スクロールレイアウト (styles.css)', () => {
  it('.screen-overlay は画面より大きいカードでも上部までスクロールできるよう align-items: flex-start と .card の margin: auto を使用する', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/game-app/ui/styles.css'), 'utf-8');
    const overlayMatch = /\.screen-overlay\s*\{([^}]*)\}/.exec(css);
    expect(overlayMatch).not.toBeNull();
    const overlayBody = overlayMatch![1];
    expect(overlayBody).toMatch(/overflow-y\s*:\s*auto/);
    expect(overlayBody).not.toMatch(/align-items\s*:\s*center/);
    expect(overlayBody).toMatch(/align-items\s*:\s*flex-start/);

    const cardMatch = /\.card\s*\{([^}]*)\}/.exec(css);
    expect(cardMatch).not.toBeNull();
    const cardBody = cardMatch![1];
    expect(cardBody).toMatch(/margin\s*:\s*auto/);
  });
});
