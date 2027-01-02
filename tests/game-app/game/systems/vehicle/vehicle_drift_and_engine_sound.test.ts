import { expect, it } from 'vitest';
import { AudioEngine } from '../../../../../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../../../../../src/game-app/game/WorldState';
import { installFakeAudio } from '../../../../helpers/audio/fakeAudio';
import { testMatchConfig } from '../../../../helpers/world/testMatchConfig';

describe('ドリフトとエンジン音・ブレーキ音', () => {
  it('ブレーキ: 左右に曲がりながらフットブレーキを掛けるとドリフト(横滑り・スキッド)が発生する', () => {
    const world = new WorldState(testMatchConfig());
    const p1 = world.addPlayer('p1', 'Drifter', false);
    const car = world.spawnVehicle('sports', 300, 300, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 25;
    car.vy = 0;

    let maxLatSpeed = 0;
    let sawSkid = false;
    for (let i = 0; i < 20; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const lat = Math.abs(car.vx * -Math.sin(car.angle) + car.vy * Math.cos(car.angle));
      maxLatSpeed = Math.max(maxLatSpeed, lat);
      if (car.skidding) sawSkid = true;
    }
    expect(maxLatSpeed).toBeGreaterThan(2.5);
    expect(sawSkid).toBe(true);
  });

  it('エンジン音・ブレーキ音: ジャンプ時の高回転化・スポーツ車発進時吹かし・スキッド音生成が動作する', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();

      // スポーツ車発進時のエンジン吹かし
      audio.updateEngine(true, 2, 1, 0.016, 'sports', { throttleActive: false, maxSpeed: 48 });
      const engInternals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
      };
      const idleFreq = engInternals.engineOsc!.frequency.value;

      audio.updateEngine(true, 2, 1, 0.1, 'sports', { throttleActive: true, maxSpeed: 48 });
      const launchFreq = engInternals.engineOsc!.frequency.value;
      expect(launchFreq).toBeGreaterThan(idleFreq);

      // ジャンプ(滞空)時は負荷抜けでさらに高速時の音(高周波)になる
      audio.updateEngine(true, 18, 2, 0.2, 'sports', { airborne: false, throttleActive: true, maxSpeed: 48 });
      const groundFreq = engInternals.engineOsc!.frequency.value;
      audio.updateEngine(true, 18, 2, 0.3, 'sports', { airborne: true, throttleActive: true, maxSpeed: 48 });
      const airFreq = engInternals.engineOsc!.frequency.value;
      expect(airFreq).toBeGreaterThan(groundFreq);

      // ブレーキ・スキッド時にスキッド音ノードが動作する
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        braking: true,
        skidding: true,
        latSpeed: 8,
        maxSpeed: 48,
      });
      expect(audio['skidVoice']!.skidGain.gain.value).toBeGreaterThan(0);
    } finally {
      fake.restore();
    }
  });
});
