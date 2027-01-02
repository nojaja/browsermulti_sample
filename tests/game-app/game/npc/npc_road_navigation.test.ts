import { describe, expect, it } from 'vitest';
import {
  chooseNextDirectionAngle,
  getTrafficLightState,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from '../../../../src/game-app/game/npc/RoadNavigation';
import {
  generateCityMap,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../../../../src/map/MapData';
import { RAIL_TEST_MAP } from '../../../helpers/map/testMaps';

describe('npc_vehicle_ai_spec.md §2: 道路網ナビゲーション・交通ルール', () => {
  it('緑矢印の方向に従って進行角度を決定し、新方向矢印へ進入すると自動追従する', () => {
    const map = generateCityMap('shibuya');
    // 単一矢印の方向変換
    expect(chooseNextDirectionAngle(ROAD_ARROW_RIGHT, 0, false, 0.5)).toBeCloseTo(0, 5);
    expect(chooseNextDirectionAngle(ROAD_ARROW_DOWN, 0, false, 0.5)).toBeCloseTo(Math.PI / 2, 5);
    expect(chooseNextDirectionAngle(ROAD_ARROW_LEFT, 0, false, 0.5)).toBeCloseTo(Math.PI, 5);
    expect(chooseNextDirectionAngle(ROAD_ARROW_UP, 0, false, 0.5)).toBeCloseTo(-Math.PI / 2, 5);

    // マップ上の実際の道路タイルでも常に有効な角度が返る
    let roadIdx = -1;
    for (let i = 0; i < map.tiles.length; i++) {
      if (map.tiles[i] === TileType.ROAD && map.roadArrows[i] > 0) {
        roadIdx = i;
        break;
      }
    }
    expect(roadIdx).toBeGreaterThanOrEqual(0);
    const arrow = map.roadArrows[roadIdx];
    expect(arrow).toBeGreaterThan(0);
    const angle = chooseNextDirectionAngle(arrow, -Math.PI / 2, false, 0.5);
    expect(Number.isFinite(angle)).toBe(true);
  });

  it('信号機のない交差点では複数矢印があっても原則「直進」を選択する', () => {
    // 縦(UP)と横(RIGHT)の複数矢印がある交差点で、現在右向き(0)で進入した場合
    const multiArrow = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN;
    // hasTrafficLight = false なら乱数に関わらず直進 (0 rad = RIGHT) を維持
    expect(chooseNextDirectionAngle(multiArrow, 0, false, 0.0)).toBeCloseTo(0, 5);
    expect(chooseNextDirectionAngle(multiArrow, 0, false, 0.99)).toBeCloseTo(0, 5);

    // hasTrafficLight = true なら右左折分岐を選択できる
    const turned = chooseNextDirectionAngle(multiArrow, 0, true, 0.95);
    expect(Math.abs(turned)).toBeGreaterThan(0.1);
  });

  it('信号機のある交差点では道路が続いている方向からランダムに選定し、低確率でUターンも選択する', () => {
    const fourWay = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN | ROAD_ARROW_LEFT;
    let straightCount = 0;
    let leftCount = 0;
    let rightCount = 0;
    let uturnCount = 0;

    for (let i = 0; i < 100; i++) {
      const r = i / 100;
      const chosen = chooseNextDirectionAngle(fourWay, 0, true, r);
      const diff = Math.atan2(Math.sin(chosen - 0), Math.cos(chosen - 0));
      if (Math.abs(diff) < 0.1) straightCount++;
      else if (Math.abs(diff - -Math.PI / 2) < 0.1) leftCount++;
      else if (Math.abs(diff - Math.PI / 2) < 0.1) rightCount++;
      else if (Math.abs(Math.abs(diff) - Math.PI) < 0.1) uturnCount++;
    }

    expect(straightCount).toBeGreaterThan(10);
    expect(leftCount).toBeGreaterThan(10);
    expect(rightCount).toBeGreaterThan(10);
    // 低確率 (1%〜15%) でUターンが選ばれること
    expect(uturnCount).toBeGreaterThan(0);
    expect(uturnCount).toBeLessThanOrEqual(15);

    // 後ろ (LEFT) に道路が続いていない3方向交差点ではUターンは選ばれない
    const threeWayNoBack = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN;
    for (let i = 0; i < 100; i++) {
      const chosen = chooseNextDirectionAngle(threeWayNoBack, 0, true, i / 100);
      const diff = Math.abs(Math.atan2(Math.sin(chosen - 0), Math.cos(chosen - 0)));
      expect(diff).toBeLessThan(Math.PI * 0.75);
    }
  });

  it('信号機はサイクルに応じて東西方向と南北方向の赤/青を切り替える', () => {
    const map = generateCityMap('shibuya');
    const tl = map.trafficLightZones[0];
    expect(tl).toBeDefined();

    // サイクル前半と後半で東西青/南北赤 ↔ 東西赤/南北青が切り替わる
    const t0 = tl.phaseOffsetSec + 5;
    const tHalf = tl.phaseOffsetSec + tl.cycleSec * 0.6;
    const s0EW = getTrafficLightState(tl, t0, 0); // 東向き
    const s0NS = getTrafficLightState(tl, t0, Math.PI / 2); // 南向き
    expect(s0EW).toBe('green');
    expect(s0NS).toBe('red');

    const s1EW = getTrafficLightState(tl, tHalf, 0);
    const s1NS = getTrafficLightState(tl, tHalf, Math.PI / 2);
    expect(s1EW).toBe('red');
    expect(s1NS).toBe('green');
  });

  it('通常運転は赤信号・停止線で停止し、攻撃的運転 (aggression=true) は無視して通過する', () => {
    const map = generateCityMap('shibuya');
    const tl = map.trafficLightZones[0];
    const redTime = tl.phaseOffsetSec + tl.cycleSec * 0.6;

    // 赤信号時: 通常運転は停止、攻撃的運転は無視
    expect(shouldStopAtSignalOrStopLine(map, tl.x, tl.y, 0, redTime, false, false)).toBe(true);
    expect(shouldStopAtSignalOrStopLine(map, tl.x, tl.y, 0, redTime, true, false)).toBe(false);

    // 停止線タイル上: stopLineHandled=false かつ通常運転なら一時停止、攻撃的運転なら無視
    let stopTx = 0;
    let stopTy = 0;
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        if (map.stopLines[ty * map.width + tx] > 0) {
          stopTx = tx;
          stopTy = ty;
          break;
        }
      }
      if (stopTx > 0) break;
    }
    const wx = (stopTx + 0.5) * map.tileSize;
    const wy = (stopTy + 0.5) * map.tileSize;
    // 信号が青または信号なしの時間帯で停止線のみの判定を検証
    const stopTl = map.trafficLightZones.find((z) => Math.hypot(z.x - wx, z.y - wy) <= z.radius);
    const greenTime = stopTl ? stopTl.phaseOffsetSec + 0.5 : 0;
    const dirAngle = 0; // greenTime では東西が青
    expect(shouldStopAtSignalOrStopLine(map, wx, wy, dirAngle, greenTime, false, false)).toBe(true);
    expect(shouldStopAtSignalOrStopLine(map, wx, wy, dirAngle, greenTime, false, true)).toBe(false);
    expect(shouldStopAtSignalOrStopLine(map, wx, wy, dirAngle, greenTime, true, false)).toBe(false);
  });

  /**
   * 条件に一致するタイル中心座標の検索
   *
   * マップを走査して指定された述語を満たす最初のタイルのワールド中心座標を返す。
   * 歩道およびトンネルブロッカーの探索ループを共通化し認知的複雑度を抑えるために定義。
   * @param map - 検索対象の CityMap インスタンス
   * @param predicate - タイルインデックスを受け取る判定関数
   * @returns 見つかったタイルのワールド中心座標。存在しない場合は null
   */
  function findTileWorldCenter(
    map: ReturnType<typeof generateCityMap>,
    predicate: (idx: number) => boolean,
  ): { x: number; y: number } | null {
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        if (predicate(ty * map.width + tx)) {
          return { x: (tx + 0.5) * map.tileSize, y: (ty + 0.5) * map.tileSize };
        }
      }
    }
    return null;
  }

  it('通常AI車両は歩道タイルを回避し、非列車車両はトンネルブロッカーで遮断される', () => {
    const map = generateCityMap(RAIL_TEST_MAP);
    const swPos = findTileWorldCenter(map, (idx) => map.tiles[idx] === TileType.SIDEWALK);
    expect(swPos).not.toBeNull();
    expect(shouldAvoidSidewalk(map, swPos!.x, swPos!.y, false)).toBe(true);
    // パニック/攻撃的運転時は歩道回避を解除できる
    expect(shouldAvoidSidewalk(map, swPos!.x, swPos!.y, true)).toBe(false);

    const tbPos = findTileWorldCenter(map, (idx) => map.tunnelBlockers[idx] > 0);
    expect(tbPos).not.toBeNull();
    expect(isTunnelBlockedForVehicle(map, tbPos!.x, tbPos!.y, 'taxi')).toBe(true);
    expect(isTunnelBlockedForVehicle(map, tbPos!.x, tbPos!.y, 'train')).toBe(false);
  });
});
