import { expect, it } from 'vitest';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';

describe('BGM/SE 音量ゲインルーティング分離', () => {
  it('他プレイヤー撃破SEや銃声SEは seGain に接続され、ラジオ・タイトルBGMは bgmGain に接続される', () => {
    const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    interface MockGainNode {
      id: number;
      gain: {
        value: number;
        setTargetAtTime: () => void;
        setValueAtTime: () => void;
        exponentialRampToValueAtTime: () => void;
      };
      connectedTo: unknown[];
      connect: (dest: unknown) => unknown;
      disconnect: () => void;
    }
    const createdGains: MockGainNode[] = [];

    /**
     * 何もしないモック関数
     */
    const noop = () => {};

    /**
     * 接続先をそのまま返すモック関数
     * @param dest 接続先ノード
     * @returns 接続先ノード
     */
    const passthrough = (dest: unknown) => dest;

    /**
     * 接続先追跡付き GainNode モック生成
     *
     * connect 先を記録して、BGM 用ゲインと SE 用ゲインのどちらに接続されたかを検証するために定義。
     * @returns モック GainNode
     */
    const makeGain = (): MockGainNode => {
      const node: MockGainNode = {
        id: createdGains.length,
        gain: {
          value: 1,
          setTargetAtTime: noop,
          setValueAtTime: noop,
          exponentialRampToValueAtTime: noop,
        },
        connectedTo: [],
        /**
         * 接続先を記録するモック
         * @param dest 接続先ノード
         * @returns 接続先ノード
         */
        connect(dest: unknown) {
          this.connectedTo.push(dest);
          return dest;
        },
        disconnect: noop,
      };
      createdGains.push(node);
      return node;
    };

    /**
     * フィルタノードモック生成
     * @returns モック BiquadFilterNode
     */
    const makePassThrough = () => ({
      type: 'bandpass',
      frequency: { value: 0, setTargetAtTime: noop },
      Q: { value: 0 },
      connect: passthrough,
      disconnect: noop,
    });

    const fakeBuffer = {
      duration: 10,
      /**
       * ダミーチャンネルデータ取得
       * @returns Float32Array サンプル配列
       */
      getChannelData: () => new Float32Array(100),
    };

    const mockCtx = {
      state: 'running',
      sampleRate: 44100,
      currentTime: 0,
      destination: { kind: 'destination' },
      /**
       * AudioContext 再開モック
       * @returns 解決済み Promise
       */
      resume: () => Promise.resolve(),
      createGain: makeGain,
      createBiquadFilter: makePassThrough,
      /**
       * オシレータモック生成
       * @returns モック OscillatorNode
       */
      createOscillator: () => ({
        type: 'sawtooth',
        frequency: { value: 0, setTargetAtTime: noop },
        connect: passthrough,
        start: noop,
        stop: noop,
        disconnect: noop,
      }),
      /**
       * バッファモック生成
       * @returns ダミー AudioBuffer
       */
      createBuffer: () => fakeBuffer,
      /**
       * バッファソースモック生成
       * @returns モック AudioBufferSourceNode
       */
      createBufferSource: () => ({
        buffer: null as unknown,
        loop: false,
        playbackRate: { value: 1 },
        connect: passthrough,
        start: noop,
        stop: noop,
        disconnect: noop,
      }),
    };

    /**
     * AudioContext コンストラクタモック
     * @returns モック AudioContext インスタンス
     */
    (globalThis as Record<string, unknown>).AudioContext = function MockAudioContext() {
      return mockCtx;
    };

    try {
      const audio = new AudioEngine();
      audio.unlock();

      // ensureAudioContext で生成される先頭3つの GainNode: masterGain(0), bgmGain(1), seGain(2)
      const masterGain = createdGains[0];
      const bgmGain = createdGains[1];
      const seGain = createdGains[2];
      expect(masterGain).toBeDefined();
      expect(bgmGain).toBeDefined();
      expect(seGain).toBeDefined();

      audio.setBgmVolume(0.25);
      audio.setSeVolume(0.15);
      expect(bgmGain.gain.value).toBeCloseTo(0.25, 5);
      expect(seGain.gain.value).toBeCloseTo(0.15, 5);

      const buffers = (audio as unknown as { buffers: Map<string, unknown> }).buffers;
      buffers.set('sfx/player_death_laugh_1', fakeBuffer);
      buffers.set('sfx/shot_pistol', fakeBuffer);
      buffers.set('bgm/title_theme', fakeBuffer);
      buffers.set('bgm/radio_kirakira', fakeBuffer);

      // 1. 他プレイヤー撃破時SE -> seGain
      const beforeDeathIdx = createdGains.length;
      audio.playPlayerDeathLaugh(() => 0);
      const deathGain = createdGains[beforeDeathIdx];
      expect(deathGain.connectedTo).toContain(seGain);
      expect(deathGain.connectedTo).not.toContain(bgmGain);

      // 2. 銃声SE -> 街中の音のバス -> seGain
      const outdoorGain = createdGains[3];
      expect(outdoorGain.connectedTo).toContain(seGain);
      const beforeShotIdx = createdGains.length;
      audio.playShot('pistol');
      const shotGain = createdGains[beforeShotIdx];
      expect(shotGain.connectedTo).toContain(outdoorGain);
      expect(shotGain.connectedTo).not.toContain(bgmGain);

      // 3. タイトルBGM -> bgmGain
      const beforeMenuIdx = createdGains.length;
      audio.startMenuBgm();
      const menuGain = createdGains[beforeMenuIdx];
      expect(menuGain.connectedTo).toContain(bgmGain);
      expect(menuGain.connectedTo).not.toContain(seGain);

      // 4. カーラジオ -> bgmGain
      // ラジオはラジオ車へ乗車 (enterVehicleRadio) しているときだけ鳴る (env_water_grass_and_emergency_vfx_spec §6)
      audio.enterVehicleRadio('veh_route', () => 0);
      audio.selectRadioStation(1);
      const beforeRadioIdx = createdGains.length;
      audio.updateEngine(true, 0, 1, 0.016, 'taxi');
      // updateEngine で engineGain (beforeRadioIdx) が生成された後、CarRadio の再生開始で gain が生成される
      const radioGain = createdGains[beforeRadioIdx + 1];
      expect(radioGain.connectedTo).toContain(bgmGain);
      expect(radioGain.connectedTo).not.toContain(seGain);
    } finally {
      (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
    }
  });
});
