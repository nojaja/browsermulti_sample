// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { type ActorVehicle, createCrowActorSource, type CrowActorWorld } from '../src/game-app/app/CrowActorSource';

describe('鳥を驚かせる車両・人物の探索', () => {
  /**
   * ワールド
   * @param vehicles 車両
   * @param pedestrians 歩行者
   * @returns ワールド
   */
  function worldOf(vehicles: ActorVehicle[], pedestrians: Array<{ x: number; y: number; alive: boolean }> = []) {
    return { vehicles, players: [], npcManager: { pedestrians } } as unknown as CrowActorWorld;
  }

  /**
   * 走っている車両
   * @param x X
   * @param y Y
   * @param vx 速度 X
   * @returns 車両
   */
  function mover(x: number, y: number, vx = 5): ActorVehicle {
    return { x, y, vx, spec: { lengthMeters: 4, widthMeters: 2 } };
  }

  it('中心が原点でなくても、爆発した車両と倒れた歩行者を除いた最寄りを返す（半径ちょうどを含む）', () => {
    const world = worldOf(
      [
        { x: 50, y: 60, exploded: true },
        { x: 53, y: 64 },
      ],
      [
        { x: 50, y: 61, alive: false },
        { x: -50, y: -60, alive: true },
      ],
    );
    const src = createCrowActorSource(() => world);
    const out = { x: 0, y: 0 };
    expect(src.findNearest(50, 60, 5, out)).toBe(true);
    expect(out).toEqual({ x: 53, y: 64 });
    expect(src.findNearest(50, 60, 4.99, out)).toBe(false);
    expect(src.findNearest(-50, -60, 1, out)).toBe(true);
    expect(out).toEqual({ x: -50, y: -60 });
  });

  it('轢く判定は 2m/秒ちょうどを含み、原点から離れた場所でも車体の中だけに効く', () => {
    const src = createCrowActorSource(() => worldOf([mover(50, 60, 2), mover(80, 60, 1.99)]));
    src.refresh();
    expect(src.vehicleCovers(51.9, 60.9)).toBe(true);
    expect(src.vehicleCovers(51.9, 59.1)).toBe(true);
    expect(src.vehicleCovers(50, 63)).toBe(false);
    expect(src.vehicleCovers(80, 60)).toBe(false);
  });

  it('車両が減ったら前のフレームの車両は使わず、256 台を超えた分は集めない', () => {
    let vehicles = [mover(50, 60), mover(90, 60)];
    const src = createCrowActorSource(() => worldOf(vehicles));
    src.refresh();
    expect(src.vehicleCovers(90, 60)).toBe(true);
    vehicles = [mover(50, 60)];
    src.refresh();
    expect(src.vehicleCovers(90, 60)).toBe(false);
    vehicles = Array.from({ length: 258 }, (_, i) => mover(i * 10, 0));
    src.refresh();
    expect(src.vehicleCovers(2550, 0)).toBe(true);
    expect(src.vehicleCovers(2560, 0)).toBe(false);
  });
});
