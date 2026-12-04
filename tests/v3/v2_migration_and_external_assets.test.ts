import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { convertV2MapToV3Project, runBuildAssets, runLintMap } from '../../scripts/cli_pipeline';
import { WorldState } from '../../src/game/WorldState';
import { compileV3ProjectToCityMap, loadV3MapProject } from '../../src/map/V3RuntimeBridge';

const V2_SHIBUYA_PATH = 'assets/map/shibuya.json';
const ROAD_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-roads.zip');
const COMMERCIAL_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-commercial_2.1.zip');
const HAS_KENNEY_ZIPS = fs.existsSync(ROAD_ZIP_PATH) && fs.existsSync(COMMERCIAL_ZIP_PATH);

describe('v2->v3 マップ変換・アセット外部ファイル化・本体v3動作 (TDD)', () => {
  it('1. 既存 v2 マップ (shibuya.json 等) を v3 MapProject へ変換し、エディタで開けること', () => {
    const raw = JSON.parse(fs.readFileSync(path.resolve(V2_SHIBUYA_PATH), 'utf8'));
    const v2Raw = raw.topology
      ? raw
      : {
          id: 'shibuya',
          name: '渋谷テストv2',
          description: 'v2->v3変換テスト用トポロジ',
          seed: 101,
          hasCircularTrain: false,
          biomes: raw.spec?.biomes ?? [],
          topology: {
            gridSize: { width: 120, height: 120 },
            tileMeters: 4,
            anchors: [
              { id: 'a1', gridPos: { x: 10, y: 10 }, elevation: 0, hasTrafficLight: false },
              { id: 'a2', gridPos: { x: 60, y: 10 }, elevation: 2, hasTrafficLight: true },
              { id: 'a3', gridPos: { x: 60, y: 60 }, elevation: 1, hasTrafficLight: false },
            ],
            roads: [
              {
                id: 'r1',
                from: 'a1',
                to: 'a2',
                roadProfile: 'R2_4L_MEDIAN',
                medianStyle: 'CURB',
                sidewalkLeft: true,
                sidewalkRight: true,
              },
              {
                id: 'r2',
                from: 'a2',
                to: 'a3',
                roadProfile: 'R1_2L',
                medianStyle: 'NONE',
                sidewalkLeft: true,
                sidewalkRight: true,
              },
            ],
            zones: [
              {
                id: 'z1',
                biome: 'shibuya_scramble',
                baseElevation: 0,
                polygon: [
                  [0, 0],
                  [120, 0],
                  [120, 120],
                  [0, 120],
                ],
              },
            ],
          },
        };
    const v3Project: MapProject = convertV2MapToV3Project(v2Raw);

    expect(v3Project.version).toBe('3.0');
    expect(v3Project.spec.chunksX).toBeGreaterThanOrEqual(2);
    expect(v3Project.spec.chunksY).toBeGreaterThanOrEqual(2);
    expect(v3Project.nodes.length).toBeGreaterThanOrEqual(v2Raw.topology.anchors.length);
    expect(v3Project.edges.length).toBeGreaterThanOrEqual(v2Raw.topology.roads.length);
    expect(v3Project.zoningAreas.length).toBeGreaterThanOrEqual(1);
    // shibuya の高低差 (z=1.5〜3.0) が terrainCells へ反映されていること
    expect(v3Project.terrainCells.some((c) => c.z > 0)).toBe(true);

    // エディタストアでそのまま読み込み・3D簡易プレビュー生成できること
    const restored = MapEditorStore.importJson(JSON.stringify(v3Project));
    const store = new MapEditorStore(restored);
    expect(store.getProject().nodes).toHaveLength(v3Project.nodes.length);
  });

  it.skipIf(!HAS_KENNEY_ZIPS)(
    '2. build:assets が v2 固有 3D プロップ (自販機・信号機・施設等) も有効な GLB ファイルとして出力し manifest 登録すること',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'v3-v2props-'));
      const res = await runBuildAssets({
        roadZipPath: ROAD_ZIP_PATH,
        commercialZipPath: COMMERCIAL_ZIP_PATH,
        outDir: tmpDir,
        cacheFilePath: path.join(tmpDir, 'cache.json'),
      });

      for (const id of ['vending_machine', 'traffic_light_standard', 'paint_shop_gate', 'car_crusher_unit']) {
        const item = res.manifest.items[id];
        expect(item).toBeDefined();
        expect(item?.modelPath).toBe(`models/${id}.glb`);
        const glbPath = path.join(tmpDir, item?.modelPath ?? '');
        expect(fs.existsSync(glbPath)).toBe(true);
        const buf = fs.readFileSync(glbPath);
        const header = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
        expect(header.getUint32(0, true)).toBe(0x46546c67); // 'glTF' magic
      }

      const v2Raw = JSON.parse(fs.readFileSync(path.resolve(V2_SHIBUYA_PATH), 'utf8'));
      const v3Project = convertV2MapToV3Project(v2Raw);
      const issues = runLintMap(v3Project, res.manifest);
      expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    },
  );

  it('3. ソースコード内に静的マップJSON・CSV?raw・ハードコード街灯/自販機3D形状が埋め込まれていないこと', () => {
    const mapDataSrc = fs.readFileSync(path.resolve('src/map/MapData.ts'), 'utf8');
    expect(mapDataSrc).not.toMatch(/from\s+['"]\.\.\/\.\.\/assets\/map\//);

    const gameAppSrc = fs.readFileSync(path.resolve('src/app/GameApp.ts'), 'utf8');
    expect(gameAppSrc).not.toMatch(/assets_manifest\.csv\?raw/);

    const chunkRendererSrc = fs.readFileSync(path.resolve('src/engine/ChunkRenderer.ts'), 'utf8');
    expect(chunkRendererSrc).not.toMatch(/CylinderGeometry\s*\(\s*0\.1/);
  });

  it('4. 本体側が外部 v3 マップ JSON を読み込み、compileV3ProjectToCityMap 経由で WorldState を動作させられること', async () => {
    const v2Raw = JSON.parse(fs.readFileSync(path.resolve(V2_SHIBUYA_PATH), 'utf8'));
    const v3Project = convertV2MapToV3Project(v2Raw);

    const cityMap = compileV3ProjectToCityMap(v3Project, 'shibuya');
    expect(cityMap.id).toBe('shibuya');
    expect(cityMap.width).toBeGreaterThan(0);
    expect(cityMap.height).toBeGreaterThan(0);

    // グローバルなマップキャッシュを書き換えず、変換したマップをこのワールドにだけ渡す
    const world = new WorldState(
      {
        mode: 'points',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
        mapId: 'shibuya',
      },
      { project: v3Project },
    );
    world.addPlayer('p1', 'Tester', true);
    world.step(1 / 60);
    expect(world.players.get('p1')).toBeDefined();

    // 外部 fetch ローダーの関数が存在すること
    expect(typeof loadV3MapProject).toBe('function');
  });

  it('5. assets/map/v3/*.json が id と spec を保持し、ビルドで public/maps/v3/index.json と配置ファイルが生成されること', () => {
    const srcDir = path.resolve('assets/map/v3');
    expect(fs.existsSync(srcDir)).toBe(true);
    const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      const proj = JSON.parse(fs.readFileSync(path.join(srcDir, file), 'utf8'));
      expect(typeof proj.id).toBe('string');
      expect(proj.spec).toBeDefined();
      expect(typeof proj.spec.name).toBe('string');
    }

    const indexPath = path.resolve('public/maps/v3/index.json');
    expect(fs.existsSync(indexPath)).toBe(true);
    const catalog = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    expect(Array.isArray(catalog)).toBe(true);
    expect(catalog.some((m: { id: string }) => m.id === 'shibuya')).toBe(true);
  });

  it('6. ラジオ BGM から .wav が廃止され、assets_src/bgm/*.mp3 を変換した .ogg が public/assets/bgm/ と audioConfig に登録されていること', async () => {
    const bgmDir = path.resolve('public/assets/bgm');
    const wavFiles = fs.existsSync(bgmDir) ? fs.readdirSync(bgmDir).filter((f) => f.endsWith('.wav')) : [];
    expect(wavFiles).toHaveLength(0);

    const expectedOggs = [
      'full_throttle.ogg',
      'keys_to_an_empty_hallway.ogg',
      'midnight_velocity.ogg',
      'no_return_on_this_flight.ogg',
      'warehouse_pressure.ogg',
    ];
    for (const ogg of expectedOggs) {
      expect(fs.existsSync(path.join(bgmDir, ogg))).toBe(true);
    }

    const { AUDIO_ASSET_PATHS, RADIO_STATIONS } = await import('../../src/engine/audioConfig');
    expect(RADIO_STATIONS.some((s) => s.assetKey === 'bgm/full_throttle')).toBe(true);
    expect(RADIO_STATIONS.some((s) => s.assetKey === 'bgm/radio_shibuya_fm')).toBe(false);
    expect(AUDIO_ASSET_PATHS['bgm/full_throttle']).toBe('assets/bgm/full_throttle.ogg');
  });
});
