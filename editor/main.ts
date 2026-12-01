import * as THREE from 'three';
import { buildRoadNetworkGeometry, isWorldPointBlockedByGraph, placeChunkBlocks, resolveWorldObjects } from '../domain/index';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { mountPreviewCameraModeSelect } from '../src/ui/PreviewCameraModeSelect';
import {
  type AssetManifest,
  type BlueprintSlot,
  CHUNK_METERS,
  type EdgeElevationMode,
  type MapObjectKind,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import {
  describeAssetItem,
  EDGE_KIND_COLORS,
  type EdgeKind,
  EditorLayerController,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  elevationToGrayscaleCss,
  fromSchemaEdgeKind,
  OBJECT_KIND_META,
  TILE_ROLE_COLORS,
  type TileBrushMode,
  type TileRole,
} from './EditorLayerController';
import { createEditorPreviewCameraRig, renderEditorPreviewCamera } from './EditorPreviewCamera';
import { MapEditorStore } from './MapEditorStore';

const CHANNEL_NAME = 'map-preview-channel';

const PROFILE_PX_WIDTH: Record<RoadProfileId, number> = {
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

function createInitialSampleProject(): MapProject {
  const chunksX = 6;
  const chunksY = 6;
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    seed: 2026,
    chunksX,
    chunksY,
    nodes: [
      { id: 'shibuya_c', x: 500, y: 500, z: 0, hasTrafficLight: true },
      { id: 'aoyama_e', x: 750, y: 500, z: 0, hasTrafficLight: true },
      { id: 'harajuku_n', x: 500, y: 260, z: 0, hasTrafficLight: true },
      { id: 'ebisu_s', x: 500, y: 740, z: 0, hasTrafficLight: false },
    ],
    edges: [
      {
        id: 'r246_1',
        kind: 'road',
        from: 'shibuya_c',
        to: 'aoyama_e',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R4_6L_MED',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S3_COMMERCIAL',
        sidewalkRight: 'S3_COMMERCIAL',
      },
      {
        id: 'meiji_n',
        kind: 'road',
        from: 'shibuya_c',
        to: 'harajuku_n',
        geometryType: 'spline',
        controlPoints: [[530, 380]],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S2_BOULEVARD',
        sidewalkRight: 'S2_BOULEVARD',
      },
      {
        id: 'meiji_s',
        kind: 'road',
        from: 'shibuya_c',
        to: 'ebisu_s',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [
      {
        id: 'zone_shibuya',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'dense_alley',
        heightMultiplier: 1.5,
        density: 0.9,
        seed: 101,
        polygon: [
          [320, 320],
          [820, 320],
          [820, 820],
          [320, 820],
        ],
      },
    ],
    terrainCells: Array.from({ length: cols * rows }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    manualStamps: [
      { id: 'st_init_1', x: 560, y: 440, z: 0, rotationRad: 0, assetId: 'building-skyscraper-a' },
      { id: 'st_init_2', x: 610, y: 440, z: 0, rotationRad: 0, assetId: 'building-a' },
      { id: 'st_init_3', x: 560, y: 560, z: 0, rotationRad: Math.PI / 2, assetId: 'building-b' },
    ],
  };
}

async function loadAssetManifest(): Promise<AssetManifest> {
  const res = await fetch('./assets/v3/asset-manifest.json');
  if (!res.ok) {
    throw new Error(`asset-manifest.json の読込に失敗しました (HTTP ${res.status})`);
  }
  return (await res.json()) as AssetManifest;
}

async function bootEditor(): Promise<void> {
  const statusInfo = document.getElementById('status-info')!;
  const statusCoords = document.getElementById('status-coords')!;
  const canvas2d = document.getElementById('canvas-2d') as HTMLCanvasElement;
  const container3d = document.getElementById('canvas-3d') as HTMLDivElement;
  const assetSelect = document.getElementById('asset-select') as HTMLSelectElement;
  const assetInfo = document.getElementById('asset-info')!;
  const linterList = document.getElementById('linter-list')!;
  const selectionDetail = document.getElementById('selection-detail')!;
  const layerBar = document.getElementById('layer-bar')!;
  const leftPanel = document.getElementById('left-panel')!;
  const rightPanel = document.getElementById('right-panel')!;
  const mapSizeXInput = document.getElementById('map-size-x') as HTMLInputElement;
  const mapSizeYInput = document.getElementById('map-size-y') as HTMLInputElement;
  const btnResizeMap = document.getElementById('btn-resize-map') as HTMLButtonElement;
  const btnElevPolarity = document.getElementById('btn-elev-polarity') as HTMLButtonElement;

  const manifest = await loadAssetManifest();
  const store = new MapEditorStore(createInitialSampleProject());
  const layerCtrl = new EditorLayerController(store);

  const assetIds = Object.keys(manifest.items).sort();
  for (const id of assetIds) {
    const item = manifest.items[id];
    const desc = describeAssetItem(item);
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = desc.label;
    assetSelect.appendChild(opt);
  }
  if (manifest.items['building-a']) {
    assetSelect.value = 'building-a';
  }

  const updateAssetInfo = () => {
    const item = manifest.items[assetSelect.value];
    if (!item) return;
    const desc = describeAssetItem(item);
    assetInfo.innerHTML =
      `<span style="display:inline-block;width:10px;height:10px;background:${item.previewColor};margin-right:6px;border:1px solid #94a3b8;"></span>` +
      `<b>${desc.category}</b>: ${desc.description}<br/>` +
      `サイズ: ${item.boundsMeters.join(' x ')}m | 占有: ${item.spanBlocks.join('x')}ブロック`;
  };
  updateAssetInfo();
  assetSelect.addEventListener('change', updateAssetInfo);

  let mode: '2d' | '3d' = '2d';
  let subTool: 'select' | 'draw' | 'stamp' = 'draw';
  let camX = 550;
  let camY = 500;
  let zoom = 0.8;
  let hoverWx = 550;
  let hoverWy = 500;

  const syncPreview = () => {
    const focusCx = Math.max(0, Math.floor(camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(camY / CHUNK_METERS));
    if (typeof indexedDB !== 'undefined') {
      void store.saveDraftToIndexedDb();
    }
    store.broadcastPreview(CHANNEL_NAME, focusCx, focusCy);
  };

  const renderSelectionDetail = () => {
    const sel = layerCtrl.getSelectedItem();
    if (!sel) {
      selectionDetail.innerHTML = '未選択（「選択・移動」ツールでノード・線・建物をクリック）';
      return;
    }
    if (sel.kind === 'node') {
      selectionDetail.innerHTML = `<b>種別:</b> 交差点ノード<br/><b>ID:</b> ${sel.id}<br/><b>座標:</b> (${sel.x}m, ${sel.y}m, z=${sel.z}m)`;
    } else if (sel.kind === 'stamp') {
      const item = manifest.items[sel.assetId];
      const desc = item ? describeAssetItem(item) : null;
      selectionDetail.innerHTML = `<b>種別:</b> ${desc?.category ?? '配置スタンプ'}<br/><b>ID:</b> ${sel.id}<br/><b>assetId:</b> ${sel.assetId}<br/><b>座標:</b> (${sel.x}m, ${sel.y}m)<br/><b>寸法:</b> ${item?.boundsMeters.join(' x ') ?? '-'}m`;
    } else if (sel.kind === 'object') {
      const meta = OBJECT_KIND_META[sel.objectKind];
      selectionDetail.innerHTML = `<b>種別:</b> 配置オブジェクト (${meta.label})<br/><b>ID:</b> ${sel.id}<br/><b>座標:</b> (${sel.x}m, ${sel.y}m, z=${sel.z}m)`;
    } else if (sel.kind === 'tile_cell' || sel.kind === 'tile_range') {
      const countText =
        sel.kind === 'tile_cell'
          ? `(${sel.bx}, ${sel.by})`
          : `(${sel.minBx}..${sel.maxBx}, ${sel.minBy}..${sel.maxBy}) [${(sel.maxBx - sel.minBx + 1) * (sel.maxBy - sel.minBy + 1)}件]`;
      const curRole = sel.kind === 'tile_cell' ? sel.role : sel.commonRole;
      selectionDetail.innerHTML =
        `<b>種別:</b> 区画タイル (10m)<br/><b>範囲:</b> ${countText}<br/>` +
        `<b>区画役割 (一括変更):</b><br/>` +
        `<select id="detail-tile-role" style="width:100%;margin:4px 0;">` +
        `<option value=""${curRole === null ? ' selected' : ''}></option>` +
        `<option value="residential"${curRole === 'residential' ? ' selected' : ''}>住宅</option>` +
        `<option value="commercial"${curRole === 'commercial' ? ' selected' : ''}>商業</option>` +
        `<option value="office"${curRole === 'office' ? ' selected' : ''}>オフィス</option>` +
        `<option value="park"${curRole === 'park' ? ' selected' : ''}>公園・緑地</option>` +
        `<option value="water"${curRole === 'water' ? ' selected' : ''}>水域</option>` +
        `<option value="industrial"${curRole === 'industrial' ? ' selected' : ''}>工業・倉庫</option>` +
        `</select>`;
      const roleSel = document.getElementById('detail-tile-role') as HTMLSelectElement | null;
      if (roleSel) {
        roleSel.onchange = () => {
          if (!roleSel.value) return;
          layerCtrl.updateSelectedTileRole(roleSel.value as TileRole);
          refresh();
        };
      }
    } else if (sel.kind === 'elevation_cell' || sel.kind === 'elevation_range') {
      const countText =
        sel.kind === 'elevation_cell'
          ? `(${sel.rx}, ${sel.ry})`
          : `(${sel.minRx}..${sel.maxRx}, ${sel.minRy}..${sel.maxRy}) [${(sel.maxRx - sel.minRx + 1) * (sel.maxRy - sel.minRy + 1)}件]`;
      const curZ = sel.kind === 'elevation_cell' ? sel.z : sel.commonZ;
      const curSE = sel.kind === 'elevation_cell' ? sel.slopeEast : sel.commonSlopeEast;
      const curSS = sel.kind === 'elevation_cell' ? sel.slopeSouth : sel.commonSlopeSouth;
      selectionDetail.innerHTML =
        `<b>種別:</b> 標高セル (25m)<br/><b>範囲:</b> ${countText}<br/>` +
        `<b>標高 (m / 最大64):</b><br/>` +
        `<input id="detail-elev-z" type="number" min="-64" max="64" step="1" value="${curZ !== null ? curZ : ''}" style="width:100%;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:3px 6px;" /><br/>` +
        `<b>東側スロープ:</b><br/>` +
        `<select id="detail-elev-se" style="width:100%;margin:4px 0;">` +
        `<option value=""${curSE === null ? ' selected' : ''}></option>` +
        `<option value="true"${curSE === true ? ' selected' : ''}>有効 (スロープ)</option>` +
        `<option value="false"${curSE === false ? ' selected' : ''}>無効 (崖)</option>` +
        `</select><br/>` +
        `<b>南側スロープ:</b><br/>` +
        `<select id="detail-elev-ss" style="width:100%;margin:4px 0;">` +
        `<option value=""${curSS === null ? ' selected' : ''}></option>` +
        `<option value="true"${curSS === true ? ' selected' : ''}>有効 (スロープ)</option>` +
        `<option value="false"${curSS === false ? ' selected' : ''}>無効 (崖)</option>` +
        `</select>`;
      const zInput = document.getElementById('detail-elev-z') as HTMLInputElement | null;
      if (zInput) {
        zInput.onchange = () => {
          if (zInput.value === '') return;
          layerCtrl.updateSelectedElevation({ z: Number(zInput.value) });
          refresh();
        };
      }
      const seSel = document.getElementById('detail-elev-se') as HTMLSelectElement | null;
      if (seSel) {
        seSel.onchange = () => {
          if (seSel.value === '') return;
          layerCtrl.updateSelectedElevation({ slopeEast: seSel.value === 'true' });
          refresh();
        };
      }
      const ssSel = document.getElementById('detail-elev-ss') as HTMLSelectElement | null;
      if (ssSel) {
        ssSel.onchange = () => {
          if (ssSel.value === '') return;
          layerCtrl.updateSelectedElevation({ slopeSouth: ssSel.value === 'true' });
          refresh();
        };
      }
    } else {
      selectionDetail.innerHTML =
        `<b>種別:</b> グラフ線 (${sel.edgeKind})<br/><b>ID:</b> ${sel.id}<br/><b>接続:</b> ${sel.from} → ${sel.to}<br/>` +
        `<b>線の太さ (車線規模):</b><br/>` +
        `<select id="detail-edge-profile" style="width:100%;margin:4px 0;">` +
        `<option value="R1_2L"${sel.roadProfile === 'R1_2L' ? ' selected' : ''}>2車線 (R1: 6.5m)</option>` +
        `<option value="R2_4L"${sel.roadProfile === 'R2_4L' ? ' selected' : ''}>4車線 (R2: 13.0m)</option>` +
        `<option value="R3_4L_MED"${sel.roadProfile === 'R3_4L_MED' ? ' selected' : ''}>4車線+分離帯 (R3: 16.0m)</option>` +
        `<option value="R4_6L_MED"${sel.roadProfile === 'R4_6L_MED' ? ' selected' : ''}>6車線+分離帯 (R4: 22.5m)</option>` +
        `</select><br/>` +
        `<b>標高モード:</b><br/>` +
        `<select id="detail-edge-elev" style="width:100%;margin:4px 0;">` +
        `<option value="ground"${sel.elevationMode === 'ground' ? ' selected' : ''}>地上 (タイル標高に追随)</option>` +
        `<option value="viaduct"${sel.elevationMode === 'viaduct' ? ' selected' : ''}>高架橋 (タイル+10m)</option>` +
        `<option value="custom"${sel.elevationMode === 'custom' ? ' selected' : ''}>高さ指定 (差分でトンネル/崖自動判別)</option>` +
        `</select><br/>` +
        (sel.elevationMode === 'custom'
          ? `<b>指定高さ (m):</b> <input id="detail-edge-custom-height" type="number" value="${sel.customHeightMeters ?? 0}" min="-64" max="64" style="width:72px;margin:4px 0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 4px;" /><br/>`
          : '') +
        `<b>歩道(左/右):</b> ${sel.sidewalkLeft} / ${sel.sidewalkRight}`;
      const profSel = document.getElementById('detail-edge-profile') as HTMLSelectElement | null;
      if (profSel) {
        profSel.onchange = () => {
          layerCtrl.updateSelectedEdge({ roadProfile: profSel.value as RoadProfileId });
          refresh();
        };
      }
      const elevSel = document.getElementById('detail-edge-elev') as HTMLSelectElement | null;
      if (elevSel) {
        elevSel.onchange = () => {
          layerCtrl.updateSelectedEdge({ elevationMode: elevSel.value as EdgeElevationMode });
          refresh();
        };
      }
      const customHeightInput = document.getElementById('detail-edge-custom-height') as HTMLInputElement | null;
      if (customHeightInput) {
        customHeightInput.onchange = () => {
          layerCtrl.updateSelectedEdge({ customHeightMeters: Number(customHeightInput.value) });
          refresh();
        };
      }
    }
  };

  const renderLinter = () => {
    const p = store.getProject();
    const issues: Array<{ severity: string; code: string; msg: string; x: number; y: number }> = [];
    const connected = new Set<string>();
    for (const e of p.edges) {
      connected.add(e.from);
      connected.add(e.to);
    }
    for (const n of p.nodes) {
      if (!connected.has(n.id)) {
        issues.push({ severity: 'warning', code: 'DISCONNECTED_NODE', msg: `未接続ノード: ${n.id}`, x: n.x, y: n.y });
      }
    }
    const road = buildRoadNetworkGeometry(p.nodes, p.edges);
    for (const w of road.warnings) {
      issues.push({ severity: 'warning', code: w.code, msg: `道路警告: ${w.code}`, x: w.x, y: w.y });
    }
    linterList.innerHTML = issues.length === 0 ? '<div style="color:#10b981;">問題なし</div>' : '';
    for (const issue of issues) {
      const div = document.createElement('div');
      div.className = `linter-item ${issue.severity}`;
      div.textContent = `[${issue.code}] ${issue.msg} (${Math.round(issue.x)}, ${Math.round(issue.y)})`;
      div.onclick = () => {
        camX = issue.x;
        camY = issue.y;
        render2D();
      };
      linterList.appendChild(div);
    }
  };

  // 3D 簡易プレビュー (マウス移動 + ホイールズーム + 実ゲームプレビューと共通のカメラモード切替)
  const renderer3d = new THREE.WebGLRenderer({ antialias: true });
  container3d.appendChild(renderer3d.domElement);
  const scene3d = new THREE.Scene();
  scene3d.background = new THREE.Color(0x0f172a);
  const cameraRig3d = createEditorPreviewCameraRig(4 / 3);
  scene3d.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun3d = new THREE.DirectionalLight(0xffffff, 0.8);
  sun3d.position.set(100, 300, 150);
  scene3d.add(sun3d);
  const previewGroup = new THREE.Group();
  scene3d.add(previewGroup);

  const update3DCamera = () => {
    const w = container3d.clientWidth || 800;
    const h = container3d.clientHeight || 600;
    renderer3d.setSize(w, h);
    renderer3d.render(scene3d, renderEditorPreviewCamera(cameraRig3d, camX, camY, w, h));
    const focusCx = Math.max(0, Math.floor(camX / CHUNK_METERS));
    const focusCy = Math.max(0, Math.floor(camY / CHUNK_METERS));
    statusInfo.textContent = `3Dプレビュー (共通レンダラ): チャンク (${focusCx}, ${focusCy}) | 高度 ${Math.round(cameraRig3d.getHeight())}m | 右/左ドラッグで移動・ホイールでズーム（自由俯瞰系のみ）`;
  };

  const render3DSimple = () => {
    void populateV3SceneGroup(previewGroup, store.getProject(), manifest, { includePickupMarkers: true }).then(() => {
      update3DCamera();
    });
    update3DCamera();
  };

  mountPreviewCameraModeSelect(container3d, cameraRig3d, () => update3DCamera(), {
    id: 'editor-camera-mode',
    position: 'absolute',
  });

  let drag3d = false;
  let drag3dStart = { x: 0, y: 0, camX: 0, camY: 0 };
  container3d.addEventListener('contextmenu', (e) => e.preventDefault());
  container3d.addEventListener('mousedown', (e) => {
    // カメラモード選択 UI 上の操作では視点ドラッグを開始しない
    if (e.target !== renderer3d.domElement) return;
    drag3d = true;
    drag3dStart = { x: e.clientX, y: e.clientY, camX, camY };
  });
  window.addEventListener('mousemove', (e) => {
    if (!drag3d || mode !== '3d') return;
    const scale = cameraRig3d.getDragScale();
    camX = drag3dStart.camX - (e.clientX - drag3dStart.x) * scale;
    camY = drag3dStart.camY - (e.clientY - drag3dStart.y) * scale;
    update3DCamera();
  });
  window.addEventListener('mouseup', () => {
    drag3d = false;
  });
  container3d.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cameraRig3d.zoom(e.deltaY);
      update3DCamera();
    },
    { passive: false },
  );

  let dragMode:
    | 'none'
    | 'pan'
    | 'move_selected'
    | 'range_select'
    | 'edge_create'
    | 'spline_ctrl'
    | 'tile_paint'
    | 'tile_rect'
    | 'elev_brush' = 'none';
  let dragStartWorld = { x: 0, y: 0 };
  let dragCurrWorld = { x: 0, y: 0 };
  let dragStartScreen = { x: 0, y: 0, camX: 0, camY: 0 };
  let activeSplineEdgeId: string | null = null;
  let elevMouseBtn: 'left' | 'right' = 'left';

  const render2D = () => {
    const rect = canvas2d.getBoundingClientRect();
    if (canvas2d.width !== rect.width || canvas2d.height !== rect.height) {
      canvas2d.width = rect.width;
      canvas2d.height = rect.height;
    }
    const ctx = canvas2d.getContext('2d')!;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas2d.width, canvas2d.height);

    const p = store.getProject();
    const toScreen = (wx: number, wy: number): [number, number] => [
      (wx - camX) * zoom + canvas2d.width * 0.5,
      (wy - camY) * zoom + canvas2d.height * 0.5,
    ];
    const activeLayer = layerCtrl.getActiveLayer();

    // 標高レイヤー: 絶対値ベース (0m=黒, 256m=白) のグレースケール表示
    const cols = p.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = p.chunksY * TERRAIN_CELLS_PER_CHUNK;
    if (activeLayer === 'elevation') {
      for (let ry = 0; ry < rows; ry++) {
        for (let rx = 0; rx < cols; rx++) {
          const cell = p.terrainCells[ry * cols + rx];
          const [sx, sy] = toScreen(rx * TERRAIN_CELL_METERS, ry * TERRAIN_CELL_METERS);
          ctx.fillStyle = elevationToGrayscaleCss(cell?.z ?? 0);
          ctx.fillRect(sx, sy, TERRAIN_CELL_METERS * zoom + 0.5, TERRAIN_CELL_METERS * zoom + 0.5);
          const curSel = layerCtrl.getSelectedItem();
          const isSelectedCell =
            (curSel?.kind === 'elevation_cell' && curSel.rx === rx && curSel.ry === ry) ||
            (curSel?.kind === 'elevation_range' &&
              rx >= curSel.minRx &&
              rx <= curSel.maxRx &&
              ry >= curSel.minRy &&
              ry <= curSel.maxRy);
          ctx.strokeStyle = isSelectedCell ? '#facc15' : 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = isSelectedCell ? 2.5 : 0.5;
          ctx.strokeRect(sx, sy, TERRAIN_CELL_METERS * zoom, TERRAIN_CELL_METERS * zoom);
        }
      }
    }

    // タイルレイヤー: 10m配置ブロックの区画役割表示 + 共通ドメイン自動配置ビルのシルエット表示
    if (activeLayer === 'tile') {
      const tCols = layerCtrl.getTileCols();
      const tRows = layerCtrl.getTileRows();
      const curSel = layerCtrl.getSelectedItem();
      const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
      for (let by = 0; by < tRows; by++) {
        for (let bx = 0; bx < tCols; bx++) {
          const wx = (bx + 0.5) * PLACEMENT_BLOCK_METERS;
          const wy = (by + 0.5) * PLACEMENT_BLOCK_METERS;
          const [sx, sy] = toScreen(bx * PLACEMENT_BLOCK_METERS, by * PLACEMENT_BLOCK_METERS);
          if (!isWorldPointBlockedByGraph(p, nodeMap, wx, wy).blocked) {
            const role = layerCtrl.getTileRoleAt(bx, by);
            ctx.fillStyle = TILE_ROLE_COLORS[role];
            ctx.globalAlpha = 0.55;
            ctx.fillRect(sx, sy, PLACEMENT_BLOCK_METERS * zoom, PLACEMENT_BLOCK_METERS * zoom);
          }
          if (
            (curSel?.kind === 'tile_cell' && curSel.bx === bx && curSel.by === by) ||
            (curSel?.kind === 'tile_range' &&
              bx >= curSel.minBx &&
              bx <= curSel.maxBx &&
              by >= curSel.minBy &&
              by <= curSel.maxBy)
          ) {
            ctx.globalAlpha = 1.0;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(sx, sy, PLACEMENT_BLOCK_METERS * zoom, PLACEMENT_BLOCK_METERS * zoom);
          }
        }
      }
      ctx.globalAlpha = 0.28;
      const bldgPool: BlueprintSlot[] = Object.values(manifest.items)
        .filter((item) => item.assetId.startsWith('building'))
        .slice(0, 12)
        .map((item) => ({
          assetId: item.assetId,
          weight: 1,
          span: item.spanBlocks,
          alignToRoad: Boolean(item.alignToRoad),
        }));
      if (bldgPool.length > 0) {
        for (let cy = 0; cy < p.chunksY; cy++) {
          for (let cx = 0; cx < p.chunksX; cx++) {
            const placed = placeChunkBlocks(p, cx, cy, bldgPool);
            for (const b of placed) {
              const item = manifest.items[b.assetId];
              const bw = (item?.boundsMeters[0] ?? PLACEMENT_BLOCK_METERS) * zoom;
              const bd = (item?.boundsMeters[2] ?? PLACEMENT_BLOCK_METERS) * zoom;
              const [sx, sy] = toScreen(
                cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS,
                cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS,
              );
              ctx.fillStyle = item?.previewColor ?? '#94a3b8';
              ctx.fillRect(sx - bw * 0.5, sy - bd * 0.5, bw, bd);
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1;
              ctx.strokeRect(sx - bw * 0.5, sy - bd * 0.5, bw, bd);
            }
          }
        }
      }
      ctx.globalAlpha = 1.0;
    }

    // チャンクグリッド
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    for (let cx = 0; cx <= p.chunksX; cx++) {
      const [sx, sy0] = toScreen(cx * CHUNK_METERS, 0);
      const [, sy1] = toScreen(cx * CHUNK_METERS, p.chunksY * CHUNK_METERS);
      ctx.beginPath();
      ctx.moveTo(sx, sy0);
      ctx.lineTo(sx, sy1);
      ctx.stroke();
    }
    for (let cy = 0; cy <= p.chunksY; cy++) {
      const [sx0, sy] = toScreen(0, cy * CHUNK_METERS);
      const [sx1] = toScreen(p.chunksX * CHUNK_METERS, cy * CHUNK_METERS);
      ctx.beginPath();
      ctx.moveTo(sx0, sy);
      ctx.lineTo(sx1, sy);
      ctx.stroke();
    }

    // グラフ層のエッジ描画 (種別ごとの色分け + 太さ反映 + 選択ハイライト)
    const sel = layerCtrl.getSelectedItem();
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    ctx.globalAlpha = activeLayer === 'graph' ? 1.0 : 0.4;
    for (const edge of p.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      const [ax, ay] = toScreen(a.x, a.y);
      const [bx, by] = toScreen(b.x, b.y);
      const isSelectedEdge = sel?.kind === 'edge' && sel.id === edge.id;
      ctx.strokeStyle = isSelectedEdge ? '#facc15' : EDGE_KIND_COLORS[fromSchemaEdgeKind(edge.kind)];
      ctx.lineWidth = Math.max(2, PROFILE_PX_WIDTH[edge.roadProfile] * zoom) + (isSelectedEdge ? 4 : 0);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      let hx = (a.x + b.x) * 0.5;
      let hy = (a.y + b.y) * 0.5;
      if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
        hx = edge.controlPoints[0][0];
        hy = edge.controlPoints[0][1];
        const [cx, cy] = toScreen(hx, hy);
        ctx.quadraticCurveTo(cx, cy, bx, by);
      } else {
        ctx.lineTo(bx, by);
      }
      ctx.stroke();

      if (activeLayer === 'graph') {
        const [hsx, hsy] = toScreen(hx, hy);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hsx, hsy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (activeLayer === 'graph') {
      for (const node of p.nodes) {
        const [sx, sy] = toScreen(node.x, node.y);
        ctx.fillStyle = sel?.kind === 'node' && sel.id === node.id ? '#facc15' : '#f8fafc';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(4, 6 * zoom), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1.0;

    // 建物スタンプ
    for (const st of p.manualStamps) {
      const item = manifest.items[st.assetId];
      const w = (item?.boundsMeters[0] ?? 10) * zoom;
      const d = (item?.boundsMeters[2] ?? 10) * zoom;
      const [sx, sy] = toScreen(st.x, st.y);
      ctx.fillStyle = item?.previewColor ?? '#94a3b8';
      ctx.fillRect(sx - w * 0.5, sy - d * 0.5, w, d);
      if (sel?.kind === 'stamp' && sel.id === st.id) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - w * 0.5 - 2, sy - d * 0.5 - 2, w + 4, d + 4);
      }
    }

    // 配置オブジェクト (object レイヤー編集時のみ表示し、graph レイヤー等で道路と混同しないようにする)
    if (activeLayer === 'object') {
      for (const obj of resolveWorldObjects(p)) {
        const [sx, sy] = toScreen(obj.x, obj.y);
        const meta = OBJECT_KIND_META[obj.kind];
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(5, 4 * zoom), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = sel?.kind === 'object' && sel.id === obj.id ? '#facc15' : '#0f172a';
        ctx.lineWidth = sel?.kind === 'object' && sel.id === obj.id ? 2.5 : 1;
        ctx.stroke();
      }
    }

    // ドラッグ中プレビュー
    if (dragMode === 'edge_create') {
      const [ax, ay] = toScreen(dragStartWorld.x, dragStartWorld.y);
      const [bx, by] = toScreen(dragCurrWorld.x, dragCurrWorld.y);
      ctx.strokeStyle = EDGE_KIND_COLORS[layerCtrl.getGraphEdgeKind()];
      ctx.lineWidth = Math.max(2, PROFILE_PX_WIDTH[layerCtrl.getGraphRoadProfile()] * zoom);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (dragMode === 'tile_rect' || dragMode === 'range_select') {
      const [ax, ay] = toScreen(dragStartWorld.x, dragStartWorld.y);
      const [bx, by] = toScreen(dragCurrWorld.x, dragCurrWorld.y);
      ctx.strokeStyle = dragMode === 'range_select' ? '#facc15' : '#f8fafc';
      ctx.setLineDash(dragMode === 'range_select' ? [4, 3] : []);
      ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
      ctx.setLineDash([]);
    }

    // ペン / 円錐(楕円)・矩形ブラシのサイズカーソル表示
    if (subTool === 'draw') {
      const [hx, hy] = toScreen(hoverWx, hoverWy);
      if (activeLayer === 'elevation') {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (layerCtrl.getElevationBrushShape() === 'ellipse') {
          const rPx = layerCtrl.getElevationBrushRadiusMeters() * zoom;
          ctx.arc(hx, hy, rPx, 0, Math.PI * 2);
        } else {
          const bounds = layerCtrl.getElevationRectGridBounds(hoverWx, hoverWy);
          const [rx0, ry0] = toScreen(bounds.minRx * TERRAIN_CELL_METERS, bounds.minRy * TERRAIN_CELL_METERS);
          const wPx = (bounds.maxRx - bounds.minRx + 1) * TERRAIN_CELL_METERS * zoom;
          const hPx = (bounds.maxRy - bounds.minRy + 1) * TERRAIN_CELL_METERS * zoom;
          ctx.rect(rx0, ry0, wPx, hPx);
        }
        ctx.stroke();
      } else if (activeLayer === 'tile' && layerCtrl.getTileBrushMode() === 'pen') {
        const rPx = (layerCtrl.getTileBrushRadius() - 0.5) * PLACEMENT_BLOCK_METERS * zoom;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(4, rPx), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    renderSelectionDetail();
    renderLinter();
  };

  const refresh = () => {
    const p = store.getProject();
    mapSizeXInput.value = String(p.chunksX);
    mapSizeYInput.value = String(p.chunksY);
    if (mode === '2d') render2D();
    else render3DSimple();
    syncPreview();
  };

  btnResizeMap.onclick = () => {
    layerCtrl.resizeMap(Number(mapSizeXInput.value), Number(mapSizeYInput.value));
    refresh();
  };

  const btnElevFillMode = document.getElementById('btn-elev-fill-mode') as HTMLButtonElement;
  btnElevFillMode.onclick = () => {
    const next: ElevationBrushFillMode = layerCtrl.getElevationBrushFillMode() === 'gradient' ? 'flat' : 'gradient';
    layerCtrl.setElevationBrushFillMode(next);
    btnElevFillMode.dataset.fillMode = next;
    btnElevFillMode.textContent = next === 'gradient' ? 'グラデーション' : '一括';
  };
  const updateElevSizeLabel = () => {
    const el = document.getElementById('elev-radius-label')!;
    if (layerCtrl.getElevationBrushShape() === 'rect') {
      const cells = layerCtrl.getElevationBrushGridCells();
      el.textContent = `範囲: ${cells}×${cells}セル (${cells * TERRAIN_CELL_METERS}m)`;
    } else {
      el.textContent = `半径: ${layerCtrl.getElevationBrushRadiusMeters()}m`;
    }
  };
  let elevPolarity: 'left' | 'right' = 'left';
  btnElevPolarity.onclick = () => {
    elevPolarity = elevPolarity === 'left' ? 'right' : 'left';
    btnElevPolarity.dataset.polarity = elevPolarity;
    btnElevPolarity.textContent = elevPolarity === 'left' ? '山型 (+)' : 'すり鉢型 (-)';
  };

  // レイヤー・ツール切替
  const layerButtons = {
    graph: document.getElementById('layer-graph')!,
    tile: document.getElementById('layer-tile')!,
    elevation: document.getElementById('layer-elevation')!,
    object: document.getElementById('layer-object')!,
  };
  const toolbars = {
    tile: document.getElementById('toolbar-tile')!,
    elevation: document.getElementById('toolbar-elevation')!,
  };
  const leftGraphTools = document.getElementById('left-graph-tools')!;
  const leftTileRoles = document.getElementById('left-tile-roles')!;
  const leftObjectTools = document.getElementById('left-object-tools')!;

  const switchLayer = (layer: 'graph' | 'tile' | 'elevation' | 'object') => {
    layerCtrl.setActiveLayer(layer);
    for (const k of ['graph', 'tile', 'elevation', 'object'] as const) {
      layerButtons[k].classList.toggle('active', k === layer);
    }
    toolbars.tile.style.display = layer === 'tile' ? 'flex' : 'none';
    toolbars.elevation.style.display = layer === 'elevation' ? 'flex' : 'none';
    leftGraphTools.style.display = layer === 'graph' ? 'block' : 'none';
    leftTileRoles.style.display = layer === 'tile' ? 'block' : 'none';
    leftObjectTools.style.display = layer === 'object' ? 'block' : 'none';
    render2D();
  };
  layerButtons.graph.onclick = () => switchLayer('graph');
  layerButtons.tile.onclick = () => switchLayer('tile');
  layerButtons.elevation.onclick = () => switchLayer('elevation');
  layerButtons.object.onclick = () => switchLayer('object');

  document.querySelectorAll<HTMLButtonElement>('[data-obj-kind]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-obj-kind]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layerCtrl.setObjectKind(btn.dataset.objKind as MapObjectKind);
    };
  });

  const btnSelectMove = document.getElementById('tool-select-move')!;
  const btnDraw = document.getElementById('tool-draw')!;
  const btnStampMode = document.getElementById('btn-stamp-mode')!;
  const setSubTool = (t: 'select' | 'draw' | 'stamp') => {
    subTool = t;
    btnSelectMove.classList.toggle('active', t === 'select');
    btnDraw.classList.toggle('active', t === 'draw');
    btnStampMode.classList.toggle('active', t === 'stamp');
  };
  btnSelectMove.onclick = () => setSubTool('select');
  btnDraw.onclick = () => setSubTool('draw');
  btnStampMode.onclick = () => setSubTool('stamp');

  document.querySelectorAll<HTMLButtonElement>('[data-edge-kind]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-edge-kind]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layerCtrl.setGraphEdgeKind(btn.dataset.edgeKind as EdgeKind);
    };
  });
  (document.getElementById('edge-profile-select') as HTMLSelectElement).onchange = (e) => {
    layerCtrl.setGraphRoadProfile((e.target as HTMLSelectElement).value as RoadProfileId);
  };
  (document.getElementById('edge-elevation-select') as HTMLSelectElement).onchange = (e) => {
    const modeVal = (e.target as HTMLSelectElement).value as EdgeElevationMode;
    layerCtrl.setGraphElevationMode(modeVal);
    document.getElementById('edge-custom-height-wrap')!.style.display = modeVal === 'custom' ? 'block' : 'none';
  };
  (document.getElementById('edge-custom-height') as HTMLInputElement).onchange = (e) => {
    layerCtrl.setGraphCustomHeightMeters(Number((e.target as HTMLInputElement).value));
  };

  document.querySelectorAll<HTMLButtonElement>('[data-tile-mode]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-tile-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layerCtrl.setTileBrushMode(btn.dataset.tileMode as TileBrushMode);
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-tile-role]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-tile-role]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layerCtrl.setTileRole(btn.dataset.tileRole as TileRole);
    };
  });
  document.querySelectorAll<HTMLButtonElement>('[data-elev-shape]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-elev-shape]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layerCtrl.setElevationBrushShape(btn.dataset.elevShape as ElevationBrushShape);
      updateElevSizeLabel();
      render2D();
    };
  });

  // 2D キャンバスマウス操作
  const screenToWorld = (clientX: number, clientY: number): [number, number] => {
    const rect = canvas2d.getBoundingClientRect();
    return [
      (clientX - rect.left - canvas2d.width * 0.5) / zoom + camX,
      (clientY - rect.top - canvas2d.height * 0.5) / zoom + camY,
    ];
  };

  canvas2d.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas2d.addEventListener('mousedown', (e) => {
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    dragStartWorld = { x: wx, y: wy };
    dragCurrWorld = { x: wx, y: wy };

    if (e.button === 1 || e.button === 2 || e.shiftKey) {
      e.preventDefault();
      dragMode = 'pan';
      dragStartScreen = { x: e.clientX, y: e.clientY, camX, camY };
      return;
    }

    if (subTool === 'select') {
      const active = layerCtrl.getActiveLayer();
      if (active === 'tile' || active === 'elevation') {
        dragMode = 'range_select';
        render2D();
        return;
      }
      const sel = layerCtrl.selectAtWorld(wx, wy, 18 / zoom);
      if (sel) {
        layerCtrl.beginDrag();
        dragMode = 'move_selected';
      } else {
        dragMode = 'pan';
        dragStartScreen = { x: e.clientX, y: e.clientY, camX, camY };
      }
      render2D();
      return;
    }

    if (subTool === 'stamp') {
      const assetId = assetSelect.value;
      const stId = `st_${Date.now().toString(36)}`;
      store.applyCommand({
        execute: (p) => ({
          ...p,
          manualStamps: [
            ...p.manualStamps,
            { id: stId, x: Math.round(wx), y: Math.round(wy), z: 0, rotationRad: 0, assetId },
          ],
        }),
        undo: (p) => ({ ...p, manualStamps: p.manualStamps.filter((s) => s.id !== stId) }),
      });
      refresh();
      return;
    }

    const active = layerCtrl.getActiveLayer();
    if (active === 'graph') {
      const p = store.getProject();
      const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
      for (const edge of p.edges) {
        const a = nodeMap.get(edge.from);
        const b = nodeMap.get(edge.to);
        if (!a || !b) continue;
        const hx = edge.geometryType === 'spline' && edge.controlPoints[0] ? edge.controlPoints[0][0] : (a.x + b.x) * 0.5;
        const hy = edge.geometryType === 'spline' && edge.controlPoints[0] ? edge.controlPoints[0][1] : (a.y + b.y) * 0.5;
        if (Math.hypot(wx - hx, wy - hy) < 14 / zoom) {
          layerCtrl.beginDrag();
          dragMode = 'spline_ctrl';
          activeSplineEdgeId = edge.id;
          return;
        }
      }
      dragMode = 'edge_create';
    } else if (active === 'tile') {
      const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
      const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
      if (layerCtrl.getTileBrushMode() === 'fill') {
        layerCtrl.floodFillTile(bx, by);
        refresh();
      } else if (layerCtrl.getTileBrushMode() === 'rect') {
        dragMode = 'tile_rect';
      } else {
        layerCtrl.beginDrag();
        dragMode = 'tile_paint';
        layerCtrl.paintTileCell(bx, by);
        render2D();
      }
    } else if (active === 'elevation') {
      elevMouseBtn = e.altKey ? (elevPolarity === 'left' ? 'right' : 'left') : elevPolarity;
      layerCtrl.beginDrag();
      dragMode = 'elev_brush';
      layerCtrl.applyElevationBrush(wx, wy, elevMouseBtn);
      refresh();
    } else if (active === 'object') {
      layerCtrl.placeObject(wx, wy);
      refresh();
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (mode !== '2d') return;
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    hoverWx = wx;
    hoverWy = wy;
    dragCurrWorld = { x: wx, y: wy };
    statusCoords.textContent = `x: ${Math.round(wx)}m, y: ${Math.round(wy)}m | chunk: (${Math.floor(wx / CHUNK_METERS)}, ${Math.floor(wy / CHUNK_METERS)})`;

    if (dragMode === 'pan') {
      camX = dragStartScreen.camX - (e.clientX - dragStartScreen.x) / zoom;
      camY = dragStartScreen.camY - (e.clientY - dragStartScreen.y) / zoom;
      render2D();
    } else if (dragMode === 'move_selected') {
      layerCtrl.moveSelectedTo(wx, wy);
      render2D();
    } else if (dragMode === 'edge_create' || dragMode === 'tile_rect' || dragMode === 'range_select') {
      render2D();
    } else if (dragMode === 'spline_ctrl' && activeSplineEdgeId) {
      layerCtrl.dragSplineControlPoint(activeSplineEdgeId, wx, wy);
      render2D();
    } else if (dragMode === 'tile_paint') {
      layerCtrl.paintTileCell(Math.floor(wx / PLACEMENT_BLOCK_METERS), Math.floor(wy / PLACEMENT_BLOCK_METERS));
      render2D();
    } else if (dragMode === 'elev_brush') {
      layerCtrl.applyElevationBrush(wx, wy, elevMouseBtn);
      render2D();
    } else if (subTool === 'draw' && (layerCtrl.getActiveLayer() === 'elevation' || layerCtrl.getActiveLayer() === 'tile')) {
      render2D();
    }
  });

  window.addEventListener('mouseup', () => {
    if (mode !== '2d') return;
    if (dragMode === 'edge_create') {
      if (Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y) > 8) {
        layerCtrl.dragCreateEdge(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
        refresh();
      }
    } else if (dragMode === 'tile_rect') {
      layerCtrl.paintTileRect(
        Math.floor(dragStartWorld.x / PLACEMENT_BLOCK_METERS),
        Math.floor(dragStartWorld.y / PLACEMENT_BLOCK_METERS),
        Math.floor(dragCurrWorld.x / PLACEMENT_BLOCK_METERS),
        Math.floor(dragCurrWorld.y / PLACEMENT_BLOCK_METERS),
      );
      refresh();
    } else if (dragMode === 'range_select') {
      const active = layerCtrl.getActiveLayer();
      const dist = Math.hypot(dragCurrWorld.x - dragStartWorld.x, dragCurrWorld.y - dragStartWorld.y);
      if (dist < 6) {
        layerCtrl.selectAtWorld(dragCurrWorld.x, dragCurrWorld.y, 18 / zoom);
      } else if (active === 'tile') {
        layerCtrl.selectTileRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
      } else if (active === 'elevation') {
        layerCtrl.selectElevationRange(dragStartWorld.x, dragStartWorld.y, dragCurrWorld.x, dragCurrWorld.y);
      }
      render2D();
    } else if (dragMode === 'spline_ctrl' || dragMode === 'elev_brush' || dragMode === 'move_selected' || dragMode === 'tile_paint') {
      layerCtrl.commitDrag();
      refresh();
    }
    dragMode = 'none';
    activeSplineEdgeId = null;
  });

  // 2D ホイール: 通常=ズーム / Ctrl+ホイール=ペン・円錐ブラシサイズ変更
  canvas2d.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      if (e.ctrlKey) {
        const active = layerCtrl.getActiveLayer();
        if (active === 'tile') {
          layerCtrl.adjustTileBrushRadius(dir);
          document.getElementById('tile-radius-label')!.textContent = `ペン半径: ${layerCtrl.getTileBrushRadius()}ブロック`;
        } else if (active === 'elevation') {
          layerCtrl.adjustElevationBrushSize(dir);
          updateElevSizeLabel();
        }
        render2D();
        return;
      }
      zoom = Math.max(0.15, Math.min(4.0, zoom * (dir > 0 ? 1.15 : 0.87)));
      render2D();
    },
    { passive: false },
  );

  // 2D / 3D モード切替 (編集レイヤーバーと左右パネルは 2D 編集のみ表示)
  const btn2d = document.getElementById('btn-mode-2d')!;
  const btn3d = document.getElementById('btn-mode-3d')!;
  btn2d.onclick = () => {
    mode = '2d';
    btn2d.classList.add('active');
    btn3d.classList.remove('active');
    layerBar.style.display = 'flex';
    leftPanel.style.display = 'block';
    rightPanel.style.display = 'block';
    canvas2d.style.display = 'block';
    container3d.style.display = 'none';
    render2D();
  };
  btn3d.onclick = () => {
    mode = '3d';
    btn3d.classList.add('active');
    btn2d.classList.remove('active');
    layerBar.style.display = 'none';
    leftPanel.style.display = 'none';
    rightPanel.style.display = 'none';
    canvas2d.style.display = 'none';
    container3d.style.display = 'block';
    render3DSimple();
  };

  document.getElementById('btn-undo')!.onclick = () => {
    store.undo();
    refresh();
  };
  document.getElementById('btn-redo')!.onclick = () => {
    store.redo();
    refresh();
  };
  document.getElementById('btn-save-draft')!.onclick = async () => {
    await store.saveDraftToIndexedDb();
    statusInfo.textContent = 'IndexedDB へドラフトを保存しました';
  };
  document.getElementById('btn-load-draft')!.onclick = async () => {
    const loaded = await MapEditorStore.loadDraftFromIndexedDb();
    if (!loaded) {
      statusInfo.textContent = '保存されたドラフトがありません';
      return;
    }
    store.applyCommand({ execute: () => loaded, undo: () => store.getProject() });
    refresh();
  };
  document.getElementById('btn-export-json')!.onclick = () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'map_project_v3.json';
    a.click();
  };
  const fileInput = document.getElementById('file-import') as HTMLInputElement;
  document.getElementById('btn-import-json')!.onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const loaded = MapEditorStore.importJson(await file.text());
    store.applyCommand({ execute: () => loaded, undo: () => store.getProject() });
    refresh();
  };
  const presetSelect = document.getElementById('preset-v3-select') as HTMLSelectElement;
  if (typeof fetch === 'function') {
    void fetch('./maps/v3/index.json')
      .then(async (res) => {
        if (!res.ok) return;
        const catalog = (await res.json()) as Array<{ id: string; name: string }>;
        presetSelect.innerHTML =
          '<option value="">v3変換済マップを開く...</option>' +
          catalog.map((m) => `<option value="${m.id}">${m.id} (${m.name})</option>`).join('');
      })
      .catch(() => {});
  }
  presetSelect.onchange = async () => {
    const mapId = presetSelect.value;
    if (!mapId) return;
    const res = await fetch(`./maps/v3/${mapId}.json`);
    if (!res.ok) {
      statusInfo.textContent = `マップ ${mapId} の読込に失敗しました (HTTP ${res.status})`;
      return;
    }
    const loaded = MapEditorStore.importJson(await res.text());
    store.applyCommand({ execute: () => loaded, undo: () => store.getProject() });
    if (loaded.nodes.length > 0) {
      camX = loaded.nodes[0].x;
      camY = loaded.nodes[0].y;
    }
    refresh();
    statusInfo.textContent = `v3変換済マップ (${mapId}) を読み込みました`;
  };
  document.getElementById('btn-open-preview')!.onclick = async () => {
    await store.saveDraftToIndexedDb();
    window.open('./?preview=1', 'tokyo25d-preview');
    setTimeout(() => syncPreview(), 600);
  };

  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (store.undo()) refresh();
    } else if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
    ) {
      e.preventDefault();
      if (store.redo()) refresh();
    }
  });

  window.addEventListener('resize', () => {
    if (mode === '2d') render2D();
    else render3DSimple();
  });
  render2D();
}

bootEditor().catch((err) => {
  const info = document.getElementById('status-info');
  if (info) info.textContent = `エラー: ${String(err)}`;
  console.error(err);
});
