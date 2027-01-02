import type { ParticlePoolBuffer } from './ParticlePoolBuffer';
/** 火炎の加算合成と煙のアルファ合成に使う粒子プール。 */
interface FirePools {
  additivePool: ParticlePoolBuffer;
  alphaPool: ParticlePoolBuffer;
}

/**
 * 車両炎上多層エフェクト生成
 *
 * 参考動画のように、ボンネットから白〜黄の高輝度コアと立ち昇る大型8フレーム炎柱、
 * 随伴黒煙・火の粉を複合生成し、車両速度に応じた後流ドリフトを付与する。
 * @param pools 炎と煙の出力先
 * @param x ボンネット X 座標
 * @param y ボンネット Y 座標
 * @param vx 車両 X 速度
 * @param vy 車両 Y 速度
 * @param emitSmoke 随伴黒煙を同時発生させる場合は true
 */
export function emitVehicleFire(pools: FirePools, x: number, y: number, vx = 0, vy = 0, emitSmoke = false): void {
  const jitterX = (Math.random() - 0.5) * 0.45;
  const jitterY = (Math.random() - 0.5) * 0.45;

  // 1. ボンネット直上の高輝度コア炎（2倍ボリューム）
  pools.additivePool.allocate({
    kind: 'fire_puff',
    x: x + jitterX * 0.4,
    y: y + jitterY * 0.4,
    z: 0.65,
    vx: vx * 0.25,
    vy: vy * 0.25,
    vz: 1.2,
    delay: 0,
    ttl: 0.24,
    startScale: 1.75,
    endScale: 2.55,
    rotation: (Math.random() - 0.5) * 0.5,
    spin: 0.8,
    startAlpha: 0.98,
    horizontal: false,
    gravity: 0,
    bounce: 0,
    colorHex: 0xfff8dc,
  });

  // 2. 立ち昇る大型 8 フレームアニメーション主炎柱
  pools.additivePool.allocate({
    kind: 'fire_plume',
    x: x + jitterX,
    y: y + jitterY,
    z: 1.05,
    vx: -vx * 0.16 + (Math.random() - 0.5) * 0.9,
    vy: -vy * 0.16 + (Math.random() - 0.5) * 0.9,
    vz: 4.2 + Math.random() * 1.2,
    delay: 0,
    ttl: 0.42,
    startScale: 2.3,
    endScale: 3.6,
    rotation: (Math.random() - 0.5) * 0.3,
    spin: (Math.random() - 0.5) * 0.5,
    startAlpha: 0.98,
    horizontal: false,
    gravity: 0,
    bounce: 0,
    colorHex: 0xffffff,
  });

  // 3. 厚みを出す副炎柱
  pools.additivePool.allocate({
    kind: 'fire_plume',
    x: x - jitterX * 0.8 + (Math.random() - 0.5) * 0.4,
    y: y - jitterY * 0.8 + (Math.random() - 0.5) * 0.4,
    z: 0.9,
    vx: -vx * 0.18 + (Math.random() - 0.5) * 1.1,
    vy: -vy * 0.18 + (Math.random() - 0.5) * 1.1,
    vz: 3.5 + Math.random() * 1.0,
    delay: 0,
    ttl: 0.36,
    startScale: 1.75,
    endScale: 2.8,
    rotation: (Math.random() - 0.5) * 0.42,
    spin: (Math.random() - 0.5) * 0.6,
    startAlpha: 0.92,
    horizontal: false,
    gravity: 0,
    bounce: 0,
    colorHex: 0xffedd5,
  });

  // 4. 先端から勢いよく散る火の粉
  for (let i = 0; i < 2; i++) {
    if (Math.random() < 0.7) {
      pools.additivePool.allocate({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * 0.6,
        y: y + (Math.random() - 0.5) * 0.6,
        z: 1.25,
        vx: -vx * 0.22 + (Math.random() - 0.5) * 2.8,
        vy: -vy * 0.22 + (Math.random() - 0.5) * 2.8,
        vz: 3.8 + Math.random() * 2.0,
        delay: 0,
        ttl: 0.34,
        startScale: 0.38,
        endScale: 0.1,
        rotation: Math.random() * Math.PI,
        spin: 2.5,
        startAlpha: 0.98,
        horizontal: false,
        gravity: 2.5,
        bounce: 0,
        colorHex: 0xfde047,
      });
    }
  }

  // 5. 炎の輪郭を引き立てる随伴黒煙
  if (emitSmoke) {
    pools.alphaPool.allocate({
      kind: 'smoke_plume',
      x: x + jitterX,
      y: y + jitterY,
      z: 1.6,
      vx: -vx * 0.24 + (Math.random() - 0.5) * 0.8,
      vy: -vy * 0.24 + (Math.random() - 0.5) * 0.8,
      vz: 2.8,
      delay: 0,
      ttl: 0.72,
      startScale: 1.1,
      endScale: 2.8,
      rotation: Math.random() * Math.PI * 2,
      spin: 0.7,
      startAlpha: 0.62,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0x1e293b,
    });
  }
}

/**
 * 火炎瓶・路面延焼ゾーン (FireZone) 向け多層炎エフェクト生成
 *
 * 延焼半径内の複数点から車両炎上と同様の高輝度コア炎・8フレーム炎柱・火の粉・黒煙を立ち昇らせる。
 * @param pools 炎と煙の出力先
 * @param x ゾーン中心 X 座標
 * @param y ゾーン中心 Y 座標
 * @param radius 延焼半径（メートル）
 * @param emitSmoke 随伴黒煙を発生させる場合は true
 */
export function emitFireZoneFlame(pools: FirePools, x: number, y: number, radius: number, emitSmoke = false): void {
  const spread = Math.max(0.4, radius * 0.65);
  for (let i = 0; i < 2; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.random() * spread;
    const fx = x + Math.cos(ang) * dist;
    const fy = y + Math.sin(ang) * dist;

    pools.additivePool.allocate({
      kind: 'fire_puff',
      x: fx,
      y: fy,
      z: 0.35,
      vx: 0,
      vy: 0,
      vz: 0.9,
      delay: 0,
      ttl: 0.24,
      startScale: 1.45,
      endScale: 2.1,
      rotation: (Math.random() - 0.5) * 0.5,
      spin: 0.8,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfff8dc,
    });

    pools.additivePool.allocate({
      kind: 'fire_plume',
      x: fx,
      y: fy,
      z: 0.65,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      vz: 3.6 + Math.random() * 1.1,
      delay: 0,
      ttl: 0.4,
      startScale: 1.95,
      endScale: 3.1,
      rotation: (Math.random() - 0.5) * 0.32,
      spin: (Math.random() - 0.5) * 0.5,
      startAlpha: 0.96,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });
  }

  if (Math.random() < 0.6) {
    pools.additivePool.allocate({
      kind: 'spark',
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      z: 0.8,
      vx: (Math.random() - 0.5) * 2.4,
      vy: (Math.random() - 0.5) * 2.4,
      vz: 3.4 + Math.random() * 1.6,
      delay: 0,
      ttl: 0.32,
      startScale: 0.34,
      endScale: 0.1,
      rotation: Math.random() * Math.PI,
      spin: 2.2,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 2.4,
      bounce: 0,
      colorHex: 0xfde047,
    });
  }

  if (emitSmoke) {
    pools.alphaPool.allocate({
      kind: 'smoke_plume',
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      z: 1.25,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      vz: 2.4,
      delay: 0,
      ttl: 0.65,
      startScale: 0.95,
      endScale: 2.3,
      rotation: Math.random() * Math.PI * 2,
      spin: 0.6,
      startAlpha: 0.52,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0x1e293b,
    });
  }
}
