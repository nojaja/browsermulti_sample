import { describe, expect, it } from 'vitest';
import {
  buildRelaySummary,
  EvaluateDiagnosticsInput,
  evaluateConnectionDiagnostics,
  mapWebSocketReadyState,
} from '../src/game-app/net/ConnectionDiagnostics';

describe('ConnectionDiagnostics', () => {
  it('WebSocket readyState をリレー状態文字列へ変換する', () => {
    expect(mapWebSocketReadyState(0)).toBe('connecting');
    expect(mapWebSocketReadyState(1)).toBe('open');
    expect(mapWebSocketReadyState(2)).toBe('closing');
    expect(mapWebSocketReadyState(3)).toBe('closed');
    expect(mapWebSocketReadyState(99)).toBe('closed');
  });

  it('リレーソケット一覧から集計サマリーを返す', () => {
    const summary = buildRelaySummary({
      'wss://relay-a.example': { readyState: 1 },
      'wss://relay-b.example': { readyState: 0 },
      'wss://relay-c.example': { readyState: 3 },
      'wss://relay-d.example': { readyState: 2 },
    });
    expect(summary.total).toBe(4);
    expect(summary.open).toBe(1);
    expect(summary.connecting).toBe(1);
    expect(summary.closed).toBe(2);
    expect(summary.urls).toEqual([
      { url: 'wss://relay-a.example', state: 'open' },
      { url: 'wss://relay-b.example', state: 'connecting' },
      { url: 'wss://relay-c.example', state: 'closed' },
      { url: 'wss://relay-d.example', state: 'closing' },
    ]);
  });

  it('ゲスト: リレー未接続のまま 5 秒以上経過するとリレー接続で停滞と判定し対処方法を返す', () => {
    const diag = evaluateConnectionDiagnostics({
      role: 'guest',
      roomId: 'ABC234',
      elapsedSec: 6,
      relaySockets: { 'wss://relay-a.example': { readyState: 0 } },
      peers: {},
      hostHelloReceived: false,
      disconnected: false,
      lastError: null,
      online: true,
    });
    expect(diag.stage).toBe('relay_connecting');
    expect(diag.stalledStage).toContain('リレー');
    expect(diag.advice.length).toBeGreaterThan(0);
    expect(diag.advice.some((a) => a.includes('ファイアウォール') || a.includes('プロキシ'))).toBe(true);
  });

  it.each<
    {
      name: string;
      input: EvaluateDiagnosticsInput;
      expectedStage: string;
      expectedStall: string;
      expectedAdviceKeyword: string;
    }
  >([
    {
      name: 'オフライン時は最優先でネットワーク未接続の案内を返す',
      input: {
        role: 'guest' as const,
        roomId: 'ABC234',
        elapsedSec: 2,
        relaySockets: {},
        peers: {},
        hostHelloReceived: false,
        disconnected: false,
        lastError: null,
        online: false,
      },
      expectedStage: 'error',
      expectedStall: 'オフライン',
      expectedAdviceKeyword: 'インターネット',
    },
    {
      name: 'ゲスト: リレー接続済みだがホスト応答待ちが 8 秒以上続くと停滞箇所と対処方法を返す',
      input: {
        role: 'guest' as const,
        roomId: 'ABC234',
        elapsedSec: 9,
        relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
        peers: {},
        hostHelloReceived: false,
        disconnected: false,
        lastError: null,
        online: true,
      },
      expectedStage: 'waiting_peer',
      expectedStall: 'ホスト',
      expectedAdviceKeyword: 'ルームID',
    },
    {
      name: 'ゲスト: ICE が checking のまま 10 秒以上続くと NAT 越え停滞と対処方法を返す',
      input: {
        role: 'guest' as const,
        roomId: 'ABC234',
        elapsedSec: 12,
        relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
        peers: {
          'host-peer': { iceConnectionState: 'checking', connectionState: 'connecting', direct: false },
        },
        hostHelloReceived: false,
        disconnected: false,
        lastError: null,
        online: true,
      },
      expectedStage: 'peer_connecting',
      expectedStall: 'P2P',
      expectedAdviceKeyword: '同一 Wi-Fi',
    },
    {
      name: 'ゲスト: peer-connect-failed エラー時は error ステージと NAT/別回線の対処方法を返す',
      input: {
        role: 'guest' as const,
        roomId: 'ABC234',
        elapsedSec: 11,
        relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
        peers: {},
        hostHelloReceived: false,
        disconnected: false,
        lastError: { code: 'peer-connect-failed', message: 'ICE failed', turnConfigured: false },
        online: true,
      },
      expectedStage: 'error',
      expectedStall: 'P2P',
      expectedAdviceKeyword: '同一 Wi-Fi',
    },
  ])('$name', ({ input, expectedStage, expectedStall, expectedAdviceKeyword }) => {
    const diag = evaluateConnectionDiagnostics(input);
    expect(diag.stage).toBe(expectedStage);
    expect(diag.stalledStage).toContain(expectedStall);
    expect(diag.advice.some((a) => a.includes(expectedAdviceKeyword))).toBe(true);
  });

  it('ゲスト: ホストからの hello 受信後は connected ステージになり停滞なしになる', () => {
    const diag = evaluateConnectionDiagnostics({
      role: 'guest',
      roomId: 'ABC234',
      elapsedSec: 3,
      relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
      peers: {
        'host-peer': { iceConnectionState: 'connected', connectionState: 'connected', direct: true },
      },
      hostHelloReceived: true,
      disconnected: false,
      lastError: null,
      online: true,
    });
    expect(diag.stage).toBe('connected');
    expect(diag.stalledStage).toBeNull();
    expect(diag.peerSummary.directConnected).toBe(1);
    expect(diag.steps.every((s) => s.status === 'done')).toBe(true);
  });

  it('ホスト: リレー接続済みでゲスト 0 人の場合は待機中として正常表示する', () => {
    const diag = evaluateConnectionDiagnostics({
      role: 'host',
      roomId: 'XYZ789',
      elapsedSec: 15,
      relaySockets: { 'wss://relay-a.example': { readyState: 1 } },
      peers: {},
      hostHelloReceived: false,
      disconnected: false,
      lastError: null,
      online: true,
    });
    expect(diag.stage).toBe('waiting_peer');
    expect(diag.stalledStage).toBeNull();
    expect(diag.steps.some((s) => s.label.includes('ゲスト'))).toBe(true);
  });

  it('ホスト: リレー 0 件で 5 秒以上ならリレー異常を警告する', () => {
    const diag = evaluateConnectionDiagnostics({
      role: 'host',
      roomId: 'XYZ789',
      elapsedSec: 7,
      relaySockets: { 'wss://relay-a.example': { readyState: 3 } },
      peers: {},
      hostHelloReceived: false,
      disconnected: false,
      lastError: null,
      online: true,
    });
    expect(diag.stage).toBe('relay_connecting');
    expect(diag.stalledStage).toContain('リレー');
    expect(diag.advice.length).toBeGreaterThan(0);
  });
});
