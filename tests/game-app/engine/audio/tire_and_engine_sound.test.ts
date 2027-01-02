import { expect, it } from 'vitest';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { installFakeAudio } from '../../../helpers/audio/fakeAudio';

describe('タイヤ・ブレーキ・エンジンの音', () => {
  it('7. ブレーキ・スキッド音が十分な音圧(skidGain >= 0.25)で鳴動する', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        braking: true,
        skidding: true,
        latSpeed: 8,
        maxSpeed: 48,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidGain!.gain.value).toBeGreaterThanOrEqual(0.25);
      expect(internals.skidSquealGain!.gain.value).toBeGreaterThanOrEqual(0.08);
    } finally {
      fake.restore();
    }
  });

  it('9. スポーツ車の発進時ブリッピング音は過度な高音域にならず中低域に収まる', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      // 発進前のアイドル状態
      audio.updateEngine(true, 1.0, 1, 0.016, 'sports', {
        airborne: false,
        throttleActive: false,
        maxSpeed: 48,
      });
      const internals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
      };
      const idleFreq = internals.engineOsc!.frequency.value;

      // アクセル踏み込み直後のブリッピングピーク付近 (0.12s)
      let peakFreq = idleFreq;
      for (let i = 0; i < 8; i++) {
        audio.updateEngine(true, 2.0, 1, 0.016, 'sports', {
          airborne: false,
          throttleActive: true,
          maxSpeed: 48,
        });
        peakFreq = Math.max(peakFreq, internals.engineOsc!.frequency.value);
      }
      // 発進ブリッピングはアイドルより上がるが、甲高い高回転(> 74Hz)にはならず中低域に収まる
      expect(peakFreq).toBeGreaterThan(idleFreq * 1.05);
      expect(peakFreq).toBeLessThanOrEqual(74);
    } finally {
      fake.restore();
    }
  });

  it('10. ジャンプ（滞空）時は高速走行中からでも物理throttleActiveがfalseでも負荷抜け高回転エンジン音が明確に鳴る', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      for (let i = 0; i < 5; i++) {
        audio.updateEngine(true, 35, 3, 0.016, 'sports', {
          airborne: false,
          throttleActive: true,
          maxSpeed: 48,
        });
      }
      const internals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
        engineGain: { gain: { value: number } } | null;
      };
      const groundFreq = internals.engineOsc!.frequency.value;
      const groundGain = internals.engineGain!.gain.value;

      // 滞空状態（VehiclePhysicsSystemによりthrottleActive=falseになる）へ移行
      for (let i = 0; i < 12; i++) {
        audio.updateEngine(true, 35, 3, 0.016, 'sports', {
          airborne: true,
          throttleActive: false,
          maxSpeed: 48,
        });
      }
      const airFreq = internals.engineOsc!.frequency.value;
      const airGain = internals.engineGain!.gain.value;
      // 負荷抜けにより速度上限キャップを超えて高回転(+25%以上の周波数上昇かつ音量増加)になる
      expect(airFreq).toBeGreaterThanOrEqual(groundFreq * 1.25);
      expect(airGain).toBeGreaterThan(groundGain * 1.15);
    } finally {
      fake.restore();
    }
  });

  it('14. 低速発進時のホイールスピンでは高音タイヤスキール(skidSquealGain)が鳴らない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 3.0, 1, 0.016, 'sports', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 0.1,
        maxSpeed: 48,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidSquealGain?.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('20. バス(truck系)はsfx/engine_sedanにフォールバックし鋸波高音を鳴らさず、通常旋回時も高音スキールを鳴らさない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      const internals = audio as unknown as {
        buffers: Map<string, AudioBuffer>;
        engineBufSource: AudioBufferSourceNode | null;
        engineOsc: OscillatorNode | null;
      };
      // sfx/engine_sedan のみロードされた状態を模擬
      internals.buffers.set('sfx/engine_sedan', { duration: 1.0 } as AudioBuffer);

      audio.updateEngine(true, 15, 2, 0.016, 'bus', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 2.2,
        maxSpeed: 30,
      });
      expect(internals.engineBufSource).not.toBeNull();
      expect(internals.engineOsc).toBeNull();
      expect(audio['skidVoice']?.skidSquealGain.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('21. 通常のカーブ(非ドリフト・非ブレーキ)ではskiddingフラグが立っていてもタイヤスキール音が鳴らない', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 18, 2, 0.016, 'taxi', {
        airborne: false,
        throttleActive: true,
        braking: false,
        skidding: true,
        latSpeed: 2.8,
        maxSpeed: 40,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
      };
      expect(internals.skidGain?.gain.value ?? 0).toBe(0);
      expect(internals.skidSquealGain?.gain.value ?? 0).toBe(0);
    } finally {
      fake.restore();
    }
  });

  it('22. ドリフト時のタイヤスキール音はデュアル高QフォルマントとLFO変調でリアルに合成される', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        throttleActive: true,
        braking: false,
        handbraking: false,
        drifting: true,
        skidding: true,
        latSpeed: 4.5,
        maxSpeed: 48,
      } as Parameters<AudioEngine['updateEngine']>[5]);
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidGain: { gain: { value: number } } | null;
        skidSquealGain: { gain: { value: number } } | null;
        skidFormantA: { Q: { value: number } } | null;
        skidFormantB: { Q: { value: number } } | null;
        skidLfo: OscillatorNode | null;
      };
      expect(internals.skidGain!.gain.value).toBeGreaterThanOrEqual(0.2);
      expect(internals.skidSquealGain!.gain.value).toBeGreaterThanOrEqual(0.08);
      expect(internals.skidFormantA?.Q.value ?? 0).toBeGreaterThanOrEqual(6);
      expect(internals.skidFormantB?.Q.value ?? 0).toBeGreaterThanOrEqual(8);
      expect(internals.skidLfo).not.toBeNull();
    } finally {
      fake.restore();
    }
  });

  it('23. タイヤスキール音は純粋オシレータ直接出力を排しローパスダンピングと動的Q値でゴム摩擦感を出す', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      // 軽いブレーキ (低スリップ)
      audio.updateEngine(true, 10, 1, 0.016, 'taxi', {
        airborne: false,
        braking: true,
        latSpeed: 0.5,
        maxSpeed: 40,
      });
      const internals = (audio['skidVoice'] ?? {}) as unknown as {
        skidDampingFilter: { type: string; frequency: { value: number } } | null;
        skidFormantA: { Q: { value: number } } | null;
        skidCoreGain: { gain: { value: number } } | null;
        skidSquealOsc: OscillatorNode | null;
      };
      const lowSlipQ = internals.skidFormantA?.Q.value ?? 0;

      // 強いドリフト (高スリップ)
      audio.updateEngine(true, 26, 2, 0.016, 'sports', {
        airborne: false,
        drifting: true,
        handbraking: true,
        latSpeed: 8.5,
        maxSpeed: 48,
      });
      const highSlipQ = audio['skidVoice']?.skidFormantA?.Q.value ?? 0;

      // 電子音オシレータの直接出力を行わない
      expect(internals.skidSquealOsc).toBeUndefined();
      expect(internals.skidCoreGain).toBeUndefined();
      // ローパスダンピングフィルタによるゴム質感制御がある
      expect(internals.skidDampingFilter?.type).toBe('lowpass');
      expect(internals.skidDampingFilter?.frequency.value ?? 0).toBeLessThanOrEqual(3800);
      // スリップ強度に応じてQ値が動的に上昇する
      expect(highSlipQ).toBeGreaterThan(lowSlipQ + 1.5);
    } finally {
      fake.restore();
    }
  });
});
