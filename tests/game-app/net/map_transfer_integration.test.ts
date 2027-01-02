import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { MapWaitLobbyError, MatchNetBridge, type MatchNetContext } from '../../../src/game-app/app/MatchNetBridge';
import type { HostSessionEntry } from '../../../src/game-app/app/screens/LobbyScreens';
import type { PeerMessageChannel } from '../../../src/game-app/net/RoomSignaling';
import {
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  saveProjectToOpfs,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { invalidateV3MapProjectCache, loadV4MapProject, MapNotFoundError } from '../../../src/map/V3RuntimeBridge';

/** テスト用の無操作関数 */
function noop(): void {}

/**
 * 応答が来ない場合に既定の 30 秒を待たず短時間で失敗させる
 * @param promise 待機対象
 * @param ms 打ち切りまでの時間 (ms)
 * @returns 待機対象の結果
 */
function withTimeout<T>(promise: Promise<T>, ms = 2000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no response within ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * テスト用モックメッセージチャネルを作成する
 * @param send 送信ハンドラ
 * @returns PeerMessageChannel モック
 */
function createMockChannel<T>(send: (data: T) => void = noop): PeerMessageChannel<T> {
  return {
    readyState: 'open',
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send,
    addEventListener: noop,
  };
}

/**
 * テスト用の最小カスタムプロジェクトを生成する
 * @param id マップ ID
 * @returns MapProject
 */
function createCustomProject(id: string): MapProject {
  return {
    version: '3.0',
    id,
    spec: {
      id,
      name: `カスタム:${id}`,
      description: 'P2P配布テスト用',
      chunksX: 2,
      chunksY: 2,
      seed: 321,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 16 * 16 }, () => ({
      z: 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    })),
    objects: [],
  };
}

/**
 * テスト用のモック MatchNetContext を生成する
 * @param matchInProgress 試合中かどうか
 * @param guestSend ゲスト送信関数
 * @returns MatchNetContext モック
 */
function createMockContext(matchInProgress: boolean, guestSend?: (data: string) => void): MatchNetContext {
  const base: Record<string, unknown> = {
    storage: {},
    audio: {},
    /** @returns 試合中フラグ */
    getMatchInProgress: () => matchInProgress,
    /** @returns ゲストイベントチャネル */
    getGuestEventChannel: () => (guestSend ? createMockChannel<string>(guestSend) : null),
  };
  return new Proxy(base, {
    /**
     * 未定義プロパティへのアクセスに noop 関数を返す
     * @param target ベースオブジェクト
     * @param prop プロパティ名
     * @returns 値または noop
     */
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return noop;
    },
  }) as unknown as MatchNetContext;
}

describe('P2P マップ配布統合 (404 -> ホスト tar.gz 配布 / ゲーム中はロビー待機)', () => {
  beforeEach(() => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    invalidateV3MapProjectCache();
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
    invalidateV3MapProjectCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ゲーム開始前は 404 時にホストから tar.gz を配布してゲストの OPFS へ展開できること', async () => {
    // 1. ホスト側 OPFS にカスタムマップを保存
    await saveProjectToOpfs(createCustomProject('host_only_map'), 'custom');
    const hostBridge = new MatchNetBridge(createMockContext(false));

    const guestInbox: string[] = [];
    const hostSession: HostSessionEntry = {
      peerId: 'guest_1',
      trysteroPeerId: 'tr_1',
      announcedJoin: true,
      isSpectator: false,
      joinedMidGame: false,
      session: {
        stateChannel: createMockChannel<ArrayBuffer>(),
        eventChannel: createMockChannel<string>((data) => guestInbox.push(data)),
      },
    };

    // 2. ゲスト側: 別 OPFS に切り替え + fetch は 404 を返すようモック
    const guestFs = new InMemoryMapFsAdapter();
    const guestCtx = createMockContext(false, noop);
    const guestBridge = new MatchNetBridge(guestCtx);

    // ホスト側アダプタで tar.gz パックを実行し、ゲストへメッセージ群を配送
    hostBridge.handleHostGuestMessage(
      {} as HTMLDivElement,
      hostSession,
      JSON.stringify({ type: 'map_request', mapId: 'host_only_map' }),
      noop,
      noop,
      noop,
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(guestInbox.length).toBeGreaterThanOrEqual(3);

    // ゲスト側 OPFS へ切り替えて 404 -> onNotFound で受信
    setV4MapStorageAdapter(guestFs);
    /** @returns 404 レスポンス */
    const fetch404 = async () => new Response(null, { status: 404 });
    vi.stubGlobal('fetch', vi.fn(fetch404));

    /**
     * ゲスト側で受信メッセージを再生して tar.gz を返すテスト用フォールバック
     * @param id マップ ID
     * @returns tar.gz バイト列
     */
    const onNotFound = async (id: string) => {
      const reqPromise = guestBridge.requestMapFromHost(id);
      for (const msgStr of guestInbox) {
        (
          guestBridge as unknown as { handleGuestEventMessage(m: Record<string, unknown>): void }
        ).handleGuestEventMessage(JSON.parse(msgStr) as Record<string, unknown>);
      }
      return withTimeout(reqPromise);
    };

    const loaded = await loadV4MapProject('host_only_map', { onNotFound });

    expect(loaded.spec.id).toBe('host_only_map');
    expect(loaded.spec.name).toBe('カスタム:host_only_map');
  });

  it('ゲーム中 (matchInProgress && joinedMidGame) の map_request には map_wait_lobby を返し配布しないこと', async () => {
    await saveProjectToOpfs(createCustomProject('host_only_map'), 'custom');
    const hostBridge = new MatchNetBridge(createMockContext(true));
    const guestInbox: string[] = [];
    const hostSession: HostSessionEntry = {
      peerId: 'guest_2',
      trysteroPeerId: 'tr_2',
      announcedJoin: true,
      isSpectator: false,
      joinedMidGame: true,
      session: {
        stateChannel: createMockChannel<ArrayBuffer>(),
        eventChannel: createMockChannel<string>((data) => guestInbox.push(data)),
      },
    };

    hostBridge.handleHostGuestMessage(
      {} as HTMLDivElement,
      hostSession,
      JSON.stringify({ type: 'map_request', mapId: 'host_only_map' }),
      noop,
      noop,
      noop,
    );
    await new Promise((r) => setTimeout(r, 10));

    expect(guestInbox).toHaveLength(1);
    expect(JSON.parse(guestInbox[0])).toEqual({
      type: 'map_wait_lobby',
      mapId: 'host_only_map',
      reason: 'match_in_progress',
    });

    const guestBridge = new MatchNetBridge(createMockContext(false, noop));
    const reqPromise = guestBridge.requestMapFromHost('host_only_map');
    (guestBridge as unknown as { handleGuestEventMessage(m: Record<string, unknown>): void }).handleGuestEventMessage(
      JSON.parse(guestInbox[0]) as Record<string, unknown>,
    );
    await expect(withTimeout(reqPromise)).rejects.toThrow(MapWaitLobbyError);
  });

  it('onNotFound 未指定で 404 の場合は MapNotFoundError を送出すること', async () => {
    /** @returns 404 レスポンス */
    const fetch404 = async () => new Response(null, { status: 404 });
    vi.stubGlobal('fetch', vi.fn(fetch404));
    await expect(loadV4MapProject('nonexistent_map')).rejects.toThrow(MapNotFoundError);
  });

  it('SPA フォールバック等で text/html が返された場合も 404 相当として MapNotFoundError を送出すること', async () => {
    /** @returns HTML フォールバックレスポンス */
    const fetchHtml = async () =>
      new Response('<!doctype html><html></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    vi.stubGlobal('fetch', vi.fn(fetchHtml));
    await expect(loadV4MapProject('spa_fallback_map')).rejects.toThrow(MapNotFoundError);
  });
});
