import { assembleMapProjectFromV4 } from '../domain/map/v4ChunkArchive';
import type { MapProject } from '../domain/schema/mapSchema';
import { unpackV4MapTarGz } from '../map/storage/v4TarGz';
import { deleteEditorOpfsMap, listEditorOpfsMaps, loadEditorOpfsMap, saveEditorOpfsMap } from './EditorOpfsController';
import { MapEditorStore } from './MapEditorStore';

/** 保存・読み込みの結果を編集画面へ伝える先 */
export interface EditorMapFilesHost {
  store: MapEditorStore;
  /** 読み込んだマップへ差し替える */
  loadIntoEditor: (project: MapProject) => void;
  /** ステータス欄へ結果を表示する */
  showStatus: (text: string) => void;
  /** 配布マップを開いた直後に呼ぶ */
  onDistributedMapOpened: (mapId: string) => void;
}

/** ブラウザ内（OPFS）に保存したマップ */
type SavedMap = Awaited<ReturnType<typeof listEditorOpfsMaps>>[number];

/**
 * ID で画面の要素を引く
 * @param id 要素の ID
 * @returns 要素
 */
function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

/**
 * ボタンを作る
 * @param label 表示
 * @param onClick 押したときの処理
 * @returns ボタン
 */
function button(label: string, onClick: () => Promise<void>): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

/**
 * 配布マップ（v4）を取得して組み立てる
 * @param mapId マップ ID
 * @returns マップ。取得できなければ HTTP の状態コード
 */
export async function fetchDistributedMap(mapId: string): Promise<MapProject | number> {
  const res = await fetch(`./maps/v4/${mapId}.tar.gz`);
  if (!res.ok) return res.status;
  const { meta, chunks } = unpackV4MapTarGz(new Uint8Array(await res.arrayBuffer()));
  return assembleMapProjectFromV4(meta, chunks);
}

/**
 * ドラフト（IndexedDB）と JSON ファイルの保存・読み込みを配線する
 * @param host 結果の伝え先
 */
function bindDraftAndJson(host: EditorMapFilesHost): void {
  const { store } = host;
  el('btn-save-draft').addEventListener('click', async () => {
    await store.saveDraftToIndexedDb();
    host.showStatus('IndexedDB へドラフトを保存しました');
  });
  el('btn-load-draft').addEventListener('click', async () => {
    const loaded = await MapEditorStore.loadDraftFromIndexedDb();
    if (loaded) host.loadIntoEditor(loaded);
    else host.showStatus('保存されたドラフトがありません');
  });
  el('btn-export-json').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([store.exportPrecompiledJson()], { type: 'application/json' }));
    a.download = 'map_project_v3.json';
    a.click();
  });
  const fileInput = el<HTMLInputElement>('file-import');
  el('btn-import-json').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (file) host.loadIntoEditor(MapEditorStore.importJson(await file.text()));
  });
}

/** ブラウザ内（OPFS）に保存したマップの一覧と、保存・読み込み・削除 */
class OpfsMapPanel {
  private readonly select = el<HTMLSelectElement>('opfs-map-select');
  private readonly modal = el('opfs-modal');
  private readonly list = el('opfs-map-list');

  /**
   * 結果の伝え先を保持する
   * @param host 結果の伝え先
   */
  constructor(private readonly host: EditorMapFilesHost) {}

  /** ボタンと選択欄を配線し、一覧を表示する */
  bind(): void {
    const { host, modal, select } = this;
    const saveId = el<HTMLInputElement>('opfs-save-id');
    void this.refresh().catch(() => {});
    el('btn-save-opfs').addEventListener('click', async () => {
      await this.showSaved(await saveEditorOpfsMap(host.store.getProject()));
    });
    select.addEventListener('change', async () => {
      if (select.value) await this.open(select.value, 'の読込に失敗しました');
    });
    el('btn-opfs-manager').addEventListener('click', async () => {
      saveId.value = host.store.getProject().spec.id ?? '';
      await this.refresh();
      modal.style.display = 'flex';
    });
    el('btn-opfs-close').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    el('btn-opfs-save-as').addEventListener('click', async () => {
      const project = host.store.getProject();
      const savedId = await saveEditorOpfsMap(project, saveId.value);
      project.id = savedId;
      project.spec.id = savedId;
      await this.showSaved(savedId);
    });
  }

  /**
   * 保存したマップを一覧で選び、結果を表示する
   * @param savedId 保存したマップ ID
   */
  private async showSaved(savedId: string): Promise<void> {
    await this.refresh();
    this.select.value = savedId;
    this.host.showStatus(`OPFS にマップ (${savedId}) を保存しました`);
  }

  /**
   * 保存したマップを開く
   * @param mapId マップ ID
   * @param failure 見つからないときの文の続き
   * @returns 開けたら true
   */
  private async open(mapId: string, failure: string): Promise<boolean> {
    const project = await loadEditorOpfsMap(mapId);
    if (project) this.host.loadIntoEditor(project);
    this.host.showStatus(`OPFS マップ (${mapId}) ${project ? 'を読み込みました' : failure}`);
    return Boolean(project);
  }

  /** 選択欄と管理画面の一覧を作り直す */
  private async refresh(): Promise<void> {
    const maps = await listEditorOpfsMaps();
    this.select.innerHTML =
      `<option value="">OPFSマップ一覧 (${maps.length}件)...</option>` +
      maps.map((m) => `<option value="${m.id}">${m.id} (${m.name} / ${m.chunksX}x${m.chunksY})</option>`).join('');
    if (maps.length > 0) {
      this.list.replaceChildren(...maps.map((m) => this.mapRow(m)));
      return;
    }
    const empty = document.createElement('div');
    empty.style.color = '#94a3b8';
    empty.textContent = 'OPFS に保存されたマップはまだありません。';
    this.list.replaceChildren(empty);
  }

  /**
   * 管理画面の 1 行（マップの情報と、読込・削除のボタン）
   * @param m マップ
   * @returns 行の要素
   */
  private mapRow(m: SavedMap): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;background:#1e293b;border-radius:6px;border:1px solid #334155;';
    const info = document.createElement('div');
    const updated = m.updatedAt ? new Date(m.updatedAt).toLocaleString() : '-';
    info.innerHTML = `<strong>${m.id}</strong> (${m.name})<div style="color:#94a3b8;font-size:11px;">${m.chunksX}x${m.chunksY} チャンク / 更新: ${updated}</div>`;
    const load = button('読込', async () => {
      if (await this.open(m.id, 'が見つかりません')) this.modal.style.display = 'none';
    });
    load.className = 'primary';
    const remove = button('削除', async () => {
      await deleteEditorOpfsMap(m.id);
      await this.refresh();
      this.host.showStatus(`OPFS マップ (${m.id}) を削除しました`);
    });
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:6px;';
    actions.append(load, remove);
    row.append(info, actions);
    return row;
  }
}

/**
 * 配布マップの一覧を取得して選択欄へ並べる（取得できなければ元の表示のまま）
 * @param select 選択欄
 */
async function listDistributedMaps(select: HTMLSelectElement): Promise<void> {
  const res = await fetch('./maps/v4/index.json');
  if (!res.ok) return;
  const catalog = (await res.json()) as Array<{ id: string; name: string }>;
  select.innerHTML =
    '<option value="">配布マップ(v4)を開く...</option>' +
    catalog.map((m) => `<option value="${m.id}">${m.id} (${m.name})</option>`).join('');
}

/**
 * 配布マップの選択欄を配線する
 * @param host 結果の伝え先
 */
function bindDistributedMaps(host: EditorMapFilesHost): void {
  const select = el<HTMLSelectElement>('preset-v3-select');
  void listDistributedMaps(select).catch(() => {});
  select.addEventListener('change', async () => {
    const mapId = select.value;
    if (!mapId) return;
    const loaded = await fetchDistributedMap(mapId);
    if (typeof loaded === 'number') {
      host.showStatus(`マップ ${mapId} の読込に失敗しました (HTTP ${loaded})`);
      return;
    }
    host.loadIntoEditor(loaded);
    host.onDistributedMapOpened(mapId);
    host.showStatus(`配布マップ(v4) (${mapId}) を読み込みました`);
  });
}

/**
 * 処理名: マップの保存・読み込みの配線
 *
 * 処理概要:
 * ドラフト（IndexedDB）・JSON ファイル・ブラウザ内の保存（OPFS）・配布マップの 4 通りを、上部のバーと管理画面へつなぐ
 *
 * 実装理由:
 * 保存先ごとの処理を、編集操作や描画の配線から切り離すため
 * @param host 結果の伝え先
 */
export function bindEditorMapFiles(host: EditorMapFilesHost): void {
  bindDraftAndJson(host);
  new OpfsMapPanel(host).bind();
  bindDistributedMaps(host);
}
