import { describe, expect, it, vi } from 'vitest';
import type { PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { PLAYER_VISIBILITY_RADIUS } from '../../../src/game-app/game/constants';
import { TileType } from '../../../src/map/MapData';
import { idx, makeMap, makeQuery, TS } from '../../helpers/map/collisionQueryFixture';

/**
 * プレイヤーのテスト用スタブを作る
 * @param fields 上書きするフィールド
 * @returns プレイヤー
 */
function stubPlayer(fields: Partial<Record<'id' | 'x' | 'y' | 'vx' | 'vy', number | string>> & { vehicleId?: string }) {
  return { id: 'p1', x: 0, y: 0, vx: 0, vy: 0, vehicleId: null, ...fields } as unknown as PlayerActor;
}

describe('プレイヤーとの距離と視界', () => {
  it('除外したプレイヤー以外で最も近い距離を返す', () => {
    const near = stubPlayer({ id: 'near', x: 3, y: 0 });
    const far = stubPlayer({ id: 'far', x: 0, y: 5 });
    const query = makeQuery(makeMap(), {}, [near, far]);

    expect(query.minDistanceToPlayers(0, 0)).toBe(3);
    expect(query.minDistanceToPlayers(0, 0, 'near')).toBe(5);
    expect(makeQuery(makeMap()).minDistanceToPlayers(0, 0)).toBe(Infinity);
  });

  it('止まっている徒歩プレイヤーの可視半径ちょうどは視界内、除外したプレイヤーは見ない', () => {
    const R = PLAYER_VISIBILITY_RADIUS;
    const query = makeQuery(makeMap(), {}, [stubPlayer({})]);

    expect(query.isOutsideAllPlayersVisibility(R, 0)).toBe(false);
    expect(query.isOutsideAllPlayersVisibility(R + 0.01, 0)).toBe(true);
    expect(query.isOutsideAllPlayersVisibility(0, 0, 'p1')).toBe(true);
  });

  it.each([
    { scenario: '徒歩で秒速 0.5m 以下', player: { vx: 0.5 } },
    { scenario: '乗車中だが車両速度が取得できない（徒歩の速度で判定する）', player: { vehicleId: 'car' } },
  ])('$scenario なら先読みせず、可視半径のすぐ外は視界外とする', ({ player }) => {
    const query = makeQuery(makeMap(), {}, [stubPlayer(player)]);
    expect(query.isOutsideAllPlayersVisibility(PLAYER_VISIBILITY_RADIUS + 0.05, 0)).toBe(true);
  });

  it('速く走る徒歩プレイヤーは進行方向へ 0.15 秒先読みし、速度に応じて視界を広げる', () => {
    // camX = 6、camH = 20.8 + 40 × 0.72 = 49.6、視界半径 = 49.6 × 0.95 = 47.12
    const query = makeQuery(makeMap(), {}, [stubPlayer({ vx: 40 })]);
    /**
     * 地点が全プレイヤーの視界外かを返す
     * @param x X 座標
     * @param y Y 座標
     * @returns 視界外なら true
     */
    function outside(x: number, y: number): boolean {
      return query.isOutsideAllPlayersVisibility(x, y);
    }

    expect([outside(53, 0), outside(-41, 0), outside(53.2, 0), outside(56, 0)]).toEqual([false, false, true, true]);
    expect(outside(46, 30)).toBe(true);
    expect(outside(6, 47)).toBe(false);

    const vertical = makeQuery(makeMap(), {}, [stubPlayer({ vy: 40 })]);
    expect([vertical.isOutsideAllPlayersVisibility(0, 53), vertical.isOutsideAllPlayersVisibility(0, -41.5)]).toEqual([
      false,
      true,
    ]);
  });

  it('乗車中は車両の速度で 0.45 秒先読みし、止まっていても車両カメラの視界を使う', () => {
    const player = stubPlayer({ vehicleId: 'car', vx: 99 });
    const stopped = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 0, vy: 0 }) }, [player]);
    // camH = 36、視界半径 = 34.2
    expect([stopped.isOutsideAllPlayersVisibility(34, 0), stopped.isOutsideAllPlayersVisibility(34.4, 0)]).toEqual([
      false,
      true,
    ]);

    // camX = 9、camH = 36 + 20 × 0.9 = 54、視界半径 = 51.3
    const moving = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 20, vy: 0 }) }, [player]);
    expect([moving.isOutsideAllPlayersVisibility(60, 0), moving.isOutsideAllPlayersVisibility(-42.5, 0)]).toEqual([
      false,
      true,
    ]);
  });
});

describe('安全なスポーン地点', () => {
  const pb = { minX: 4, maxX: 44, minY: 4, maxY: 36, hasBorder: true };
  const valid = { x: 20, y: 20 };

  it.each([
    { side: '西', bad: { x: 4.5, y: 20 }, edge: { x: pb.minX + 0.6, y: 20 } },
    { side: '東', bad: { x: 43.5, y: 20 }, edge: { x: pb.maxX - 0.6, y: 20 } },
    { side: '北', bad: { x: 20, y: 4.5 }, edge: { x: 20, y: pb.minY + 0.6 } },
    { side: '南', bad: { x: 20, y: 35.5 }, edge: { x: 20, y: pb.maxY - 0.6 } },
  ])('境界の $side 側 0.6m 以内の固定地点を避け、ちょうど 0.6m は使う', ({ bad, edge }) => {
    expect(makeQuery(makeMap({ playableBounds: pb, spawnPoints: [bad, valid] })).selectSafeSpawnPoint()).toEqual(valid);
    expect(makeQuery(makeMap({ playableBounds: pb, spawnPoints: [edge, valid] })).selectSafeSpawnPoint()).toEqual(edge);
    const open = { ...pb, hasBorder: false };
    expect(makeQuery(makeMap({ playableBounds: open, spawnPoints: [bad, valid] })).selectSafeSpawnPoint()).toEqual(bad);
  });

  it('可視範囲外の候補が無ければ最も遠い候補、同距離なら先の候補を返す', () => {
    const player = stubPlayer({ id: 'other', x: 24, y: 20 });
    const far = { x: 24 + 10, y: 20 };
    const near = { x: 24 + 5, y: 20 };
    const mirror = { x: 24 - 10, y: 20 };

    expect(makeQuery(makeMap({ spawnPoints: [far, near] }), {}, [player]).selectSafeSpawnPoint()).toEqual(far);
    expect(makeQuery(makeMap({ spawnPoints: [far, mirror] }), {}, [player]).selectSafeSpawnPoint()).toEqual(far);
  });

  it('可視半径ちょうどの固定地点は可視範囲内として扱い、遠くの歩道を探す', () => {
    const player = stubPlayer({ id: 'other', x: 2, y: 2 });
    const map = makeMap({ spawnPoints: [{ x: 2 + PLAYER_VISIBILITY_RADIUS, y: 2 }] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;

    expect(makeQuery(map, {}, [player]).selectSafeSpawnPoint()).toEqual({ x: 9.5 * TS, y: 7.5 * TS });
  });

  it('可視範囲外の固定地点があれば歩道を探さずそこを返す', () => {
    const player = stubPlayer({ id: 'other', x: 2, y: 2 });
    const spot = { x: 40, y: 36 };
    const map = makeMap({ spawnPoints: [spot] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;

    expect(makeQuery(map, {}, [player]).selectSafeSpawnPoint()).toEqual(spot);
  });

  it('安全な候補が 1 つも無ければ固定地点から乱数で選ぶ', () => {
    const map = makeMap({
      spawnPoints: [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
      ],
    });
    map.tiles.fill(TileType.BUILDING);
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.6) }, [stubPlayer({ id: 'other' })]);

    expect(query.selectSafeSpawnPoint()).toEqual({ x: 6, y: 2 });
  });
});

describe('視界の境界と除外', () => {
  it('乗車中の視界半径ちょうどの地点は視界内とする', () => {
    const player = stubPlayer({ vehicleId: 'car' });
    const query = makeQuery(makeMap(), { getVehicleVelocity: vi.fn().mockReturnValue({ vx: 0, vy: 0 }) }, [player]);
    const viewRadius = Math.max(PLAYER_VISIBILITY_RADIUS, 36 * 0.95);
    expect(query.isOutsideAllPlayersVisibility(-viewRadius, 0)).toBe(false);
  });

  it('除外したプレイヤー以外の視界は判定に使う', () => {
    const query = makeQuery(makeMap(), {}, [stubPlayer({ id: 'a' }), stubPlayer({ id: 'b', x: 100 })]);
    expect(query.isOutsideAllPlayersVisibility(100, 0, 'a')).toBe(false);
    expect(query.isOutsideAllPlayersVisibility(0, 0, 'a')).toBe(true);
  });
});

describe('スポーン候補の選び方', () => {
  const player = stubPlayer({ id: 'other', x: 2, y: 2 });

  it('建物内など安全でない固定地点は、他の候補が無くても距離の評価に使わない', () => {
    const map = makeMap({
      spawnPoints: [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
      ],
    });
    map.tiles.fill(TileType.BUILDING);
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.1) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual({ x: 2, y: 2 });
  });

  it('可視範囲外の固定地点を、より遠い歩道より優先する', () => {
    const spot = { x: 34, y: 2 };
    const map = makeMap({ spawnPoints: [spot] });
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0.99) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual(spot);
  });

  it('可視範囲外の歩道が複数あれば、最も遠いものではなく乱数で選ぶ', () => {
    const map = makeMap({ spawnPoints: [{ x: 4, y: 4 }] });
    map.tiles[idx(8, 2)] = TileType.SIDEWALK;
    map.tiles[idx(9, 7)] = TileType.SIDEWALK;
    const query = makeQuery(map, { random: vi.fn().mockReturnValue(0) }, [player]);
    expect(query.selectSafeSpawnPoint()).toEqual({ x: 8.5 * TS, y: 2.5 * TS });
  });

  it('他のプレイヤーがいなければ安全な固定地点から乱数で選ぶ', () => {
    const spots = [
      { x: 10, y: 10 },
      { x: 30, y: 30 },
    ];
    const query = makeQuery(makeMap({ spawnPoints: spots }), { random: vi.fn().mockReturnValue(0.6) });
    expect(query.selectSafeSpawnPoint()).toEqual(spots[1]);
    expect(makeQuery(makeMap({ spawnPoints: spots }), {}, [player]).selectSafeSpawnPoint('other')).toEqual(spots[0]);
  });
});
