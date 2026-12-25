// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CameraController } from '../src/game-app/engine/camera/CameraController';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { MolotovVfxManager } from '../src/game-app/engine/vfx/MolotovVfx';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';

describe('GTA2風 火炎瓶 (Molotov Cocktail) ゼロテクスチャ VFX', () => {
  it('飛翔中の火炎瓶に対してボトル＋導火線メッシュと接地ドロップシャドウ、炎トレイルを生成・回転・解放する', () => {
    const vfx = new MolotovVfxManager({ pixelResolution: 40 });
    vfx.syncProjectiles([{ id: 'prj_1', x: 10, y: 20, z: 2.0, groundZ: 0.5 }], 0.016);
    expect(vfx.activeProjectileCount).toBe(1);
    // 常駐トレイルPoints(1) + 常駐ウォームグループ(1) + ボトル(1) + ドロップシャドウ(1) = 4
    expect(vfx.group.children).toHaveLength(4);

    const bottleMesh = vfx.group.children[2] as THREE.Mesh;
    const shadowMesh = vfx.group.children[3] as THREE.Mesh;
    const trailPoints = vfx.group.children[0] as THREE.Points;
    expect(bottleMesh.position.x).toBeCloseTo(10);
    expect(bottleMesh.position.y).toBeCloseTo(2.5);
    expect(bottleMesh.position.z).toBeCloseTo(20);
    expect(bottleMesh.rotation.y).toBeGreaterThan(0);

    expect(shadowMesh.position.x).toBeCloseTo(10);
    expect(shadowMesh.position.z).toBeCloseTo(20);
    expect(shadowMesh.position.y).toBeLessThan(bottleMesh.position.y);

    vfx.update(0.05);
    expect((bottleMesh.material as THREE.ShaderMaterial).uniforms.uTime.value).toBeCloseTo(0.05);
    expect(trailPoints.visible).toBe(true);

    // 飛翔終了時にボトル＋影がクリーンアップされる
    vfx.syncProjectiles([], 0.016);
    expect(vfx.activeProjectileCount).toBe(0);
    expect(vfx.group.children).toHaveLength(2);
    vfx.dispose();
    expect(vfx.group.children).toHaveLength(0);
  });

  it('着弾時に小爆発（焦げ跡・黒煙・加算火球・延焼6クラスタ・火花・）を生成し寿命後に破棄する。ライト数を変えないため PointLight は生成しない', () => {
    const vfx = new MolotovVfxManager({ pixelResolution: 40 });
    vfx.syncFireZones([
      {
        id: 'fire_1',
        x: 30,
        y: 40,
        groundZ: 0,
        radius: 3.5,
        ttl: 5.0,
        maxTtl: 5.0,
      },
    ]);

    expect(vfx.activeExplosionCount).toBe(1);
    // 常駐トレイル(1) + 常駐ウォームグループ(1) + 焦げ跡(1) + 黒煙(1) + 火球(1) + 火花(1) + 延焼パッチ(6) = 12
    expect(vfx.group.children).toHaveLength(12);
    let lightCount = 0;
    vfx.group.traverse((c) => {
      if (c instanceof THREE.Light) lightCount++;
    });
    expect(lightCount).toBe(0);

    // 初動フラッシュ
    vfx.update(0.05);

    // 延焼中の明滅フェーズ
    vfx.syncFireZones([
      {
        id: 'fire_1',
        x: 30,
        y: 40,
        groundZ: 0,
        radius: 3.5,
        ttl: 3.0,
        maxTtl: 5.0,
      },
    ]);
    vfx.update(1.95);
    expect(vfx.activeExplosionCount).toBe(1);

    // 鎮火後、焦げ跡のフェードアウト完了で完全破棄
    vfx.syncFireZones([]);
    vfx.update(8.0);
    expect(vfx.activeExplosionCount).toBe(0);
    expect(vfx.group.children).toHaveLength(2);
    vfx.dispose();
    expect(vfx.group.children).toHaveLength(0);
  });

  it('CombatSystem で火炎瓶を投擲・着弾させると SpriteStackRenderer の MolotovVfx に同期される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night');

    const p1 = world.addPlayer('p1', 'Tester', false);
    p1.weapons.push({ id: 'molotov', ammo: 2 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(0.1);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(world.projectiles.some((pr) => pr.weaponId === 'molotov')).toBe(true);

    renderer.sync(world, 0.016, 'p1');
    expect(renderer.molotovVfx.activeProjectileCount).toBe(1);
    expect(renderer.molotovVfx.activeExplosionCount).toBe(0);

    // 着弾まで時間を進める
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (world.fireZones.length > 0) break;
    }
    expect(world.fireZones.some((fz) => fz.source === 'molotov')).toBe(true);

    renderer.sync(world, 0.016, 'p1');
    expect(renderer.molotovVfx.activeProjectileCount).toBe(0);
    expect(renderer.molotovVfx.activeExplosionCount).toBe(1);

    renderer.molotovVfx.dispose();
  });

  it('延焼ゾーンに後から触れたプレイヤーとNPCにも燃え移り継続ダメージを受ける', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night');

    const attacker = world.addPlayer('p1', 'Attacker', false);
    const victim = world.addPlayer('p2', 'Victim', false);
    victim.invulnTimer = 0;
    victim.x = attacker.x + 20;
    victim.y = attacker.y + 20;
    const ped = world.npcManager.spawnPedestrian('civilian', attacker.x + 25, attacker.y + 25);

    const fz = world.combat.spawnFireZone(attacker.x + 5, attacker.y, 3.5, 5.0, attacker.id, false, 'molotov');
    const initialVictimHp = victim.hp;
    const initialPedHp = ped.hp;

    // 延焼ゾーンへ移動させる
    victim.x = fz.x + 1.0;
    victim.y = fz.y;
    ped.x = fz.x;
    ped.y = fz.y + 1.0;

    for (let i = 0; i < 15; i++) {
      world.step(1 / 30);
    }

    expect(victim.onFire).toBe(true);
    expect(victim.hp).toBeLessThan(initialVictimHp);
    expect(ped.onFire).toBe(true);
    expect(ped.hp).toBeLessThan(initialPedHp);

    // 炎上中のプレイヤー・NPCに対してレンダラが炎VFXを発生させること
    renderer.sync(world, 0.08, 'p1');
    expect(renderer.vfxPool.getActiveCount('additive')).toBeGreaterThan(0);

    renderer.molotovVfx.dispose();
  });

  it('火炎瓶着弾時に recentMolotovImpacts が記録され、CameraController で小爆発の画面揺れが発生する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Tester', false);
    p1.weapons.push({ id: 'molotov', ammo: 1 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(0.1);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);

    let impact: { x: number; y: number } | undefined;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (world.recentMolotovImpacts.length > 0) {
        impact = world.recentMolotovImpacts[0];
        break;
      }
    }
    expect(impact).toBeDefined();

    // 次ティックでリセットされること
    world.step(1 / 60);
    expect(world.recentMolotovImpacts).toHaveLength(0);

    // カメラシェイクが実際に位置を変位させること
    const camCtrl = new CameraController(16 / 9);
    const tx = impact?.x ?? p1.x;
    const ty = impact?.y ?? p1.y;
    camCtrl.update(tx, ty, 0, 0, false, 0.016);
    const baseX = camCtrl.camera.position.x;
    const baseZ = camCtrl.camera.position.z;

    camCtrl.triggerExplosionShake(tx, ty, 'EXPLODE_SMALL');
    camCtrl.update(tx, ty, 0, 0, false, 0.016);
    const delta = Math.hypot(camCtrl.camera.position.x - baseX, camCtrl.camera.position.z - baseZ);
    expect(delta).toBeGreaterThan(0.01);
  });

  it('グレネード爆発時にも同じプロシージャル小爆発VFX（延焼パッチなし）が生成される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const renderer = new SpriteStackRenderer('night');

    world.combat.triggerExplosionEvent(25, 30, 'EXPLODE_NORMAL', 120, 'p1', undefined, 0, 5.5, 'grenade');
    expect(world.recentExplosions[0]?.detail).toBe('grenade');

    renderer.sync(world, 0.016, 'p1');
    expect(renderer.molotovVfx.activeExplosionCount).toBe(1);
    expect(renderer.explosionVfx.activeCount).toBe(0);
    // 常駐トレイル(1) + 常駐ウォームグループ(1) + 焦げ跡(1) + 黒煙(1) + 火球(1) + 火花(1) = 6 (延焼パッチなし)
    expect(renderer.molotovVfx.group.children).toHaveLength(6);

    renderer.molotovVfx.dispose();
  });

  it('爆発・瓶の各マテリアルを1組、非表示の常駐グループに保持し、爆発破棄後もプログラムが解放されない', () => {
    const vfx = new MolotovVfxManager({ pixelResolution: 40 });
    expect(vfx.warmGroup.visible).toBe(false);
    expect(vfx.warmGroup.parent).toBe(vfx.group);
    const fragments = new Set<string>();
    for (const obj of vfx.warmGroup.children) {
      const mat = (obj as THREE.Mesh).material;
      if (mat instanceof THREE.ShaderMaterial) fragments.add(mat.fragmentShader);
    }
    // 瓶・焦げ跡・黒煙・火球・延焼パッチ・火花の6種
    expect(fragments.size).toBe(6);
    const warmCount = vfx.warmGroup.children.length;

    vfx.spawnSmallExplosion({ x: 0, y: 0, groundZ: 0, radius: 3 });
    vfx.update(10);
    expect(vfx.activeExplosionCount).toBe(0);
    expect(vfx.warmGroup.children).toHaveLength(warmCount);
    vfx.dispose();
    expect(vfx.warmGroup.children).toHaveLength(0);
  });
});
