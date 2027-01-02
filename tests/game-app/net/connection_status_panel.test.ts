// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { evaluateConnectionDiagnostics } from '../../../src/game-app/net/ConnectionDiagnostics';
import { ConnectionStatusPanel } from '../../../src/game-app/ui/ConnectionStatusPanel';

describe('ConnectionStatusPanel', () => {
  it('リレー状況・停滞箇所・対処方法を描画し、HTMLエスケープも行う', () => {
    const container = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    panel.mount(container);

    const diag = evaluateConnectionDiagnostics({
      role: 'guest',
      roomId: 'ABC234',
      elapsedSec: 7,
      relaySockets: {
        'wss://relay-1.example/<x>': { readyState: 0 },
        'wss://relay-2.example': { readyState: 3 },
      },
      peers: {},
      hostHelloReceived: false,
      disconnected: false,
      lastError: null,
      online: true,
    });
    panel.update(diag);

    expect(container.textContent).toContain('リレー 0/2');
    expect(container.textContent).toContain('停滞箇所: リレーサーバー接続');
    expect(container.textContent).toContain('対処方法');
    expect(container.textContent).toContain('wss://relay-1.example/<x>');
    expect(container.innerHTML).toContain('&lt;x&gt;');
  });

  it('更新時に details の開閉状態を保持する', () => {
    const container = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    panel.mount(container);

    const first = evaluateConnectionDiagnostics({
      role: 'host',
      roomId: 'XYZ789',
      elapsedSec: 1,
      relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
      peers: {},
      hostHelloReceived: false,
      disconnected: false,
      lastError: null,
      online: true,
    });
    panel.update(first);

    const details = container.querySelector('.conn-details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    details.open = true;

    panel.update({ ...first, elapsedSec: 2 });
    const nextDetails = container.querySelector('.conn-details') as HTMLDetailsElement;
    expect(nextDetails.open).toBe(true);
  });

  it('clear() で表示を消去する', () => {
    const container = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    panel.mount(container);
    panel.update(
      evaluateConnectionDiagnostics({
        role: 'guest',
        roomId: 'ABC234',
        elapsedSec: 1,
        relaySockets: {},
        peers: {},
        hostHelloReceived: false,
        disconnected: false,
        lastError: null,
        online: true,
      }),
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
    panel.clear();
    expect(container.innerHTML).toBe('');
  });
});
