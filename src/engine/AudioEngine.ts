import { VehicleCategory, WeaponId } from '../game/constants';

export interface RadioStation {
  id:
    | 'off'
    | 'kirakira'
    | 'summertime_accel'
    | 'curiosity'
    | 'shibuya_fm'
    | 'tokyo_synth'
    | 'shinjuku_rock'
    | 'akiba_lofi';
  name: string;
  tempoBpm: number;
  notesHz: number[];
  assetKey?: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  { id: 'off', name: 'RADIO OFF', tempoBpm: 0, notesHz: [] },
  {
    id: 'kirakira',
    name: 'CH1: キラキラ (MusMus)',
    tempoBpm: 124,
    notesHz: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0],
    assetKey: 'bgm/radio_kirakira',
  },
  {
    id: 'summertime_accel',
    name: 'CH2: サマータイム・アクセル (MusMus)',
    tempoBpm: 136,
    notesHz: [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0],
    assetKey: 'bgm/radio_summertime_accel',
  },
  {
    id: 'curiosity',
    name: 'CH3: キュリオシティ (MusMus)',
    tempoBpm: 108,
    notesHz: [293.66, 349.23, 440.0, 523.25, 493.88, 440.0, 349.23, 329.63],
    assetKey: 'bgm/radio_curiosity',
  },
  {
    id: 'shibuya_fm',
    name: 'FM SHIBUYA (City Pop)',
    tempoBpm: 112,
    notesHz: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 349.23, 329.63],
    assetKey: 'bgm/radio_shibuya_fm',
  },
  {
    id: 'tokyo_synth',
    name: 'TOKYO SYNTH (Electro)',
    tempoBpm: 128,
    notesHz: [220.0, 220.0, 261.63, 329.63, 293.66, 261.63, 246.94, 196.0],
    assetKey: 'bgm/radio_tokyo_synth',
  },
  {
    id: 'shinjuku_rock',
    name: 'SHINJUKU ROCK',
    tempoBpm: 140,
    notesHz: [164.81, 196.0, 220.0, 246.94, 220.0, 196.0, 164.81, 146.83],
    assetKey: 'bgm/radio_shinjuku_rock',
  },
  {
    id: 'akiba_lofi',
    name: 'AKIBA LO-FI (Hip-Hop)',
    tempoBpm: 92,
    notesHz: [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    assetKey: 'bgm/radio_akiba_lofi',
  },
];

export type EngineProfile = 'sedan' | 'sports' | 'truck' | 'emergency';

export function getEngineSoundProfile(category?: VehicleCategory): EngineProfile {
  if (!category) return 'sedan';
  if (category === 'sports' || category === 'agent_car') return 'sports';
  if (
    category === 'truck' ||
    category === 'bus' ||
    category === 'tank' ||
    category === 'apc' ||
    category === 'land_roamer' ||
    category === 'armed_land_roamer'
  ) {
    return 'truck';
  }
  if (category === 'police' || category === 'ambulance' || category === 'firetruck' || category === 'swat') {
    return 'emergency';
  }
  return 'sedan';
}

export function getHornSoundProfile(category?: VehicleCategory): 'car' | 'truck' {
  if (
    category === 'truck' ||
    category === 'bus' ||
    category === 'swat' ||
    category === 'apc' ||
    category === 'tank' ||
    category === 'land_roamer' ||
    category === 'armed_land_roamer'
  ) {
    return 'truck';
  }
  return 'car';
}

export function computeSpatialAttenuationAndPan(
  dx: number,
  dy: number,
  maxDistance: number
): { distance: number; attenuation: number; pan: number } {
  const distance = Math.hypot(dx, dy);
  const attenuation = maxDistance > 0 ? Math.max(0, 1 - distance / maxDistance) : 0;
  const pan = Math.max(-0.85, Math.min(0.85, dx / 25));
  return { distance, attenuation, pan };
}

export function computeEnginePitchAndCutoff(
  speedMetersPerSec: number,
  gear: 1 | 2 | 3,
  category?: VehicleCategory
): { pitchHz: number; cutoffHz: number; playbackRate: number } {
  const spd = Math.max(0, Math.min(36, speedMetersPerSec));
  const profile = getEngineSoundProfile(category);
  const profileMult = profile === 'sports' ? 1.25 : profile === 'truck' ? 0.72 : profile === 'emergency' ? 1.08 : 1.0;
  const gearBase = gear === 1 ? 46 : gear === 2 ? 60 : 76;
  const pitchHz = (gearBase + spd * 2.6) * profileMult;
  const cutoffHz = (280 + spd * 45 + gear * 90) * (profile === 'truck' ? 0.78 : 1.0);
  const playbackRate = Math.max(0.65, Math.min(2.4, 0.75 + (gear - 1) * 0.22 + (spd / 36) * 0.95));
  return { pitchHz, cutoffHz, playbackRate };
}

export const AUDIO_ASSET_PATHS: Record<string, string | string[]> = {
  'sfx/engine_sedan': 'assets/sfx/engine_sedan.wav',
  'sfx/engine_sports': 'assets/sfx/engine_sports.wav',
  'sfx/engine_truck': 'assets/sfx/engine_truck.wav',
  'sfx/engine_emergency': 'assets/sfx/engine_emergency.wav',
  'sfx/siren_police_jp': 'assets/sfx/siren_police_jp.wav',
  'sfx/siren_ambulance_jp': 'assets/sfx/siren_ambulance_jp.wav',
  'sfx/horn_car': 'assets/sfx/horn_car.wav',
  'sfx/horn_truck': 'assets/sfx/horn_truck.wav',
  'sfx/train_loop': 'assets/sfx/train_loop.wav',
  'sfx/city_ambience': 'assets/sfx/city_ambience.wav',
  'sfx/shot_pistol': 'assets/sfx/shot_pistol.wav',
  'sfx/shot_smg': 'assets/sfx/shot_smg.wav',
  'sfx/shot_shotgun': 'assets/sfx/shot_shotgun.wav',
  'sfx/shot_rocket': 'assets/sfx/shot_rocket.wav',
  'sfx/shot_flame': 'assets/sfx/shot_flame.wav',
  'sfx/explosion': 'assets/sfx/explosion.wav',
  'sfx/collision': 'assets/sfx/collision.wav',
  'sfx/vehicle_run_over': 'assets/sfx/vehicle_run_over.mp3',
  'sfx/pickup': 'assets/sfx/pickup.wav',
  'sfx/ui_click': 'assets/sfx/ui_click.wav',
  'sfx/radio_static': 'assets/sfx/radio_static.wav',
  'sfx/police_radio_squelch': 'assets/sfx/police_radio_squelch.wav',
  'sfx/player_death_laugh_1': 'assets/sfx/player_death_laugh_1.wav',
  'sfx/player_death_laugh_2': 'assets/sfx/player_death_laugh_2.wav',
  'sfx/player_death_laugh_3': 'assets/sfx/player_death_laugh_3.wav',
  'sfx/player_death_laugh_4': 'assets/sfx/player_death_laugh_4.wav',
  'bgm/radio_kirakira': ['assets/bgm/radio_kirakira.ogg', 'assets/bgm/radio_kirakira.mp3'],
  'bgm/radio_summertime_accel': ['assets/bgm/radio_summertime_accel.ogg', 'assets/bgm/radio_summertime_accel.mp3'],
  'bgm/radio_curiosity': ['assets/bgm/radio_curiosity.ogg', 'assets/bgm/radio_curiosity.mp3'],
  'bgm/radio_shibuya_fm': ['assets/bgm/radio_shibuya_fm.ogg', 'assets/bgm/radio_shibuya_fm.mp3'],
  'bgm/radio_tokyo_synth': ['assets/bgm/radio_tokyo_synth.ogg', 'assets/bgm/radio_tokyo_synth.mp3'],
  'bgm/radio_shinjuku_rock': ['assets/bgm/radio_shinjuku_rock.ogg', 'assets/bgm/radio_shinjuku_rock.mp3'],
  'bgm/radio_akiba_lofi': ['assets/bgm/radio_akiba_lofi.ogg', 'assets/bgm/radio_akiba_lofi.mp3'],
  'bgm/title_theme': ['assets/bgm/title_theme.ogg', 'assets/bgm/title_theme.mp3'],
};

interface LoopHandle {
  key: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter?: BiquadFilterNode;
  panner?: StereoPannerNode;
}

interface VehicleRadioState {
  stationIndex: number;
  positionSec: number;
  step: number;
}

/**
 * Web Audio API による SE・エンジン音変調・カーラジオ・環境音・無線サウンドエンジン
 * SE は事前生成 WAV、BGM・ラジオは OGG 優先（MP3 フォールバック）を再生し、未ロード時はプロシージャル合成へフォールバックする
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private preloadStarted = false;
  private menuBgmDesired = false;
  private silentUnlocked = false;
  private noiseBuffer: AudioBuffer | null = null;

  // エンジン音ノード
  private engineBufSource: AudioBufferSourceNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineProfile: EngineProfile | null = null;

  // ループチャンネル群
  private radioLoop: LoopHandle | null = null;
  private radioNoiseSource: AudioBufferSourceNode | null = null;
  private radioNoiseGain: GainNode | null = null;
  private menuBgmLoop: LoopHandle | null = null;
  private ambienceLoop: LoopHandle | null = null;
  private sirenLoop: LoopHandle | null = null;
  private hornLoop: LoopHandle | null = null;
  private trainLoop: LoopHandle | null = null;

  private volume = 0.6;
  private stationIndex = 0;
  private radioStep = 0;
  private radioTimer = 0;
  private radioPositionSec = 0;
  private activeVehicleId: string | null = null;
  private vehicleRadios = new Map<string, VehicleRadioState>();
  private lastCollisionMs = 0;
  private lastVehicleRunOverMs = 0;
  private lastPoliceRadioMs = 0;

  unlock(): void {
    try {
      const nav = typeof navigator !== 'undefined' ? (navigator as { audioSession?: { type?: string } }) : undefined;
      if (nav?.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore unsupported audioSession
    }

    const AudioCtx =
      typeof AudioContext !== 'undefined'
        ? AudioContext
        : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!this.ctx && AudioCtx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 2.0);
    }
    if (this.ctx && this.ctx.state !== 'running' && typeof this.ctx.resume === 'function') {
      void this.ctx.resume();
    }
    if (this.ctx && !this.silentUnlocked) {
      this.silentUnlocked = true;
      try {
        const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate || 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        // ignore
      }
    }
    if (this.ctx && !this.preloadStarted) {
      this.preloadStarted = true;
      void this.preloadAssets();
    }
  }

  async preloadAssets(): Promise<void> {
    if (!this.ctx || typeof fetch === 'undefined') return;
    const entries = Object.entries(AUDIO_ASSET_PATHS);
    await Promise.allSettled(
      entries.map(async ([key, urlOrUrls]) => {
        if (this.buffers.has(key) || !this.ctx) return;
        const candidates = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls];
        for (const url of candidates) {
          try {
            const res = await fetch(url);
            if (!res.ok) continue;
            const arr = await res.arrayBuffer();
            const decoded = await this.ctx.decodeAudioData(arr);
            this.buffers.set(key, decoded);
            return;
          } catch {
            // 次の候補フォーマット、またはプロシージャル合成へフォールバック
          }
        }
      })
    );
    if (this.menuBgmDesired && !this.menuBgmLoop) {
      this.startMenuBgm();
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }

  getCurrentStation(): RadioStation {
    return RADIO_STATIONS[this.stationIndex];
  }

  cycleRadioStation(): RadioStation {
    this.stationIndex = (this.stationIndex + 1) % RADIO_STATIONS.length;
    this.radioStep = 0;
    this.radioTimer = 0;
    this.radioPositionSec = 0;
    if (this.activeVehicleId) {
      this.vehicleRadios.set(this.activeVehicleId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
    this.stopRadioLoop();
    this.playBufferOrFallback('sfx/radio_static', 0.25, () => this.playProceduralNoiseBurst(0.18, 1200, 0.14));
    return this.getCurrentStation();
  }

  selectRadioStation(index: number): RadioStation {
    if (index < 0 || index >= RADIO_STATIONS.length) {
      return this.getCurrentStation();
    }
    if (this.stationIndex !== index) {
      this.stationIndex = index;
      this.radioStep = 0;
      this.radioTimer = 0;
      this.radioPositionSec = 0;
      if (this.activeVehicleId) {
        this.vehicleRadios.set(this.activeVehicleId, {
          stationIndex: this.stationIndex,
          positionSec: this.radioPositionSec,
          step: this.radioStep,
        });
      }
      this.stopRadioLoop();
      this.playBufferOrFallback('sfx/radio_static', 0.25, () => this.playProceduralNoiseBurst(0.18, 1200, 0.14));
    }
    return this.getCurrentStation();
  }

  selectRandomRadioStation(rng: () => number = Math.random): RadioStation {
    const playableCount = RADIO_STATIONS.length - 1;
    if (playableCount <= 0) return this.getCurrentStation();
    const index = 1 + (Math.floor(rng() * playableCount) % playableCount);
    this.stationIndex = index;
    this.radioStep = 0;
    this.radioTimer = 0;
    this.radioPositionSec = 0;
    if (this.activeVehicleId) {
      this.vehicleRadios.set(this.activeVehicleId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
    this.stopRadioLoop();
    return this.getCurrentStation();
  }

  /**
   * 車両乗車時のラジオ選定・再開。
   * 初回乗車時はランダムな局とランダムな開始位置を決定し、再乗車時は前回の局と続きの位置から再開する。
   */
  enterVehicleRadio(vehicleId: string, rng: () => number = Math.random): RadioStation {
    if (this.activeVehicleId && this.activeVehicleId !== vehicleId) {
      this.exitVehicleRadio(this.activeVehicleId);
    }
    this.activeVehicleId = vehicleId;
    const saved = this.vehicleRadios.get(vehicleId);
    if (saved) {
      this.stationIndex = saved.stationIndex;
      this.radioPositionSec = saved.positionSec;
      this.radioStep = saved.step;
      this.radioTimer = 0;
      this.stopRadioLoop();
      return this.getCurrentStation();
    }

    const playableCount = RADIO_STATIONS.length - 1;
    if (playableCount <= 0) return this.getCurrentStation();
    const index = 1 + (Math.floor(rng() * playableCount) % playableCount);
    const st = RADIO_STATIONS[index];
    const buf = st.assetKey ? this.buffers.get(st.assetKey) : undefined;
    const duration = buf && buf.duration > 0 ? buf.duration : 120;
    const startSec = rng() * duration;
    const startStep = st.notesHz.length > 0 ? Math.floor(rng() * st.notesHz.length) % st.notesHz.length : 0;

    this.stationIndex = index;
    this.radioPositionSec = startSec;
    this.radioStep = startStep;
    this.radioTimer = 0;
    this.stopRadioLoop();
    this.vehicleRadios.set(vehicleId, {
      stationIndex: index,
      positionSec: startSec,
      step: startStep,
    });
    return this.getCurrentStation();
  }

  /**
   * 車両降車時に現在のラジオ局と再生位置を保存し、再生を停止する。
   */
  exitVehicleRadio(vehicleId?: string): void {
    const targetId = vehicleId ?? this.activeVehicleId;
    if (targetId) {
      this.vehicleRadios.set(targetId, {
        stationIndex: this.stationIndex,
        positionSec: this.radioPositionSec,
        step: this.radioStep,
      });
    }
    if (!vehicleId || this.activeVehicleId === vehicleId) {
      this.activeVehicleId = null;
    }
    this.stopRadioLoop();
  }

  playShot(weaponId: WeaponId = 'pistol'): void {
    if (!this.ctx || !this.masterGain) return;
    if (weaponId === 'fist') {
      this.playProceduralNoiseBurst(0.08, 700, 0.14);
      return;
    }
    const keyMap: Record<string, string> = {
      pistol: 'sfx/shot_pistol',
      dual_pistol: 'sfx/shot_pistol',
      smg: 'sfx/shot_smg',
      shotgun: 'sfx/shot_shotgun',
      rocket: 'sfx/shot_rocket',
      flamethrower: 'sfx/shot_flame',
      grenade: 'sfx/shot_pistol',
      molotov: 'sfx/shot_flame',
    };
    const key = keyMap[weaponId] ?? 'sfx/shot_pistol';
    this.playBufferOrFallback(key, 0.34, () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(weaponId === 'shotgun' ? 140 : 220, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.09);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    });
  }

  /**
   * 素手パンチ（近接攻撃）がヒットしたときの打撃音を再生する。
   */
  playPunchHit(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferOrFallback('sfx/punch_hit', 0.36, () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.08);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
      this.playProceduralNoiseBurst(0.055, 520, 0.22);
    });
  }

  playExplosion(distanceMeters = 0): void {
    if (!this.ctx || !this.masterGain) return;
    const atten = Math.max(0.12, 1 - Math.min(80, distanceMeters) / 85);
    this.playBufferOrFallback('sfx/explosion', 0.55 * atten, () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.35);
      gain.gain.setValueAtTime(0.5 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  playCollision(impactSpeed = 8): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastCollisionMs < 85) return;
    this.lastCollisionMs = nowMs;

    const intensity = Math.max(0.15, Math.min(1, impactSpeed / 22));
    this.playBufferOrFallback(
      'sfx/collision',
      0.38 * intensity,
      () => this.playProceduralNoiseBurst(0.15, 420, 0.28 * intensity),
      0.85 + intensity * 0.25
    );
  }

  /**
   * NPCやプレイヤーが車両に轢かれたときの衝撃音を再生する。
   */
  playVehicleRunOver(distanceMeters = 0, impactSpeed = 10): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastVehicleRunOverMs < 80) return;
    this.lastVehicleRunOverMs = nowMs;

    const atten = Math.max(0.15, 1 - Math.min(45, distanceMeters) / 50);
    const speedFactor = Math.max(0.55, Math.min(1.15, 0.55 + impactSpeed / 26));
    const rate = 0.92 + Math.min(1, Math.max(0, impactSpeed / 30)) * 0.16;
    this.playBufferOrFallback(
      'sfx/vehicle_run_over',
      0.55 * atten * speedFactor,
      () => this.playProceduralNoiseBurst(0.14, 340, 0.25 * atten),
      rate
    );
  }

  playPickup(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferOrFallback('sfx/pickup', 0.32, () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    });
  }

  playUiClick(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferOrFallback('sfx/ui_click', 0.26, () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(500, now + 0.05);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    });
  }

  /**
   * 他プレイヤーを倒したときの死亡時笑い声効果音を4つの分割バリエーションからランダムに1つ再生する。
   */
  playPlayerDeathLaugh(rng: () => number = Math.random): void {
    if (!this.ctx || !this.masterGain) return;
    const keys = [
      'sfx/player_death_laugh_1',
      'sfx/player_death_laugh_2',
      'sfx/player_death_laugh_3',
      'sfx/player_death_laugh_4',
    ] as const;
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * keys.length);
    const chosenKey = keys[idx];
    if (this.buffers.has(chosenKey)) {
      this.playBufferOrFallback(chosenKey, 0.45, () => {});
      return;
    }
    const fallbackKey = keys.find((k) => this.buffers.has(k));
    if (fallbackKey) {
      this.playBufferOrFallback(fallbackKey, 0.45, () => {});
    }
  }

  /**
   * 警察無線演出: スクエルチ + バンドパス (300Hz〜3,400Hz) + 軽微ホワイトノイズ
   */
  playPoliceRadio(): void {
    if (!this.ctx || !this.masterGain) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPoliceRadioMs < 2500) return;
    this.lastPoliceRadioMs = nowMs;

    this.playBufferOrFallback('sfx/police_radio_squelch', 0.3, () =>
      this.playProceduralNoiseBurst(0.25, 1350, 0.16)
    );
  }

  startMenuBgm(): void {
    this.menuBgmDesired = true;
    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.get('bgm/title_theme');
    if (!buf) return;
    if (this.menuBgmLoop) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(gain).connect(this.masterGain);
    src.start();
    this.menuBgmLoop = { key: 'bgm/title_theme', source: src, gain };
  }

  stopMenuBgm(): void {
    this.menuBgmDesired = false;
    if (!this.menuBgmLoop) return;
    try {
      this.menuBgmLoop.source.stop();
      this.menuBgmLoop.source.disconnect();
      this.menuBgmLoop.gain.disconnect();
    } catch {
      // ignore
    }
    this.menuBgmLoop = null;
  }

  updateEngine(
    active: boolean,
    speedMetersPerSec: number,
    gear: 1 | 2 | 3 = 1,
    dt = 0.016,
    category?: VehicleCategory
  ): void {
    if (!this.ctx || !this.masterGain) return;
    if (active) {
      const profile = getEngineSoundProfile(category);
      const bufKey = `sfx/engine_${profile}`;
      const engineBuf = this.buffers.get(bufKey);

      if (this.engineProfile !== profile) {
        this.stopEngineNodes();
        this.engineProfile = profile;
      }

      if (!this.engineFilter || !this.engineGain) {
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = engineBuf ? 0.16 : 0.06;
        this.engineFilter.connect(this.engineGain).connect(this.masterGain);

        if (engineBuf) {
          this.engineBufSource = this.ctx.createBufferSource();
          this.engineBufSource.buffer = engineBuf;
          this.engineBufSource.loop = true;
          this.engineBufSource.connect(this.engineFilter);
          this.engineBufSource.start();
        } else {
          this.engineOsc = this.ctx.createOscillator();
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.connect(this.engineFilter);
          this.engineOsc.start();
        }
      }

      const { pitchHz, cutoffHz, playbackRate } = computeEnginePitchAndCutoff(speedMetersPerSec, gear, category);
      if (this.engineBufSource) {
        this.engineBufSource.playbackRate.setTargetAtTime(playbackRate, this.ctx.currentTime, 0.05);
      } else if (this.engineOsc) {
        this.engineOsc.frequency.setTargetAtTime(pitchHz, this.ctx.currentTime, 0.05);
      }
      this.engineFilter.frequency.setTargetAtTime(cutoffHz, this.ctx.currentTime, 0.05);

      // カーラジオ（乗車中のみ再生）
      this.updateCarRadio(dt);
    } else {
      this.stopEngineNodes();
      this.stopRadioLoop();
    }
  }

  /**
   * 都市環境音・近接サイレン・山手線電車走行音の空間音響更新
   */
  updateSpatialAmbience(params: {
    inGame: boolean;
    inVehicle: boolean;
    sirenType: 'none' | 'police' | 'ambulance';
    sirenDistance: number;
    hornActive?: boolean;
    hornProfile?: 'car' | 'truck';
    hornDistance?: number;
    hornPan?: number;
    trainActive: boolean;
    trainSpeed: number;
    trainDistance: number;
  }): void {
    if (!this.ctx || !this.masterGain) return;
    if (!params.inGame) {
      this.stopAmbienceAndSpatial();
      return;
    }

    // 1. 都市環境音
    const ambBuf = this.buffers.get('sfx/city_ambience');
    if (ambBuf) {
      const targetGain = params.inVehicle ? 0.04 : 0.11;
      if (!this.ambienceLoop) {
        this.ambienceLoop = this.startSimpleLoop('sfx/city_ambience', ambBuf, targetGain);
      } else {
        this.ambienceLoop.gain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.15);
      }
    }

    // 2. サイレン (日本のパトカー / 救急車)
    if (params.sirenType !== 'none' && params.sirenDistance < 65) {
      const key = params.sirenType === 'ambulance' ? 'sfx/siren_ambulance_jp' : 'sfx/siren_police_jp';
      const sirenBuf = this.buffers.get(key);
      const gainVal = Math.max(0, 1 - params.sirenDistance / 65) * 0.22;
      if (sirenBuf) {
        if (!this.sirenLoop || this.sirenLoop.key !== key) {
          this.stopLoopHandle(this.sirenLoop);
          this.sirenLoop = this.startSimpleLoop(key, sirenBuf, gainVal);
        } else {
          this.sirenLoop.gain.gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.08);
        }
      }
    } else if (this.sirenLoop) {
      this.stopLoopHandle(this.sirenLoop);
      this.sirenLoop = null;
    }

    // 3. 山手線電車走行音
    if (params.trainActive && params.trainSpeed > 0.5 && params.trainDistance < 70) {
      const trainBuf = this.buffers.get('sfx/train_loop');
      const gainVal = Math.max(0, 1 - params.trainDistance / 70) * 0.24 * Math.min(1, params.trainSpeed / 12);
      if (trainBuf) {
        if (!this.trainLoop) {
          this.trainLoop = this.startSimpleLoop('sfx/train_loop', trainBuf, gainVal);
        } else {
          this.trainLoop.gain.gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.1);
        }
      }
    } else if (this.trainLoop) {
      this.stopLoopHandle(this.trainLoop);
      this.trainLoop = null;
    }

    // 4. 車両クラクション (空間減衰 + ステレオパンニング)
    const hornDist = params.hornDistance ?? Infinity;
    if (params.hornActive && hornDist < 55) {
      const key = params.hornProfile === 'truck' ? 'sfx/horn_truck' : 'sfx/horn_car';
      const hornBuf = this.buffers.get(key) ?? this.createProceduralHornBuffer(params.hornProfile === 'truck' ? 'truck' : 'car');
      const gainVal = Math.max(0, 1 - hornDist / 55) * 0.28;
      const panVal = Math.max(-0.85, Math.min(0.85, params.hornPan ?? 0));
      if (!this.hornLoop || this.hornLoop.key !== key) {
        this.stopLoopHandle(this.hornLoop);
        this.hornLoop = this.startSimpleLoop(key, hornBuf, gainVal, panVal);
      } else {
        this.hornLoop.gain.gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.04);
        if (this.hornLoop.panner) {
          this.hornLoop.panner.pan.setTargetAtTime(panVal, this.ctx.currentTime, 0.04);
        }
      }
    } else if (this.hornLoop) {
      this.stopLoopHandle(this.hornLoop);
      this.hornLoop = null;
    }
  }

  stopAllGameLoops(): void {
    this.stopEngineNodes();
    this.stopRadioLoop();
    this.stopAmbienceAndSpatial();
  }

  private updateCarRadio(dt: number): void {
    if (!this.ctx || !this.masterGain) return;
    const st = this.getCurrentStation();
    if (st.id === 'off') {
      this.stopRadioLoop();
      return;
    }

    const buf = st.assetKey ? this.buffers.get(st.assetKey) : undefined;
    if (buf) {
      if (!this.radioLoop || this.radioLoop.key !== st.assetKey) {
        this.stopRadioLoop();
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        // 仕様§8: バンドパスフィルタ (300Hz〜3,400Hz 中心) + 軽微なホワイトノイズ
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1150;
        bp.Q.value = 0.75;

        const g = this.ctx.createGain();
        g.gain.value = 0.2;
        src.connect(bp).connect(g).connect(this.masterGain);
        const offset = buf.duration > 0 ? ((this.radioPositionSec % buf.duration) + buf.duration) % buf.duration : 0;
        src.start(0, offset);
        this.radioLoop = { key: st.assetKey ?? st.id, source: src, gain: g, filter: bp };

        if (this.noiseBuffer) {
          const ns = this.ctx.createBufferSource();
          ns.buffer = this.noiseBuffer;
          ns.loop = true;
          const ng = this.ctx.createGain();
          ng.gain.value = 0.012;
          ns.connect(ng).connect(bp);
          ns.start();
          this.radioNoiseSource = ns;
          this.radioNoiseGain = ng;
        }
      }
      this.radioPositionSec += dt;
      if (buf.duration > 0) {
        this.radioPositionSec %= buf.duration;
      }
      if (this.activeVehicleId) {
        this.vehicleRadios.set(this.activeVehicleId, {
          stationIndex: this.stationIndex,
          positionSec: this.radioPositionSec,
          step: this.radioStep,
        });
      }
      return;
    }

    // フォールバック: プロシージャルステップ再生
    if (st.notesHz.length > 0) {
      this.radioPositionSec += dt;
      const beatSec = 60 / st.tempoBpm / 2;
      this.radioTimer += dt;
      if (this.radioTimer >= beatSec) {
        this.radioTimer -= beatSec;
        const freq = st.notesHz[this.radioStep % st.notesHz.length];
        this.radioStep++;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 1200;
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + beatSec * 0.9);
        osc.connect(filt).connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + beatSec * 0.95);
      }
    }
  }

  private playBufferOrFallback(key: string, gainValue: number, fallback: () => void, playbackRate = 1.0): void {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.get(key);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      const g = this.ctx.createGain();
      g.gain.value = gainValue;
      src.connect(g).connect(this.masterGain);
      src.start();
    } else {
      fallback();
    }
  }

  private playProceduralNoiseBurst(durationSec: number, centerHz: number, gainValue: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = centerHz;
    filt.Q.value = 1.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainValue, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    src.connect(filt).connect(g).connect(this.masterGain);
    src.start(now);
    src.stop(now + durationSec + 0.01);
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createProceduralHornBuffer(profile: 'car' | 'truck'): AudioBuffer {
    const ctx = this.ctx!;
    const durationSec = 0.2;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const baseA = profile === 'truck' ? 185 : 415;
    const baseB = profile === 'truck' ? 233 : 523;
    const freqA = Math.max(1, Math.round(baseA * durationSec)) / durationSec;
    const freqB = Math.max(1, Math.round(baseB * durationSec)) / durationSec;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const pA = 2 * Math.PI * freqA * t;
      const pB = 2 * Math.PI * freqB * t;
      data[i] = (Math.sin(pA) * 0.5 + Math.sin(pB) * 0.45) * 0.45;
    }
    return buffer;
  }

  private startSimpleLoop(key: string, buffer: AudioBuffer, gainValue: number, panValue?: number): LoopHandle {
    const src = this.ctx!.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = this.ctx!.createGain();
    gain.gain.value = gainValue;
    let panner: StereoPannerNode | undefined;
    if (panValue !== undefined && typeof this.ctx!.createStereoPanner === 'function') {
      panner = this.ctx!.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panValue));
      src.connect(gain).connect(panner).connect(this.masterGain!);
    } else {
      src.connect(gain).connect(this.masterGain!);
    }
    src.start();
    return { key, source: src, gain, panner };
  }

  private stopLoopHandle(handle: LoopHandle | null): void {
    if (!handle) return;
    try {
      handle.source.stop();
      handle.source.disconnect();
      handle.filter?.disconnect();
      handle.panner?.disconnect();
      handle.gain.disconnect();
    } catch {
      // ignore
    }
  }

  private stopEngineNodes(): void {
    try {
      this.engineBufSource?.stop();
      this.engineBufSource?.disconnect();
      this.engineOsc?.stop();
      this.engineOsc?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // ignore
    }
    this.engineBufSource = null;
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineProfile = null;
  }

  private stopRadioLoop(): void {
    this.stopLoopHandle(this.radioLoop);
    this.radioLoop = null;
    if (this.radioNoiseSource) {
      try {
        this.radioNoiseSource.stop();
        this.radioNoiseSource.disconnect();
        this.radioNoiseGain?.disconnect();
      } catch {
        // ignore
      }
      this.radioNoiseSource = null;
      this.radioNoiseGain = null;
    }
  }

  private stopAmbienceAndSpatial(): void {
    this.stopLoopHandle(this.ambienceLoop);
    this.ambienceLoop = null;
    this.stopLoopHandle(this.sirenLoop);
    this.sirenLoop = null;
    this.stopLoopHandle(this.hornLoop);
    this.hornLoop = null;
    this.stopLoopHandle(this.trainLoop);
    this.trainLoop = null;
  }
}
