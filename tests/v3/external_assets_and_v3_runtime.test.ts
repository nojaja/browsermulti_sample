import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runBuildAssets, runLintMap } from '../../scripts/cli_pipeline';
import { WorldState } from '../../src/game-app/game/WorldState';
import { compileV3ProjectToCityMap, loadV3MapProject } from '../../src/map/V3RuntimeBridge';
import { checkWiring, readGameAppSource } from '../helpers/gameAppSource';
import { readTestMapProject } from '../helpers/testMaps';

const ROAD_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-roads.zip');
const COMMERCIAL_ZIP_PATH = path.resolve('assets_src/kenney_city-kit-commercial_2.1.zip');
const HAS_KENNEY_ZIPS = fs.existsSync(ROAD_ZIP_PATH) && fs.existsSync(COMMERCIAL_ZIP_PATH);

describe('アセット外部ファイル化・本体v3動作 (TDD)', () => {
  it.skipIf(!HAS_KENNEY_ZIPS)(
    '1. build:assets が v2 固有 3D プロップ (自販機・信号機・施設等) も有効な GLB ファイルとして出力し manifest 登録すること',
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

      const issues = runLintMap(readTestMapProject('shibuya'), res.manifest);
      expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    },
  );

  it('2. ソースコード内に静的マップJSON・CSV?raw・ハードコード街灯/自販機3D形状が埋め込まれていないこと', () => {
    const mapDataSrc = fs.readFileSync(path.resolve('src/map/MapData.ts'), 'utf8');
    expect(mapDataSrc).not.toMatch(/from\s+['"]\.\.\/\.\.\/assets\/map\//);

    const gameAppSrc = readGameAppSource();
    checkWiring(gameAppSrc, /assets_manifest\.csv\?raw/, false);

    const chunkRendererSrc = fs.readFileSync(path.resolve('src/game-app/engine/world/ChunkRenderer.ts'), 'utf8');
    expect(chunkRendererSrc).not.toMatch(/CylinderGeometry\s*\(\s*0\.1/);
  });

  it('3. 本体側が外部 v3 マップ JSON を読み込み、compileV3ProjectToCityMap 経由で WorldState を動作させられること', async () => {
    const v3Project = readTestMapProject('shibuya');

    const cityMap = compileV3ProjectToCityMap(v3Project, 'shibuya');
    expect(cityMap.id).toBe('shibuya');
    expect(cityMap.width).toBeGreaterThan(0);
    expect(cityMap.height).toBeGreaterThan(0);

    // グローバルなマップキャッシュを書き換えず、読み込んだマップをこのワールドにだけ渡す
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

  it('4. assets/map/v3/*.json が id と spec を保持し、ビルドで public/maps/v4/index.json と .tar.gz が生成されること', () => {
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

    const indexPath = path.resolve('public/maps/v4/index.json');
    expect(fs.existsSync(indexPath)).toBe(true);
    const catalog = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    expect(Array.isArray(catalog)).toBe(true);
    expect(catalog.some((m: { id: string }) => m.id === 'shibuya')).toBe(true);
    expect(fs.existsSync(path.resolve('public/maps/v4/shibuya.tar.gz'))).toBe(true);
  });
});
