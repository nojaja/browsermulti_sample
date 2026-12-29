import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'fflate';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_V3_MAPS_DIR = path.join(ROOT, 'assets', 'map', 'v3');
const OUT_V4_MAPS_DIR = path.join(ROOT, 'public', 'maps', 'v4');

const CHUNK_METERS = 200;
const TERRAIN_CELLS_PER_CHUNK = 8;
const BLOCKS_PER_CHUNK = 20;
const TAR_BLOCK_SIZE = 512;
const textEncoder = new TextEncoder();

function clampChunkCoord(val, maxChunks) {
  if (val < 0) return 0;
  if (val >= maxChunks) return Math.max(0, maxChunks - 1);
  return val;
}

function splitProjectToV4(project, id, updatedAt) {
  const chunksX = Math.max(1, project.spec.chunksX);
  const chunksY = Math.max(1, project.spec.chunksY);
  const chunkMap = new Map();

  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      chunkMap.set(`${cx}_${cy}`, {
        cx,
        cy,
        biome: project.chunkBiomes?.[`${cx},${cy}`],
        terrainCells: [],
        tileRoles: {},
        objects: [],
      });
    }
  }

  const gridW = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const terrainCells = project.terrainCells ?? [];
  for (let i = 0; i < terrainCells.length; i++) {
    const gx = i % gridW;
    const gy = Math.floor(i / gridW);
    const cx = clampChunkCoord(Math.floor(gx / TERRAIN_CELLS_PER_CHUNK), chunksX);
    const cy = clampChunkCoord(Math.floor(gy / TERRAIN_CELLS_PER_CHUNK), chunksY);
    chunkMap.get(`${cx}_${cy}`)?.terrainCells.push(terrainCells[i]);
  }

  if (project.tileRoles) {
    for (const [key, role] of Object.entries(project.tileRoles)) {
      const [bxStr, byStr] = key.split(',');
      const cx = clampChunkCoord(Math.floor(Number(bxStr) / BLOCKS_PER_CHUNK), chunksX);
      const cy = clampChunkCoord(Math.floor(Number(byStr) / BLOCKS_PER_CHUNK), chunksY);
      const chunk = chunkMap.get(`${cx}_${cy}`);
      if (chunk) chunk.tileRoles[key] = role;
    }
  }

  for (const obj of project.objects ?? []) {
    const cx = clampChunkCoord(Math.floor(obj.x / CHUNK_METERS), chunksX);
    const cy = clampChunkCoord(Math.floor(obj.y / CHUNK_METERS), chunksY);
    chunkMap.get(`${cx}_${cy}`)?.objects.push(obj);
  }

  const chunks = Array.from(chunkMap.values());
  const metaBody = {
    version: '4.0',
    id,
    spec: { ...project.spec, id },
    nodes: project.nodes ?? [],
    edges: project.edges ?? [],
    zoningAreas: project.zoningAreas ?? [],
    chunkBiomes: project.chunkBiomes,
    precomputed: project.precomputed,
    ...(project.tutorial ? { tutorial: project.tutorial } : {}),
  };
  const hasher = createHash('sha256');
  hasher.update(JSON.stringify(metaBody));
  for (const chunk of chunks) {
    hasher.update(JSON.stringify(chunk));
  }
  const hash = hasher.digest('hex').slice(0, 16);

  const meta = {
    ...metaBody,
    updatedAt,
    hash,
  };

  return { meta, chunks, hash };
}

function writeAscii(buf, offset, length, value) {
  const bytes = textEncoder.encode(value);
  buf.set(bytes.subarray(0, Math.min(bytes.length, length)), offset);
}

function writeOctal(buf, offset, length, value) {
  const str = value.toString(8).padStart(length - 1, '0');
  writeAscii(buf, offset, length - 1, str);
  buf[offset + length - 1] = 0;
}

function packTar(entries) {
  const align = (n) => Math.ceil(n / TAR_BLOCK_SIZE) * TAR_BLOCK_SIZE;
  let totalSize = TAR_BLOCK_SIZE * 2;
  for (const e of entries) {
    totalSize += TAR_BLOCK_SIZE + align(e.data.byteLength);
  }
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const e of entries) {
    const header = new Uint8Array(TAR_BLOCK_SIZE);
    const nameBytes = textEncoder.encode(e.name);
    header.set(nameBytes, 0);
    writeOctal(header, 100, 8, 0o644);
    writeOctal(header, 108, 8, 0);
    writeOctal(header, 116, 8, 0);
    writeOctal(header, 124, 12, e.data.byteLength);
    writeOctal(header, 136, 12, 0);
    header.fill(0x20, 148, 156);
    header[156] = 0x30;
    writeAscii(header, 257, 6, 'ustar\0');
    writeAscii(header, 263, 2, '00');
    let checksum = 0;
    for (let i = 0; i < TAR_BLOCK_SIZE; i++) checksum += header[i];
    writeAscii(header, 148, 6, checksum.toString(8).padStart(6, '0'));
    header[154] = 0;
    header[155] = 0x20;

    out.set(header, cursor);
    cursor += TAR_BLOCK_SIZE;
    out.set(e.data, cursor);
    cursor += align(e.data.byteLength);
  }
  return out;
}

export function buildV4MapCatalog() {
  if (!fs.existsSync(SRC_V3_MAPS_DIR)) {
    throw new Error(`assets/map/v3 directory not found: ${SRC_V3_MAPS_DIR}`);
  }
  fs.mkdirSync(OUT_V4_MAPS_DIR, { recursive: true });

  const files = fs
    .readdirSync(SRC_V3_MAPS_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .sort();

  const catalog = [];
  for (const file of files) {
    const srcPath = path.join(SRC_V3_MAPS_DIR, file);
    const raw = fs.readFileSync(srcPath, 'utf8');
    const data = JSON.parse(raw);
    const id = data.spec?.id ?? data.id ?? path.basename(file, '.json');
    const spec = data.spec;
    if (!spec || typeof spec.chunksX !== 'number' || typeof spec.chunksY !== 'number') {
      throw new Error(`Invalid map spec in ${file}: spec.chunksX and spec.chunksY are required`);
    }

    const updatedAt = Math.floor(fs.statSync(srcPath).mtimeMs);
    const { meta, chunks, hash } = splitProjectToV4(data, id, updatedAt);
    const entries = [
      { name: 'meta.json', data: textEncoder.encode(JSON.stringify(meta)) },
      ...chunks.map((chunk) => ({
        name: `chunks/${chunk.cx}_${chunk.cy}.json`,
        data: textEncoder.encode(JSON.stringify(chunk)),
      })),
    ];
    const tarGz = gzipSync(packTar(entries), { level: 6 });
    const outFile = `${id}.tar.gz`;
    fs.writeFileSync(path.join(OUT_V4_MAPS_DIR, outFile), tarGz);

    catalog.push({
      id,
      name: spec.name,
      description: spec.description,
      chunksX: spec.chunksX,
      chunksY: spec.chunksY,
      seed: spec.seed,
      hasCircularTrain: Boolean(spec.hasCircularTrain),
      biomes: spec.biomes ?? [],
      file: outFile,
      hash,
      updatedAt,
    });
  }

  fs.writeFileSync(path.join(OUT_V4_MAPS_DIR, 'index.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  console.log(`[build:v4-maps] packaged ${files.length} maps as tar.gz into public/maps/v4/`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildV4MapCatalog();
}
