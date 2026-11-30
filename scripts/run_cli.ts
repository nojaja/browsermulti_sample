import fs from 'node:fs';
import path from 'node:path';
import type { AssetManifest, MapProject } from '../domain/schema/mapSchema';
import { runBuildAssets, runBuildMap, runImportMap, runLintMap } from './cli_pipeline';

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

  if (command === 'lint:map') {
    const project = JSON.parse(fs.readFileSync(projectFile, 'utf8')) as MapProject;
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
    const osmPath = process.argv[3];
    if (!osmPath) {
      throw new Error('Usage: import:map <osm-json-path>');
    }
    const osmInput = JSON.parse(fs.readFileSync(path.resolve(osmPath), 'utf8'));
    const project = runImportMap({ osmInput });
    fs.mkdirSync(path.dirname(projectFile), { recursive: true });
    fs.writeFileSync(projectFile, JSON.stringify(project, null, 2), 'utf8');
    console.log(`[import:map] written to ${projectFile}`);
    return;
  }

  throw new Error(`Unknown command: ${command ?? '(none)'}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
