import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUDIO_ASSET_PATHS, RADIO_STATIONS } from '../../../../src/game-app/engine/audio/audioConfig';
import { VEHICLES } from '../../../../src/game-app/game/config/gameConfig';

describe('ラジオ局・車両 BGM (assets_src/bgm/*.mp3 の追加曲)', () => {
  const bgmSrcDir = path.resolve('assets_src/bgm');
  const hasBgmSrc = fs.existsSync(bgmSrcDir);
  const mp3s = hasBgmSrc ? fs.readdirSync(bgmSrcDir).filter((f) => f.toLowerCase().endsWith('.mp3')) : [];
  const keys = mp3s.map((f) => `bgm/${path.basename(f, path.extname(f)).toLowerCase()}`);

  it('配置済みの BGM・効果音がすべてクレジット (credits.json) に載っている', () => {
    const credits = JSON.parse(fs.readFileSync(path.resolve('public/assets/credits.json'), 'utf8')) as Array<{
      assetPath: string;
      category: string;
    }>;
    const credited = new Set(credits.map((c) => c.assetPath));
    const placed = Object.values(AUDIO_ASSET_PATHS)
      .flat()
      .filter((p) => fs.existsSync(path.resolve('public', p)));
    expect(placed.length).toBeGreaterThan(0);
    expect(placed.filter((p) => !credited.has(p))).toEqual([]);
    expect(credits.filter((c) => c.category === 'library').map((c) => c.assetPath)).toContain('threejs/core');
  });

  it.skipIf(!hasBgmSrc)(
    'assets_src/bgm の全曲がラジオ局か車両 BGM として音声アセットに登録され、変換済みの .ogg がある',
    () => {
      expect(keys).toContain('bgm/catch_the_fire');
      for (const key of keys) {
        const used =
          RADIO_STATIONS.some((s) => s.assetKey === key) || Object.values(VEHICLES).some((v) => v.music?.track === key);
        expect(used, key).toBe(true);
        expect(AUDIO_ASSET_PATHS[key], key).toBe(`assets/${key}.ogg`);
        expect(fs.existsSync(path.resolve('public', 'assets', `${key}.ogg`)), key).toBe(true);
      }
    },
  );

  it('局 ID は一意で、チャンネル番号は局の並び順と一致する', () => {
    expect(RADIO_STATIONS[0]).toEqual({ id: 'off', name: 'RADIO OFF', tempoBpm: 0, notesHz: [] });
    expect(new Set(RADIO_STATIONS.map((s) => s.id)).size).toBe(RADIO_STATIONS.length);
    for (const [i, station] of RADIO_STATIONS.slice(1).entries()) {
      expect(station.id, station.name).not.toBe('');
      expect(station.name.startsWith(`CH${i + 1}:`), station.name).toBe(true);
      expect(station.notesHz.length, station.name).toBeGreaterThan(0);
    }
  });

  it('変換済みのラジオ BGM は .ogg が配置され、現在の局から参照される', () => {
    const bgmDir = path.resolve('public/assets/bgm');
    expect(fs.readdirSync(bgmDir).filter((file) => file.endsWith('.wav'))).toEqual([]);
    const tracks = [
      'full_throttle',
      'keys_to_an_empty_hallway',
      'midnight_velocity',
      'no_return_on_this_flight',
      'warehouse_pressure',
    ];
    const stationKeys = RADIO_STATIONS.map((station) => station.assetKey);
    for (const track of tracks) {
      const key = `bgm/${track}`;
      expect(stationKeys).toContain(key);
      expect(AUDIO_ASSET_PATHS[key]).toBe(`assets/${key}.ogg`);
      expect(fs.existsSync(path.join(bgmDir, `${track}.ogg`)), track).toBe(true);
    }
    expect(stationKeys).not.toContain('bgm/radio_shibuya_fm');
  });
});

describe('音声アセットパス (AUDIO_ASSET_PATHS)', () => {
  it.each(Object.entries(AUDIO_ASSET_PATHS))(
    '%s は assets/<キー>.<拡張子> を指し、先頭の候補が public/ に配置されている',
    (key, value) => {
      const candidates = Array.isArray(value) ? value : [value];
      expect(candidates.length).toBeGreaterThan(0);
      for (const url of candidates) {
        expect(url.startsWith(`assets/${key}.`), url).toBe(true);
        expect(['.wav', '.mp3', '.ogg']).toContain(path.extname(url));
      }
      // 後続の候補は再生できない環境向けの代替で、配置されていなくてもよい
      expect(fs.existsSync(path.resolve('public', candidates[0])), candidates[0]).toBe(true);
    },
  );
});
