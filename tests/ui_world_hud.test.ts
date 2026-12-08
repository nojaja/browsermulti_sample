// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { KillCause } from '../src/game/rules/GameRules';
import { WorldState } from '../src/game/WorldState';
import { decodeRadarPositionsPacket, encodeRadarPositionsPacket } from '../src/net/BinaryProtocol';
import { FLOATING_SCORE_POOL_SIZE, FloatingScorePool, getScorePopupStyle } from '../src/ui/FloatingScorePool';
import { computeNameTags, computeOrbitArrowPositions, computeRadarIndicators } from '../src/ui/RadarIndicator';
import { NAMETAG_SPRITE_SCALE } from '../src/ui/WorldHudRenderer';

describe('ワールド空間 UI 仕様: フローティングスコア・公転矢印・ネームタグ', () => {
  it('フローティングスコア: 32個ゼロGCプールで上限超過時は最古スロットを再利用する', () => {
    const pool = new FloatingScorePool();
    expect(pool.capacity).toBe(FLOATING_SCORE_POOL_SIZE);
    expect(pool.capacity).toBe(32);

    for (let i = 0; i < 35; i++) {
      pool.spawn(i, i, 0.5, 2000, 'kill_weapon');
    }
    expect(pool.activeCount).toBe(32);
    // 最古の 0, 1, 2 は上書きされ、最新 34 が存在する
    const amountsAndX = pool.getActiveItems().map((it) => it.x);
    expect(amountsAndX).not.toContain(0);
    expect(amountsAndX).toContain(34);
  });

  it('フローティングスコア: Z飛び出し急拡大 (0.6 -> 2.4〜3.0) と後半半透明フェードアウトを行う', () => {
    const pool = new FloatingScorePool();
    pool.spawn(10, 20, 0.5, 2000, 'kill_weapon');

    // 出現直後
    const start = pool.getActiveItems()[0];
    expect(start.scale).toBeCloseTo(0.6, 2);
    expect(start.alpha).toBeCloseTo(0.95, 2);

    // u = 0.25 付近で最大サイズ (2.4〜3.0) に到達
    pool.update(start.duration * 0.25);
    expect(start.scale).toBeGreaterThanOrEqual(2.4);
    expect(start.scale).toBeLessThanOrEqual(3.0);
    expect(start.alpha).toBeCloseTo(0.95, 2);

    // u = 0.7 付近で半透明フェード中 (0 < alpha < 0.55)
    pool.update(start.duration * 0.45);
    expect(start.alpha).toBeGreaterThan(0);
    expect(start.alpha).toBeLessThan(0.55);

    // ライフタイム終了で非アクティブ化
    pool.update(start.duration * 0.4);
    expect(pool.activeCount).toBe(0);
  });

  it('フローティングスコア: アクション種別ごとのカラーコーディング体系を持つ', () => {
    const s2000 = getScorePopupStyle(2000, 'kill_weapon');
    const s1000 = getScorePopupStyle(1000, 'kill_ram');
    const s300 = getScorePopupStyle(300, 'vehicle_destroy');
    const s100 = getScorePopupStyle(100, 'vehicle_hit');
    const s50 = getScorePopupStyle(50, 'carjack');
    const s1 = getScorePopupStyle(1, 'minor_hit');

    expect(s2000.topColor).not.toBe(s1000.topColor);
    expect(s1000.topColor).not.toBe(s300.topColor);
    expect(s100.topColor).not.toBe(s1.topColor);
    expect(s50.scaleMultiplier).toBeGreaterThan(s1.scaleMultiplier);
  });

  it('公転型方向矢印: 徒歩0.7ブロック/乗車1.1ブロックの公転半径で配置し、近接閾値未満で縮小/フェードする', () => {
    const indicators = computeRadarIndicators({ id: 'p1', x: 100, y: 100 }, [
      { id: 'p2', x: 150, y: 100, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
      { id: 'p3', x: 102, y: 100, alive: true, invisTimer: 0, colorIndex: 2, isTagTarget: false },
    ]);

    const onFoot = computeOrbitArrowPositions(100, 100, false, indicators);
    const farArrow = onFoot.find((a) => a.id === 'p2')!;
    const nearArrow = onFoot.find((a) => a.id === 'p3')!;

    // 徒歩時 R_ring = 0.7 ブロック (1ブロック = 4.0m -> 2.8m)
    expect(Math.hypot(farArrow.worldX - 100, farArrow.worldY - 100)).toBeCloseTo(2.8, 2);
    expect(farArrow.alpha).toBeCloseTo(1.0, 2);

    // 近接閾値未満は縮小・フェード
    expect(nearArrow.alpha).toBeLessThan(1.0);
    expect(nearArrow.scale).toBeLessThan(1.0);

    // 乗車時 R_ring = 1.1 ブロック (4.4m)
    const inCar = computeOrbitArrowPositions(100, 100, true, indicators);
    const farCarArrow = inCar.find((a) => a.id === 'p2')!;
    expect(Math.hypot(farCarArrow.worldX - 100, farCarArrow.worldY - 100)).toBeCloseTo(4.4, 2);

    // 遠距離減衰: 200m では縮小・半透明になり、2チャンク分 (400m) 以上離れると完全透明になる
    const distIndicators = computeRadarIndicators({ id: 'p1', x: 0, y: 0 }, [
      { id: 'mid', x: 200, y: 0, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
      { id: 'veryFar', x: 400, y: 0, alive: true, invisTimer: 0, colorIndex: 2, isTagTarget: false },
    ]);
    const distArrows = computeOrbitArrowPositions(0, 0, false, distIndicators);
    const midArrow = distArrows.find((a) => a.id === 'mid')!;
    const veryFarArrow = distArrows.find((a) => a.id === 'veryFar')!;
    expect(midArrow.alpha).toBeGreaterThan(0);
    expect(midArrow.alpha).toBeLessThan(1.0);
    expect(midArrow.scale).toBeLessThan(1.0);
    expect(veryFarArrow.alpha).toBe(0);
  });

  it('画面端へ移動中の矢印は、割合に合わせて公転の位置から画面端の位置（ワールド）へ動き、透明度・大きさも 1 へ近づく', () => {
    const [ind] = computeRadarIndicators({ id: 'p1', x: 0, y: 0 }, [
      { id: 'p2', x: 300, y: 0, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: false },
    ]);
    const ring = computeOrbitArrowPositions(0, 0, false, [ind])[0];
    expect(ring.alpha).toBeLessThan(1);
    const half = computeOrbitArrowPositions(0, 0, false, [
      { ...ind, edgeWorldX: 20, edgeWorldY: 6, edgeBlend: 0.5 },
    ])[0];
    expect(half.worldX).toBeCloseTo((ring.worldX + 20) / 2, 9);
    expect(half.worldY).toBeCloseTo((ring.worldY + 6) / 2, 9);
    expect(half.alpha).toBeCloseTo((ring.alpha + 1) / 2, 9);
    expect(half.scale).toBeCloseTo((ring.scale + 1) / 2, 9);
    const end = computeOrbitArrowPositions(0, 0, false, [{ ...ind, edgeWorldX: 20, edgeWorldY: 6, edgeBlend: 1 }])[0];
    expect(end.worldX).toBeCloseTo(20, 9);
    expect(end.worldY).toBeCloseTo(6, 9);
    expect(end.alpha).toBeCloseTo(1, 9);
  });

  it('エンティティ追従ネームタグ: 生存中・非透明の他プレイヤーの足元または車体近傍に識別カラーで生成する', () => {
    const tags = computeNameTags('p1', [
      { id: 'p1', name: 'Self', x: 10, y: 10, z: 0, alive: true, invisTimer: 0, colorIndex: 0, inVehicle: false },
      { id: 'p2', name: 'Enemy', x: 20, y: 20, z: 0, alive: true, invisTimer: 0, colorIndex: 1, inVehicle: true },
      { id: 'p3', name: 'Ghost', x: 25, y: 25, z: 0, alive: true, invisTimer: 5, colorIndex: 2, inVehicle: false },
    ]);
    expect(tags).toHaveLength(1);
    expect(tags[0].name).toBe('Enemy');
    expect(tags[0].inVehicle).toBe(true);
    expect(NAMETAG_SPRITE_SCALE.width).toBeCloseTo(9.0, 2);
    expect(NAMETAG_SPRITE_SCALE.height).toBeCloseTo(1.7, 2);
  });

  it('ズーム状態に関わらず、プレイヤー名と方向矢印がカメラ高度に応じたスケール補正で一定サイズに保たれる', async () => {
    const { CameraController } = await import('../src/engine/CameraController');
    const { WorldHudRenderer } = await import('../src/ui/WorldHudRenderer');
    const { FloatingScorePool } = await import('../src/ui/FloatingScorePool');

    const camCtrl = new CameraController(16 / 9);
    // 静止時は基準高度付近、高速移動でズームアウトすると getHudZoomScale() が大きくなる
    camCtrl.update(0, 0, 0, 0, false, 10);
    const baseZoomScale = camCtrl.getHudZoomScale();
    camCtrl.update(0, 0, 30, 0, true, 10);
    const zoomedOutScale = camCtrl.getHudZoomScale();
    expect(zoomedOutScale).toBeGreaterThan(baseZoomScale * 1.4);

    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    renderer.sync(
      pool,
      [
        {
          id: 'p2',
          worldX: 10,
          worldY: 10,
          angleRad: 0,
          colorHex: '#facc15',
          alpha: 1,
          scale: 1,
          distanceMeters: 20,
          isTagTarget: false,
        },
      ],
      [{ id: 'p2', name: 'Enemy', worldX: 20, worldY: 20, worldZ: 0, colorHex: '#facc15', inVehicle: false }],
      2.0,
    );

    const internal = renderer as unknown as {
      arrowMeshes: Array<{ scale: { x: number; y: number } }>;
      nameSprites: Array<{ scale: { x: number; y: number } }>;
    };
    expect(internal.arrowMeshes[0].scale.x).toBeCloseTo(2.0, 2);
    expect(internal.nameSprites[0].scale.x).toBeCloseTo(NAMETAG_SPRITE_SCALE.width * 2.0, 2);
    expect(internal.nameSprites[0].scale.y).toBeCloseTo(NAMETAG_SPRITE_SCALE.height * 2.0, 2);
  });
});

describe('WorldState & WebRTC UI 同期仕様', () => {
  it('自殺時はキル数が -1 され、死亡後のリスポーン時に一時バフとアーマーがクリアされる', () => {
    const world = new WorldState({
      mode: 'frag',
      mapId: 'shibuya',
      targetValue: 10,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', true);
    p1.invulnTimer = 0;
    p2.invulnTimer = 0;

    // 敵キルで +1 とスコアポップアップ (2000)
    world.damagePlayer('p2', 200, 'p1', KillCause.WEAPON);
    expect(p1.kills).toBe(1);
    expect(world.recentScorePopups.some((e) => e.amount === 2000)).toBe(true);

    // バフ・アーマーを付与した状態で自爆死亡
    p1.armor = 50;
    p1.doubleDamageTimer = 10;
    p1.fastReloadTimer = 10;
    p1.electroTimer = 10;
    world.damagePlayer('p1', 500, 'p1', KillCause.SUICIDE_OR_COP);
    expect(p1.alive).toBe(false);
    expect(p1.kills).toBe(0); // 1 -> 0 (-1)

    // もう1回自爆しても -1 される (参考ゲーム仕様)
    p1.alive = true;
    p1.hp = 100;
    world.damagePlayer('p1', 500, 'p1', KillCause.SUICIDE_OR_COP);
    expect(p1.kills).toBe(-1);

    // リスポーン時間経過
    for (let i = 0; i < 200; i++) {
      world.step(1 / 60);
    }
    expect(p1.alive).toBe(true);
    expect(p1.hp).toBe(100);
    expect(p1.armor).toBe(0);
    expect(p1.doubleDamageTimer).toBe(0);
    expect(p1.fastReloadTimer).toBe(0);
    expect(p1.electroTimer).toBe(0);
    expect(p2.id).toBe('p2');
  });

  it('遠距離プレイヤー座標を 1人あたり 4 bytes (x, y) でエンコード/デコードできる', () => {
    const buf = encodeRadarPositionsPacket([
      { x: 123.4, y: 234.5 },
      { x: 12.0, y: 45.6 },
    ]);
    // 1人あたり 4 bytes
    expect(buf.byteLength).toBe(8);
    const decoded = decodeRadarPositionsPacket(buf);
    expect(decoded).toHaveLength(2);
    expect(decoded[0].x).toBeCloseTo(123.4, 1);
    expect(decoded[0].y).toBeCloseTo(234.5, 1);
    expect(decoded[1].x).toBeCloseTo(12.0, 1);
    expect(decoded[1].y).toBeCloseTo(45.6, 1);
  });
});
