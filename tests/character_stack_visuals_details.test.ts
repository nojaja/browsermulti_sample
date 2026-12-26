import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DynamicLightPool } from '../src/game-app/engine/lighting/DynamicLightPool';
import { ActorShadeTracker } from '../src/game-app/engine/sprite/ActorShadeTracker';
import { CharacterStackVisuals } from '../src/game-app/engine/sprite/CharacterStackVisuals';
import { StackGeometryCache } from '../src/game-app/engine/sprite/RendererTypes';
import { SpriteStackAssets } from '../src/game-app/engine/sprite/SpriteStackAssets';
import { createSpriteStackMaterial } from '../src/game-app/engine/sprite/SpriteStackMesh';
import { CombatVfxPool } from '../src/game-app/engine/vfx/CombatVfxPool';
import { NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { PLAYER_COLORS } from '../src/game-app/game/constants';
import type { WorldState } from '../src/game-app/game/WorldState';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';

const GROUND = 3;

/**
 * 人物の描画に必要な部品だけの場面
 * @returns 場面
 */
function createScene() {
  const scene = new THREE.Group();
  const assets = new SpriteStackAssets();
  const shade = new ActorShadeTracker();
  const vfx = new CombatVfxPool(4);
  const lights = new DynamicLightPool(4);
  const textures = new Map<string, THREE.Texture>();
  vi.spyOn(assets, 'getTexture').mockImplementation((k) => textures.get(k));
  vi.spyOn(assets, 'getMeta').mockImplementation((k) =>
    textures.has(k) ? { path: k, category: 'character', sliceW: 10, sliceH: 16, sliceCount: 20 } : undefined,
  );
  const composed = vi.spyOn(assets, 'getComposedCharacterTexture').mockImplementation(() => new THREE.Texture());
  const characters = new CharacterStackVisuals(scene, assets, new StackGeometryCache(assets), shade, vfx, lights);
  const player = new PlayerActor({ id: 'p', name: 'P', isBot: false, colorIndex: 0, x: 10, y: 20, z: GROUND });
  const pedestrians: NpcPedestrianActor[] = [];
  const corpses: Array<Record<string, unknown>> = [];
  const ground = vi.fn().mockReturnValue(GROUND);
  const world = {
    players: new Map([[player.id, player]]),
    npcManager: { pedestrians },
    playerCorpses: corpses,
    elapsedSec: 0,
    getGroundElevationAt: ground,
  } as unknown as WorldState;
  return {
    scene,
    assets,
    shade,
    vfx,
    lights,
    composed,
    characters,
    player,
    pedestrians,
    corpses,
    ground,
    world,
    /**
     * 絵を読み終える
     * @param keys 絵の名前
     */
    load(...keys: string[]) {
      for (const k of keys) textures.set(`characters/${k}`, new THREE.Texture());
      assets.ready = true;
    },
    /**
     * プレイヤーを 1 フレーム進める
     * @param dt 経過時間
     * @returns 描いている人物
     */
    step(dt = 0): THREE.Group {
      characters.syncPlayers(world, 'p', dt, 0, 0, false);
      return characters.playerMeshes.get('p') as THREE.Group;
    },
  };
}

/**
 * 人物の絵のメッシュ
 * @param g 人物
 * @returns メッシュ
 */
function stackOf(g: THREE.Group): THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> {
  return g.userData.stackMesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
}

/**
 * 向きのある平面の表が真上を向いているか
 * @param mesh メッシュ
 * @returns 真上への成分
 */
function upward(mesh: THREE.Object3D): number {
  return new THREE.Vector3(0, 0, 1).applyEuler(mesh.rotation).y;
}

let s: ReturnType<typeof createScene>;
beforeEach(() => {
  s = createScene();
});
afterEach(() => vi.restoreAllMocks());

describe('絵が無い間の人型と影', () => {
  it('胴・頭・銃を色分けし、鬼ごっこの標的だけ足元に水平な輪を付ける', () => {
    s.player.isTagTarget = true;
    const g = s.step();
    const [body, head, gun] = (g.userData.bodyGroup as THREE.Group).children as THREE.Mesh[];
    /**
     * 色
     * @param m メッシュ
     * @returns 色の番号
     */
    const hex = (m: THREE.Mesh) => (m.material as THREE.MeshLambertMaterial).color.getHex();
    expect([hex(head), hex(gun)]).toEqual([0xfde68a, 0x0f172a]);
    expect(hex(body)).toBe(new THREE.Color(PLAYER_COLORS[0]).getHex());
    expect(gun.position.toArray()).toEqual([0.45, 0.9, 0.15]);
    const ring = g.children[1] as THREE.Mesh;
    expect(hex(ring)).toBe(0xf43f5e);
    expect((ring.material as THREE.Material).side).toBe(THREE.DoubleSide);
    expect(upward(ring)).toBeCloseTo(1, 6);

    s.pedestrians.push(new NpcPedestrianActor({ id: 'n1', role: 'civilian', x: 0, y: 0 }));
    s.corpses.push({ id: 'c', playerId: 'x', colorIndex: 1, x: 0, y: 0, z: 0, angle: 0 });
    s.characters.syncPedestrians(s.world, 0, 0, 0, false);
    s.characters.syncPlayerCorpses(s.world, 0, 0, false);
    const others = s.characters.collectOwnedGroups().filter((m) => m !== g);
    expect(others.map((m) => m.children.length)).toEqual([1, 1]);
  });

  it('影は地面に水平な半透明の黒い円で、地面には隠されるが深度は書かない', () => {
    s.step();
    const shadow = s.characters.playerShadows.get('p') as THREE.Mesh;
    expect(shadow.material).toMatchObject({ transparent: true, depthTest: true, depthWrite: false });
    expect((shadow.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0);
    expect(upward(shadow)).toBeCloseTo(1, 6);
  });

  it('影は人物がいる段に落とし、同じ場所で下の段へ落ちたら下の地面へ移す', () => {
    const DECK = 20;
    s.ground.mockImplementation((_x: number, _y: number, z?: number) =>
      z !== undefined && z >= DECK - 1.5 ? DECK : GROUND,
    );
    s.player.z = DECK;
    s.step();
    const shadow = s.characters.playerShadows.get('p') as THREE.Mesh;
    expect(shadow.position.y).toBeCloseTo(DECK + RENDER_LAYERS.SHADOW.yOffset, 6);

    s.player.z = GROUND;
    s.step();
    expect(shadow.position.y).toBeCloseTo(GROUND + RENDER_LAYERS.SHADOW.yOffset, 6);
  });

  it('プレイヤーの色と絵は番号順に一巡して使い、死体も同じにする', () => {
    for (let i = 0; i < 13; i++) {
      const p = new PlayerActor({ id: `q${i}`, name: 'Q', isBot: false, colorIndex: i, x: 0, y: 0, z: 0 });
      s.world.players.set(p.id, p);
      s.corpses.push({ id: `c${i}`, playerId: 'none', colorIndex: i, x: 0, y: 0, z: 0, angle: 0 });
    }
    s.step();
    s.characters.syncPlayerCorpses(s.world, 0, 0, false);
    const corpses = s.characters.collectOwnedGroups().slice(-13);
    for (let i = 0; i < 13; i++) {
      for (const g of [s.characters.playerMeshes.get(`q${i}`) as THREE.Group, corpses[i]]) {
        expect(g.userData.baseKey).toBe('characters/player');
        const body = (g.userData.bodyGroup as THREE.Group).children[0] as THREE.Mesh;
        const color = (body.material as THREE.MeshLambertMaterial).color.getHex();
        expect(color).toBe(new THREE.Color(PLAYER_COLORS[i % PLAYER_COLORS.length]).getHex());
      }
    }
  });
});

describe('表示・影の切り替え', () => {
  it('倒れている間は、地面から 0.05m を超えて浮いているときだけ影を出す', () => {
    s.player.stunTimer = 1;
    s.ground.mockReturnValue(0);
    for (const [z, visible] of [
      [0, false],
      [0.05, false],
      [0.06, true],
    ] as const) {
      s.player.z = z;
      s.step();
      expect(s.characters.playerShadows.get('p')?.visible).toBe(visible);
    }
  });

  it('車に乗っている間は隠し、位置も動かさない。復活待ちの間は倒れた姿で出し、終わったら隠す', () => {
    const g = s.step();
    expect(g.visible).toBe(true);
    s.player.vehicleId = 'car';
    s.player.x = 99;
    s.step();
    expect(g.visible).toBe(false);
    expect(g.position.x).toBe(10);
    s.player.vehicleId = null;
    s.player.alive = false;
    s.player.respawnTimer = 0.1;
    s.step();
    expect(g.visible).toBe(true);
    expect(g.userData.isDowned).toBe(true);
    s.player.respawnTimer = 0;
    s.step();
    expect(g.visible).toBe(false);
  });

  it('歩行者は死んでタイマーが残る間だけ倒れた姿で出す。生きている間のタイマーは無関係', () => {
    const ped = new NpcPedestrianActor({ id: 'n1', role: 'civilian', x: 0, y: 0 });
    s.pedestrians.push(ped);
    /**
     * 同期した見た目
     * @returns 表示中か・倒れているか
     */
    const look = () => {
      s.characters.syncPedestrians(s.world, 0, 0, 0, false);
      const g = s.characters.pedestrianMeshes.get('n1') as THREE.Group;
      return [g.visible, Boolean(g.userData.isDowned)];
    };
    ped.timer = 5;
    expect(look()).toEqual([true, false]);
    ped.alive = false;
    ped.state = 'dead';
    expect(look()).toEqual([true, true]);
    ped.timer = 0;
    expect(look()[0]).toBe(false);
  });

  it('死体は地面より下に描かず、浮いていれば浮いた高さに描く。生きている人は自分の高さに描く', () => {
    /**
     * 描いた高さ（層のずれを除く）
     * @param z 人の高さ
     * @returns 高さ
     */
    const drawn = (z: number) => {
      s.player.z = z;
      return s.step().position.y - RENDER_LAYERS.PED.yOffset;
    };
    expect(drawn(1)).toBeCloseTo(1, 10);
    s.player.alive = false;
    s.player.respawnTimer = 1;
    expect(drawn(1)).toBeCloseTo(GROUND, 10);
    expect(drawn(5)).toBeCloseTo(5, 10);
  });

  it('地面の高さは、X か Y のどちらかが動いたときだけ調べ直す', () => {
    s.step();
    s.step();
    expect(s.ground).toHaveBeenCalledTimes(1);
    s.player.x += 1;
    s.step();
    expect(s.ground).toHaveBeenCalledTimes(2);
    s.player.y += 1;
    s.step();
    expect(s.ground).toHaveBeenCalledTimes(3);
  });

  it('無敵の間は 0.85 倍の大きさにする', () => {
    s.player.invisTimer = 0;
    expect(s.step().scale.x).toBe(1);
    s.player.invisTimer = 1;
    expect(s.step().scale.x).toBe(0.85);
  });
});

describe('パンチと反動', () => {
  it('拳は時間とともに前へ出て戻り、撃った反動は後ろへ引いて戻る（斜めの向き）', () => {
    s.player.angle = 0.6;
    const g = s.step();
    /**
     * 向いている方への位置のずれ
     * @returns ずれ（横へずれていないことも確かめる）
     */
    const forward = () => {
      const dx = g.position.x - 10;
      const dy = g.position.z - 20;
      expect(-dx * Math.sin(0.6) + dy * Math.cos(0.6)).toBeCloseTo(0, 10);
      return dx * Math.cos(0.6) + dy * Math.sin(0.6);
    };
    g.userData.punchTimer = 0.24;
    s.step(0.06);
    expect(g.userData.punchTimer).toBeCloseTo(0.18, 10);
    expect(forward()).toBeCloseTo(0.38 * Math.sin(0.75 * Math.PI), 10);
    s.player.punchTimer = 0.12;
    s.step(0.1);
    expect(forward()).toBeCloseTo(0.38, 10);
    s.player.punchTimer = 0;
    s.step(1);
    expect(g.userData.punchTimer).toBe(0);
    expect(forward()).toBeCloseTo(0, 10);
    g.userData.recoilTimer = 0.2;
    s.step(0.1);
    expect(g.userData.recoilTimer).toBeCloseTo(0.1, 10);
    expect(forward()).toBeCloseTo(-0.09, 10);
    g.userData.recoilTimer = 5;
    s.step(0.1);
    expect(forward()).toBeCloseTo(-0.22, 10);
    // 倒れている間はどちらも動かさない
    s.player.stunTimer = 1;
    g.userData.punchTimer = 0.24;
    s.step(0.06);
    expect(forward()).toBeCloseTo(0, 10);
  });

  it('パンチ中は体をひねり、歩きと静止で姿勢を変える', () => {
    s.load('player');
    const g = s.step();
    const mesh = stackOf(g);
    g.userData.punchTimer = 0.24;
    s.step(0.06);
    const swing = Math.sin(0.75 * Math.PI);
    expect(mesh.rotation.z).toBeCloseTo(-0.35 * swing, 10);
    expect(mesh.rotation.y).toBeCloseTo(0.55 * swing, 10);
    expect(mesh.position.y).toBeCloseTo(0.05 * swing, 10);
    s.step(1);
    expect([mesh.rotation.z, mesh.rotation.y, mesh.position.y]).toEqual([0, 0, 0]);
    s.player.stunTimer = 1;
    s.step();
    expect(mesh.rotation.z).toBeCloseTo(Math.PI / 2, 10);
  });

  it('倒れている間は、滑って動いていても歩かせない', () => {
    s.load('player', 'player_downed');
    Object.assign(s.player, { stunTimer: 1, vx: 5 });
    s.world.elapsedSec = 0.33;
    const mesh = stackOf(s.step());
    expect([mesh.rotation.z, mesh.rotation.y, mesh.position.y]).toEqual([0, 0, 0]);
    expect(s.composed).not.toHaveBeenCalled();
  });
});

describe('絵への差し替え', () => {
  it('絵を読み終えたら人型を消し、立ち姿と隠した倒れ姿を付ける。高さは絵の縦横比に合わせる', () => {
    const g = s.step();
    expect(stackOf(g)).toBeUndefined();
    s.load('player', 'player_downed');
    s.step();
    const standing = stackOf(g);
    const downed = g.userData.downedStackMesh as THREE.Mesh;
    expect(g.children).toEqual([standing, downed]);
    expect([standing.visible, downed.visible]).toEqual([true, false]);
    for (const [mesh, length] of [
      [standing, 1.35],
      [downed, 1.68],
    ] as const) {
      mesh.geometry.computeBoundingBox();
      const size = (mesh.geometry.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
      expect(size.x).toBeCloseTo(length, 5);
      expect(size.z).toBeCloseTo(1.35, 5);
      // 20 スライス分の高さ 2.7m のうち、最上段は 19 段目
      expect(size.y).toBeCloseTo((2.7 * 19) / 20, 5);
    }
    s.step();
    expect(g.children).toEqual([standing, downed]);
  });

  it('倒れた後で絵を読み終えたら、最初から倒れ姿で出す', () => {
    s.player.stunTimer = 1;
    const g = s.step();
    s.load('player', 'player_downed');
    s.step();
    expect(stackOf(g).visible).toBe(false);
    expect((g.userData.downedStackMesh as THREE.Mesh).visible).toBe(true);
  });

  it('死体は絵を読み終えたら差し替え、倒れ姿の絵が無ければ横倒しにする', () => {
    s.corpses.push({ id: 'c', playerId: 'x', colorIndex: 1, x: 0, y: 0, z: 0, angle: 0 });
    s.characters.syncPlayerCorpses(s.world, 0, 0, false);
    const [g] = s.characters.collectOwnedGroups();
    s.load('player');
    s.characters.syncPlayerCorpses(s.world, 0, 0, false);
    expect(stackOf(g).rotation.z).toBeCloseTo(Math.PI / 2, 10);
    expect(stackOf(g).position.y).toBe(0.675);
  });

  it.each([
    ['fist', 'fist'],
    ['pistol', 'pistol'],
    ['dual_pistol', 'dual_pistol'],
    ['smg', 'smg'],
    ['shotgun', 'shotgun'],
    ['flamethrower', 'flamethrower'],
    ['rocket', 'rocket'],
    ['grenade', 'fist'],
    ['molotov', 'fist'],
    ['baseball', 'fist'],
  ])('%s を持つと %s の腕の絵を合成する', (weapon, part) => {
    s.load('player');
    vi.spyOn(s.player, 'getActiveWeaponSlot').mockReturnValue({ id: weapon, ammo: 1 } as never);
    const mesh = stackOf(s.step());
    expect(s.composed.mock.calls).toEqual([['characters/player', 0, part]]);
    expect(mesh.material.map).toBe(s.composed.mock.results[0].value);
    // 作った直後から 1 回だけ更新する
    expect(mesh.material.version).toBe(createSpriteStackMaterial(new THREE.Texture()).version + 1);
    s.step();
    expect(s.composed).toHaveBeenCalledTimes(1);
  });
});

describe('明るさ', () => {
  it('影の中では立ち姿と倒れ姿の両方を同じ明るさにし、変わらない間は塗り直さない', () => {
    s.load('player', 'player_downed');
    let level = 0.5;
    s.shade.setCloudShade(() => level);
    const g = s.step();
    const mats = [stackOf(g), g.userData.downedStackMesh as THREE.Mesh].map(
      (m) => m.material as THREE.MeshLambertMaterial,
    );
    expect(mats.map((m) => m.color.r)).toEqual([0.5, 0.5]);
    mats[0].color.setScalar(0.9);
    s.step();
    expect(mats[0].color.r).toBe(0.9);
    level = 0.8;
    s.step(1);
    expect(mats.map((m) => m.color.r)).toEqual([0.8, 0.8]);
  });
});

describe('炎上', () => {
  it('燃えている間、0.07 秒ちょうどごとに足元から炎と光を出す', () => {
    const flame = vi.spyOn(s.vfx, 'spawnFireZoneFlame').mockImplementation(() => {});
    const light = vi.spyOn(s.lights, 'spawnLight');
    s.player.onFire = true;
    s.step(0);
    expect(flame).not.toHaveBeenCalled();
    s.step(0.07);
    s.step(0.07);
    expect(flame.mock.calls).toEqual([
      [10, 20, 0.35, false],
      [10, 20, 0.35, false],
    ]);
    s.step(0.06);
    expect(flame).toHaveBeenCalledTimes(2);
    expect(light.mock.calls[0]).toEqual([{ x: 10, y: 20, z: GROUND + 0.8, kind: 'fire', ttl: 0.14 }]);
    s.player.alive = false;
    s.player.respawnTimer = 1;
    s.step(1);
    expect(flame).toHaveBeenCalledTimes(2);
  });
});

describe('片付け', () => {
  it('全部の人物・死体・影を手放す', () => {
    s.pedestrians.push(new NpcPedestrianActor({ id: 'n1', role: 'civilian', x: 0, y: 0 }));
    s.corpses.push({ id: 'c', playerId: 'x', colorIndex: 1, x: 0, y: 0, z: 0, angle: 0 });
    s.step();
    s.characters.syncPedestrians(s.world, 0, 0, 0, false);
    s.characters.syncPlayerCorpses(s.world, 0, 0, false);
    expect(s.characters.collectOwnedGroups()).toHaveLength(3);
    expect(s.characters.collectOwnedShadows()).toHaveLength(2);
    s.characters.clear();
    expect(s.characters.collectOwnedGroups()).toEqual([]);
    expect(s.characters.collectOwnedShadows()).toEqual([]);
  });
});
