// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GameApp } from '../src/game-app/app/GameApp';
import { WorldState } from '../src/game-app/game/WorldState';
import { gameAppParts } from './helpers/gameAppParts';
import { disposeTrackedGameApps, trackGameApp } from './helpers/gameAppTracker';

// 生成した GameApp を破棄し、window へ登録したリスナーを後続のテスト（別ファイル含む）へ残さない
afterEach(() => disposeTrackedGameApps());

describe('ゲスト退出時のキルログ表示とプレイヤーリスト削除', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('WorldState.removePlayer はプレイヤーを players と rules.combatants から削除し乗車車両を解放する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const host = world.addPlayer('p1', 'Host', false);
    const guest = world.addPlayer('p2', 'GuestA', false);
    const veh = world.spawnVehicle('taxi', guest.x + 2, guest.y, 0);
    guest.vehicleId = veh.id;
    veh.driverId = guest.id;

    expect(world.players.has('p2')).toBe(true);
    expect(world.rules.combatants.some((c) => c.id === 'p2')).toBe(true);

    const removed = world.removePlayer('p2');
    expect(removed).toBe(guest);
    expect(world.players.has('p2')).toBe(false);
    expect(world.rules.combatants.some((c) => c.id === 'p2')).toBe(false);
    expect(veh.driverId).toBeNull();
    expect(world.players.has(host.id)).toBe(true);
  });

  it('試合中にゲストが退出するとキルログに退出通知が追加され、プレイヤーリストと他ゲストへ同期される', () => {
    const app = trackGameApp(new GameApp(document.getElementById('app')!));
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.addPlayer('p1', 'Host', false);
    world.addPlayer('p2', 'GuestA', false);

    const sentMessages: string[] = [];
    const internal = gameAppParts<{
      world: WorldState | null;
      matchInProgress: boolean;
      isMultiplayerHost: boolean;
      hostSessions: Array<{
        trysteroPeerId: string;
        peerId: string;
        guestName?: string;
        announcedJoin?: boolean;
        isSpectator?: boolean;
        session: { eventChannel: { readyState: string; send: (msg: string) => void } };
      }>;
      noticeStack: { getLayoutState: () => { centerNotices: Array<{ text: string; kind: string }> } };
      handleGuestMatchDeparture: (hs: unknown) => void;
    }>(app);

    internal.world = world;
    internal.matchInProgress = true;
    internal.isMultiplayerHost = true;
    const leavingSession = {
      trysteroPeerId: 'peer-2',
      peerId: 'p2',
      guestName: 'GuestA',
      announcedJoin: true,
      isSpectator: false,
      session: {
        eventChannel: {
          readyState: 'closed',
          /**
           * テスト用クローズ済み送信モック
           */
          send: () => {},
        },
      },
    };
    const stayingSession = {
      trysteroPeerId: 'peer-3',
      peerId: 'p3',
      guestName: 'GuestB',
      announcedJoin: true,
      isSpectator: false,
      session: {
        eventChannel: {
          readyState: 'open',
          /**
           * テスト用イベント送信モック
           * @param msg 送信文字列
           */
          send: (msg: string) => {
            sentMessages.push(msg);
          },
        },
      },
    };
    internal.hostSessions = [leavingSession, stayingSession];

    internal.handleGuestMatchDeparture(leavingSession);

    expect(world.players.has('p2')).toBe(false);
    expect(world.rules.combatants.some((c) => c.id === 'p2')).toBe(false);
    const notices = internal.noticeStack.getLayoutState().centerNotices;
    expect(notices.some((n) => n.text.includes('GuestA') && n.text.includes('退出') && n.kind === 'kill')).toBe(true);
    expect(sentMessages.some((m) => m.includes('HUD_NOTICE') && m.includes('GuestA'))).toBe(true);
    expect(sentMessages.some((m) => m.includes('PLAYER_LEFT') && m.includes('p2'))).toBe(true);
  });
});
