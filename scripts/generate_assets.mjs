import fs from 'node:fs';
import path from 'node:path';
import {
  bakeUiIconFromSlices,
  composeFourViewSheet,
  createDamagedVariant,
  quantizeCanvas,
  stripOuterOutline,
  viewsToSlices,
  writePng,
} from './lib/sprite_stack_pipeline.mjs';
import { VEHICLE_BLUEPRINTS } from './blueprints/vehicles.mjs';
import {
  buildWalkLegLayers,
  buildWeaponArmLayers,
  CHARACTER_BLUEPRINTS,
  DOWNED_CHARACTER_BLUEPRINTS,
} from './blueprints/characters.mjs';
import { ITEM_BLUEPRINTS, PROP_BLUEPRINTS } from './blueprints/props_items.mjs';
import { generateAllAudioAssets } from './generate_audio_assets.mjs';
import { generateAllTerrainTextures } from './terrain_textures.mjs';
import { generateAllVfxTextures } from './vfx_textures.mjs';

const ROOT = process.cwd();
const SRC_4VIEW_DIR = path.join(ROOT, 'assets_src', '4views');
const OUT_ASSETS_DIR = path.join(ROOT, 'public', 'assets');

const manifestRows = [];
const atlasMeta = {
  palette: 'city64',
  projection: 'topdown_perspective_z_stack',
  squashWorld: 1.0,
  squashUiBake: 0.75,
  assets: {},
};

function addManifest(assetPath, category, sourceName, notes) {
  manifestRows.push({
    asset_path: assetPath,
    category,
    source_name: sourceName,
    source_url: '-',
    author: 'Project Team',
    license_type: 'Original',
    attribution_required: 'false',
    modification_allowed: 'true',
    notes,
  });
}

function processBlueprint(bp, category, outSubDir, bakeUiIcon = false) {
  // 1. 4面図シート (1x4) 保存
  const cellW = Math.max(bp.dims.width, bp.dims.length);
  const cellH = Math.max(bp.dims.length, bp.dims.height);
  const fourViewSheet = composeFourViewSheet(bp.views, cellW, cellH);
  writePng(path.join(SRC_4VIEW_DIR, outSubDir, `${bp.id}_4view.png`), fourViewSheet);

  // 2. 外部アウトライン付き素材の場合は除去 & Visual-Hull スライス変換 (views_to_slices)
  const cleanViews = bp.hasOutline
    ? {
        top: stripOuterOutline(bp.views.top),
        side: stripOuterOutline(bp.views.side),
        front: stripOuterOutline(bp.views.front),
        back: stripOuterOutline(bp.views.back),
      }
    : bp.views;
  const { sheet, sliceW, sliceH, sliceCount } = viewsToSlices(cleanViews, bp.dims);
  const quantizedSheet = quantizeCanvas(sheet);

  const relPath = `assets/${outSubDir}/${bp.id}_slices.png`;
  writePng(path.join(OUT_ASSETS_DIR, outSubDir, `${bp.id}_slices.png`), quantizedSheet);
  addManifest(
    relPath,
    category,
    'Self-made (SpriteCook 4-view + views_to_slices)',
    `${sliceCount} slices ${sliceW}x${sliceH}px outline-stripped`
  );
  atlasMeta.assets[`${outSubDir}/${bp.id}`] = {
    path: relPath,
    category,
    sliceW,
    sliceH,
    sliceCount,
  };

  // 3. UIアイコン用途限定の斜め俯瞰事前ベイク (squash=0.75, spacing=1.0)
  if (bakeUiIcon) {
    const icon = bakeUiIconFromSlices(quantizedSheet, sliceW, sliceH, sliceCount, 32);
    const uiRel = `assets/ui/icon_${bp.id}.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'ui', `icon_${bp.id}.png`), icon);
    addManifest(
      uiRel,
      'ui',
      'Self-made (Baked from Sprite Stack)',
      `32x32px UI icon squash=0.75 spacing=1.0`
    );
  }

  return { sheet: quantizedSheet, sliceW, sliceH, sliceCount };
}

async function main() {
  // 1. 車両アセット (全車種 + 破損差分 + 全車種黒焦げ版)
  for (const v of VEHICLE_BLUEPRINTS) {
    const res = processBlueprint(v, 'vehicle', 'vehicles', true);
    if (v.generateDamaged) {
      const dmg = createDamagedVariant(res.sheet, res.sliceW, res.sliceH, res.sliceCount, 'damaged', 42);
      const dmgRel = `assets/vehicles/${v.id}_damaged_slices.png`;
      writePng(path.join(OUT_ASSETS_DIR, 'vehicles', `${v.id}_damaged_slices.png`), dmg);
      addManifest(dmgRel, 'vehicle', 'Self-made (Procedural Damage)', `${res.sliceCount} slices ${res.sliceW}x${res.sliceH}px damaged`);
    }

    const burn = createDamagedVariant(res.sheet, res.sliceW, res.sliceH, res.sliceCount, 'burned', 99);
    const burnRel = `assets/vehicles/${v.id}_burned_slices.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'vehicles', `${v.id}_burned_slices.png`), burn);
    addManifest(burnRel, 'vehicle', 'Self-made (Procedural Burned)', `${res.sliceCount} slices ${res.sliceW}x${res.sliceH}px burned`);
  }

  // 2. 人物アセット (軽量8層スタック素体 + 倒れ状態4層スタック + 歩行脚部差分 + 武器腕部差分)
  for (const ch of CHARACTER_BLUEPRINTS) {
    processBlueprint(ch, 'character', 'characters', false);
  }
  for (const dch of DOWNED_CHARACTER_BLUEPRINTS) {
    processBlueprint(dch, 'character', 'characters', false);
  }
  for (const walk of buildWalkLegLayers()) {
    const rel = `assets/characters/${walk.id}_slices.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'characters', `${walk.id}_slices.png`), walk.sheet);
    addManifest(rel, 'character', 'Self-made (Part Stack Leg)', `${walk.sliceCount} slices ${walk.sliceW}x${walk.sliceH}px`);
    atlasMeta.assets[`characters/${walk.id}`] = {
      path: rel,
      category: 'character_part',
      sliceW: walk.sliceW,
      sliceH: walk.sliceH,
      sliceCount: walk.sliceCount,
    };
  }
  for (const wpn of buildWeaponArmLayers()) {
    const rel = `assets/characters/${wpn.id}_slices.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'characters', `${wpn.id}_slices.png`), wpn.sheet);
    addManifest(rel, 'character', 'Self-made (Part Stack Arm/Weapon)', `${wpn.sliceCount} slices ${wpn.sliceW}x${wpn.sliceH}px`);
    atlasMeta.assets[`characters/${wpn.id}`] = {
      path: rel,
      category: 'character_part',
      sliceW: wpn.sliceW,
      sliceH: wpn.sliceH,
      sliceCount: wpn.sliceCount,
    };
  }

  // 3. 静的プロップ (静的 InstancedMesh 用スライスシート)
  for (const prop of PROP_BLUEPRINTS) {
    processBlueprint(prop, 'prop', 'props', false);
  }

  // 4. ピックアップアイテム (回転浮遊スタック + UI アイコン事前ベイク)
  for (const item of ITEM_BLUEPRINTS) {
    processBlueprint(item, 'item', 'items', true);
  }

  // 4.5. 効果音 (SE) & BGM・カーラジオ音声アセット生成 (LUFS 正規化 + MusMus OGG 取得)
  const audioRows = await generateAllAudioAssets(OUT_ASSETS_DIR);
  for (const row of audioRows) {
    manifestRows.push(row);
  }

  // 4.6. 道路・交差点・地形テクスチャ生成
  const terrainRows = generateAllTerrainTextures(OUT_ASSETS_DIR);
  for (const row of terrainRows) {
    manifestRows.push(row);
  }

  // 4.7. 戦闘 VFX テクスチャアトラス生成
  const vfxRows = generateAllVfxTextures(OUT_ASSETS_DIR);
  for (const row of vfxRows) {
    manifestRows.push(row);
  }

  // 5. メタデータ JSON & ライセンス台帳 CSV & クレジット JSON 出力
  fs.mkdirSync(OUT_ASSETS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_ASSETS_DIR, 'assets_atlas_meta.json'),
    JSON.stringify(atlasMeta, null, 2) + '\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(OUT_ASSETS_DIR, 'credits.json'),
    JSON.stringify(
      manifestRows.map((r) => ({
        assetPath: r.asset_path,
        category: r.category,
        sourceName: r.source_name,
        sourceUrl: r.source_url,
        author: r.author,
        licenseType: r.license_type,
        attributionRequired: r.attribution_required === 'true',
        notes: r.notes,
      })),
      null,
      2
    ) + '\n',
    'utf-8'
  );

  const csvHeader = 'asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes';
  const csvLines = manifestRows.map((r) =>
    [
      r.asset_path,
      r.category,
      r.source_name,
      r.source_url,
      r.author,
      r.license_type,
      r.attribution_required,
      r.modification_allowed,
      r.notes,
    ].join(',')
  );
  fs.writeFileSync(
    path.join(ROOT, 'assets_manifest.csv'),
    [csvHeader, ...csvLines].join('\n') + '\n',
    'utf-8'
  );

  console.log(`Generated ${manifestRows.length} assets, 4-view sheets, atlas metadata, and assets_manifest.csv.`);
}

main();
