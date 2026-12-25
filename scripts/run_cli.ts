import fs from 'node:fs';
import path from 'node:path';
import { projectGeoPoint } from '../src/domain/geo/geoProjection';
import { pointsBounds } from '../src/domain/math/bounds';
import type { PlateauBuilding } from '../src/domain/plateau/plateauZoning';
import { readBuildings, readTerrainPoints } from './area/citygml';
import { type AreaConfig, createAreaFrame, importArea, totalRoadLength } from './area/importArea';
import type { AssetManifest, MapProject } from '../src/domain/schema/mapSchema';
import {
  type DemInputData,
  type ImportMapOptions,
  type OverpassOsmInput,
  convertV2MapToV3Project,
  runBuildAssets,
  runBuildMap,
  runImportMap,
  runLintMap,
} from './cli_pipeline';

function parseImportMapArgs(argv: string[], root: string): {
  osmPath: string;
  demPath?: string;
  outPath: string;
  mapId: string;
  clipToKannana: boolean;
  elevationScale: number;
  elevationStep?: number;
  mergePath?: string;
} {
  let osmPath = '';
  let demPath: string | undefined;
  let outPath: string | undefined;
  let mapId = 'imported_map';
  let clipToKannana = true;
  let elevationScale = 1.0;
  let elevationStep: number | undefined;
  let mergePath: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dem' && argv[i + 1]) {
      demPath = argv[++i];
    } else if (arg === '--out' && argv[i + 1]) {
      outPath = argv[++i];
    } else if (arg === '--id' && argv[i + 1]) {
      mapId = argv[++i];
    } else if (arg === '--merge' && argv[i + 1]) {
      mergePath = argv[++i];
    } else if (arg === '--elevation-scale' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed)) elevationScale = parsed;
    } else if (arg === '--elevation-step' && argv[i + 1]) {
      const parsed = Number.parseFloat(argv[++i]);
      if (Number.isFinite(parsed) && parsed > 0) elevationStep = parsed;
    } else if (arg === '--no-clip') {
      clipToKannana = false;
    } else if (!arg.startsWith('--') && !osmPath) {
      osmPath = arg;
    }
  }

  if (!osmPath) {
    throw new Error(
      'Usage: import:map <osm-json-path> [--dem <dem-json-path>] [--id <map-id>] [--out <out-json-path>] [--no-clip] [--elevation-scale <n>] [--elevation-step <n>] [--merge <project-json>]',
    );
  }

  return {
    osmPath,
    demPath,
    outPath: outPath ? path.resolve(outPath) : path.join(root, 'assets', 'map', 'v3', `${mapId}.json`),
    mapId,
    clipToKannana,
    elevationScale,
    elevationStep,
    mergePath,
  };
}

/** ファイルを文字列の断片として順に読む */
function readTextChunks(file: string): AsyncIterable<string> {
  return fs.createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 22 });
}

/** 対象範囲の建物を全ファイルから読み、ワールド座標へ投影する */
async function loadAreaBuildings(config: AreaConfig, root: string): Promise<PlateauBuilding[]> {
  const frame = createAreaFrame(config);
  const found = new Map<string, PlateauBuilding>();
  await Promise.all(
    config.inputs.buildings.map(async (file) => {
      for await (const b of readBuildings(readTextChunks(path.join(root, file)))) {
        const footprint = b.ring.map(([lat, lon]) => projectGeoPoint(frame.geo, frame.rect, lat, lon));
        const box = pointsBounds(footprint);
        if (box.maxX < 0 || box.maxY < 0 || box.minX > frame.world.maxX || box.minY > frame.world.maxY) continue;
        found.set(b.id, { footprint, height: b.height, storeys: b.storeys, usage: b.usage });
      }
    }),
  );
  return [...found.values()];
}

/** 設定ファイルから地域マップを作り、assets/map/v3 へ書き出す */
async function runImportAreaCommand(configPath: string | undefined, root: string): Promise<void> {
  if (!configPath) throw new Error('Usage: import:area <assets/map/areas/ID.json>');
  const config = JSON.parse(fs.readFileSync(path.resolve(configPath), 'utf8')) as AreaConfig;
  const mapsDir = path.join(root, 'assets', 'map', 'v3');
  const source = JSON.parse(fs.readFileSync(path.join(mapsDir, `${config.biomesFrom}.json`), 'utf8')) as MapProject;
  const buildings = await loadAreaBuildings(config, root);
  const { project, report } = await importArea({
    config,
    osm: JSON.parse(fs.readFileSync(path.join(root, config.inputs.osm), 'utf8')) as OverpassOsmInput,
    buildings,
    terrainPoints: readTerrainPoints(readTextChunks(path.join(root, config.inputs.terrain))),
    biomes: source.spec.biomes,
  });
  const out = path.join(mapsDir, `${config.id}.json`);
  fs.writeFileSync(out, `${JSON.stringify(project, null, 2)}\n`, 'utf8');
  console.log(`[import:area] ${path.relative(root, out)} nodes=${project.nodes.length}, edges=${project.edges.length}, roads=${Math.round(totalRoadLength(project))}m, zones=${project.zoningAreas.length}`);
  console.log(`[import:area] ${JSON.stringify(report)}`);
}

async function main(): Promise<void> {
  const command = process.argv[2];
  const root = process.cwd();
  const outAssetsDir = path.join(root, 'public', 'assets', 'v3');
  const cacheFile = path.join(root, '.cache', 'v3_assets_cache.json');
  const projectFile = path.join(root, 'assets', 'map', 'v3_project.json');
  const outMapDir = path.join(root, 'public', 'maps', 'v3');

  if (command === 'build:assets') {
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    const res = await runBuildAssets({
      roadZipPath: path.join(root, 'assets_src', 'kenney_city-kit-roads.zip'),
      commercialZipPath: path.join(root, 'assets_src', 'kenney_city-kit-commercial_2.1.zip'),
      outDir: outAssetsDir,
      cacheFilePath: cacheFile,
    });
    console.log(
      `[build:assets] total=${Object.keys(res.manifest.items).length}, processed=${res.processedCount}, skipped=${res.skippedCount}`,
    );
    return;
  }

  if (command === 'import:area') {
    await runImportAreaCommand(process.argv[3], root);
    return;
  }

  if (command === 'lint:map') {
    const target = process.argv[3] ? path.resolve(process.argv[3]) : projectFile;
    const project = JSON.parse(fs.readFileSync(target, 'utf8')) as MapProject;
    const manifest = JSON.parse(
      fs.readFileSync(path.join(outAssetsDir, 'asset-manifest.json'), 'utf8'),
    ) as AssetManifest;
    const issues = runLintMap(project, manifest);
    console.log(`[lint:map] issues=${issues.length}`);
    for (const issue of issues) {
      console.log(`  [${issue.severity}] ${issue.code} (${issue.x}, ${issue.y}): ${issue.message}`);
    }
    if (issues.some((i) => i.severity === 'error')) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'build:map') {
    const project = JSON.parse(fs.readFileSync(projectFile, 'utf8')) as MapProject;
    const manifest = JSON.parse(
      fs.readFileSync(path.join(outAssetsDir, 'asset-manifest.json'), 'utf8'),
    ) as AssetManifest;
    const built = runBuildMap(project, manifest);
    fs.mkdirSync(path.join(outMapDir, 'regions'), { recursive: true });
    fs.writeFileSync(path.join(outMapDir, 'world-meta.json'), built.worldMetaJson, 'utf8');
    fs.writeFileSync(path.join(outMapDir, 'global-graph.bin'), built.globalGraphBin);
    fs.writeFileSync(path.join(outMapDir, 'chunk-summaries.bin'), built.chunkSummariesBin);
    for (const [key, bytes] of Object.entries(built.regions)) {
      fs.writeFileSync(path.join(outMapDir, 'regions', `${key}.bin`), bytes);
    }
    console.log(`[build:map] regions=${Object.keys(built.regions).length} written to ${outMapDir}`);
    return;
  }

  if (command === 'import:map') {
    const parsed = parseImportMapArgs(process.argv.slice(3), root);
    const osmInput = JSON.parse(fs.readFileSync(path.resolve(parsed.osmPath), 'utf8')) as ImportMapOptions['osmInput'];
    const demInput = parsed.demPath
      ? (JSON.parse(fs.readFileSync(path.resolve(parsed.demPath), 'utf8')) as DemInputData)
      : undefined;
    const existingProject = parsed.mergePath
      ? (JSON.parse(fs.readFileSync(path.resolve(parsed.mergePath), 'utf8')) as MapProject)
      : undefined;

    const project = runImportMap({
      osmInput,
      demInput,
      existingProject,
      clipToKannana: parsed.clipToKannana,
      mapId: parsed.mapId,
      elevationScale: parsed.elevationScale,
      elevationStep: parsed.elevationStep,
    });
    fs.mkdirSync(path.dirname(parsed.outPath), { recursive: true });
    fs.writeFileSync(parsed.outPath, JSON.stringify(project, null, 2), 'utf8');
    console.log(
      `[import:map] id=${project.id ?? parsed.mapId}, nodes=${project.nodes.length}, edges=${project.edges.length}, terrainCells=${project.terrainCells.length} -> ${path.relative(root, parsed.outPath)}`,
    );
    return;
  }

  if (command === 'convert:v2') {
    const v2Dir = path.join(root, 'assets', 'map');
    const v3Dir = path.join(root, 'public', 'maps', 'v3');
    fs.mkdirSync(v3Dir, { recursive: true });
    const files = fs.readdirSync(v2Dir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const v2Raw = JSON.parse(fs.readFileSync(path.join(v2Dir, file), 'utf8')) as { topology?: unknown };
      if (!v2Raw.topology) continue;
      const v3Project = convertV2MapToV3Project(v2Raw as Parameters<typeof convertV2MapToV3Project>[0]);
      const outPath = path.join(v3Dir, file);
      fs.writeFileSync(outPath, JSON.stringify(v3Project, null, 2), 'utf8');
      console.log(`[convert:v2] ${file} -> ${path.relative(root, outPath)} (${v3Project.spec.chunksX}x${v3Project.spec.chunksY} chunks)`);
    }
    return;
  }

  throw new Error(`Unknown command: ${command ?? '(none)'}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
