import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const OUT_MAP_DIR = path.join(ROOT, 'assets', 'map');
const TMP_BUNDLE = path.join(ROOT, '.tmp_map_builder.mjs');

async function main() {
  fs.mkdirSync(OUT_MAP_DIR, { recursive: true });

  // TypeScript のマップ生成パイプラインをバンドルして実行
  const entryCode = `
    export { MAPS } from './src/map/MapSpecs';
    export { generateDefaultTopology } from './src/map/MapTopology';
    export { compileCityMap } from './src/map/MapCompiler';
    export { lintCityMap } from './src/map/MapLinter';
  `;

  await esbuild.build({
    stdin: {
      contents: entryCode,
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: TMP_BUNDLE,
    logLevel: 'silent',
  });

  try {
    const mod = await import(pathToFileURL(TMP_BUNDLE).href + `?t=${Date.now()}`);
    const { MAPS, generateDefaultTopology, compileCityMap, lintCityMap } = mod;

    let hasError = false;
    for (const spec of MAPS) {
      const topology = generateDefaultTopology(spec.id);
      const blockOverrides = { blocks: {} };
      const manualPatches = { patches: [] };

      const compiled = compileCityMap(topology, blockOverrides, manualPatches, spec.id);
      const lint = lintCityMap(compiled);

      if (!lint.ok) {
        console.error(`[map:build] LINT FAILED for ${spec.id}:`, lint);
        hasError = true;
      }

      const outData = {
        id: spec.id,
        version: topology.version,
        spec,
        topology,
        blockOverrides,
        manualPatches,
      };
      const outPath = path.join(OUT_MAP_DIR, `${spec.id}.json`);
      fs.writeFileSync(outPath, JSON.stringify(outData, null, 2), 'utf8');
      console.log(
        `[map:build] generated ${path.relative(ROOT, outPath)} (${spec.width}x${spec.height}, blocks=${compiled.blocks.length}, drivable=${(lint.drivableRatio * 100).toFixed(1)}%)`
      );
    }

    if (hasError) {
      process.exitCode = 1;
    }
  } finally {
    if (fs.existsSync(TMP_BUNDLE)) {
      fs.unlinkSync(TMP_BUNDLE);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
