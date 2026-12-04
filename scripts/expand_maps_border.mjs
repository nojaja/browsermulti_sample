import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const MAPS_DIR = path.join(ROOT, 'assets', 'map', 'v3');
const CHUNK_METERS = 200;
const CELLS_PER_CHUNK = 8;
const BLOCKS_PER_CHUNK = 20;

/**
 * マッププロジェクトを外周1チャンク (chunksX+2, chunksY+2) へ拡張する。
 * 既に spec.hasBorderPadding === true の場合はそのまま返す。
 */
export function expandMapProjectBorder(project) {
  if (project.spec?.hasBorderPadding) {
    return project;
  }
  const oldCx = project.spec.chunksX;
  const oldCy = project.spec.chunksY;
  const newCx = oldCx + 2;
  const newCy = oldCy + 2;
  const offset = CHUNK_METERS;

  const nodes = (project.nodes ?? []).map((n) => ({
    ...n,
    x: n.x + offset,
    y: n.y + offset,
  }));

  const edges = (project.edges ?? []).map((e) => ({
    ...e,
    controlPoints: (e.controlPoints ?? []).map(([px, py]) => [px + offset, py + offset]),
  }));

  const zoningAreas = (project.zoningAreas ?? []).map((z) => ({
    ...z,
    polygon: (z.polygon ?? []).map(([px, py]) => [px + offset, py + offset]),
  }));

  const objects = (project.objects ?? []).map((o) => ({
    ...o,
    x: o.x + offset,
    y: o.y + offset,
  }));

  const manualStamps = project.manualStamps
    ? project.manualStamps.map((s) => ({
        ...s,
        x: s.x + offset,
        y: s.y + offset,
      }))
    : undefined;

  const oldChunkBiomes = project.chunkBiomes ?? {};
  const chunkBiomes = {};
  for (const [key, val] of Object.entries(oldChunkBiomes)) {
    const [cxStr, cyStr] = key.split(',');
    const ncx = Number(cxStr) + 1;
    const ncy = Number(cyStr) + 1;
    chunkBiomes[`${ncx},${ncy}`] = val;
  }

  let tileRoles = project.tileRoles;
  if (tileRoles) {
    const shiftedRoles = {};
    for (const [key, val] of Object.entries(tileRoles)) {
      const [bxStr, byStr] = key.split(',');
      shiftedRoles[`${Number(bxStr) + BLOCKS_PER_CHUNK},${Number(byStr) + BLOCKS_PER_CHUNK}`] = val;
    }
    tileRoles = shiftedRoles;
  }

  const oldCols = oldCx * CELLS_PER_CHUNK;
  const oldRows = oldCy * CELLS_PER_CHUNK;
  const newCols = newCx * CELLS_PER_CHUNK;
  const newRows = newCy * CELLS_PER_CHUNK;
  const oldCells = project.terrainCells ?? [];
  const terrainCells = [];
  for (let ry = 0; ry < newRows; ry++) {
    for (let rx = 0; rx < newCols; rx++) {
      const srcX = Math.max(0, Math.min(oldCols - 1, rx - CELLS_PER_CHUNK));
      const srcY = Math.max(0, Math.min(oldRows - 1, ry - CELLS_PER_CHUNK));
      const src = oldCells[srcY * oldCols + srcX] ?? { z: 0, slopeEast: true, slopeSouth: true };
      terrainCells.push({ ...src });
    }
  }

  const next = {
    ...project,
    spec: {
      ...project.spec,
      chunksX: newCx,
      chunksY: newCy,
      hasBorderPadding: true,
    },
    nodes,
    edges,
    zoningAreas,
    objects,
    chunkBiomes,
    terrainCells,
  };
  if (manualStamps !== undefined) next.manualStamps = manualStamps;
  if (tileRoles !== undefined) next.tileRoles = tileRoles;
  if (next.precomputed) {
    delete next.precomputed;
  }
  return next;
}

function main() {
  const files = fs.readdirSync(MAPS_DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
  let expandedCount = 0;
  for (const file of files) {
    const filePath = path.join(MAPS_DIR, file);
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);
    if (data.spec?.hasBorderPadding) {
      console.log(`[expand_maps_border] skipped (already expanded): ${file}`);
      continue;
    }
    const expanded = expandMapProjectBorder(data);
    fs.writeFileSync(filePath, JSON.stringify(expanded, null, 2) + '\n', 'utf8');
    expandedCount++;
    console.log(
      `[expand_maps_border] expanded ${file}: ${data.spec.chunksX}x${data.spec.chunksY} -> ${expanded.spec.chunksX}x${expanded.spec.chunksY}`,
    );
  }
  console.log(`[expand_maps_border] done (${expandedCount} files updated)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
