// @vitest-environment happy-dom
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { bindExclusiveButtons, bindPlaceMenu } from '../../src/editor/EditorButtonGroups';
import { bindEditorMapFiles } from '../../src/editor/EditorMapFiles';
import { listEditorOpfsMaps, saveEditorOpfsMap } from '../../src/editor/EditorOpfsController';
import { createInitialSampleProject } from '../../src/editor/EditorSampleProject';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import {
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../src/map/storage/opfsMapStorage';
import { packV4MapTarGz } from '../../src/map/storage/v4TarGz';
import { bindDuringTest } from '../helpers/app/documentListeners';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** 編集画面（editor.html）の本体 */
const PAGE = fs
  .readFileSync('editor.html', 'utf8')
  .replace(/^[\s\S]*<body[^>]*>/, '')
  .replace(/<script[^>]*><\/script>/, '');

/** 保存したマップの一覧（管理画面） */
const LIST = '#opfs-map-list';
/** 保存したマップの選択欄 */
const SAVED = '#opfs-map-select';
/** 配布マップの選択欄 */
const PRESETS = '#preset-v3-select';

/** 編集画面への通知を起きた順に記録した文 */
let log: string[];
let store: MapEditorStore;
/** 配布マップの一覧と本体の返し方 */
let responses: Record<string, unknown>;

/**
 * 画面の要素
 * @param selector セレクタ
 * @returns 要素
 */
const q = <T extends HTMLElement = HTMLElement>(selector: string): T => document.querySelector(selector) as T;

/**
 * 指定 ID のマップ
 * @param id ID
 * @param name 名前
 * @returns マップ
 */
function mapOf(id: string, name = '町'): MapProject {
  const p = createTestMapProject({ chunksX: 2, chunksY: 1 });
  Object.assign(p, { id });
  Object.assign(p.spec, { id, name });
  return p;
}

/**
 * 記録がこの行数になるまで待つ
 * @param lines 期待する記録
 */
async function expectLog(...lines: string[]): Promise<void> {
  await vi.waitFor(() => expect(log.length).toBeGreaterThanOrEqual(lines.length));
  expect(log).toEqual(lines);
  log = [];
}

/**
 * 選択欄で選ぶ
 * @param selector 選択欄
 * @param value 値
 */
function choose(selector: string, value: string): void {
  const select = q<HTMLSelectElement>(selector);
  select.value = value;
  select.dispatchEvent(new Event('change'));
}

/** 編集画面へ配線し、最初の一覧の表示を待つ */
async function start(): Promise<void> {
  bindEditorMapFiles({
    store,
    loadIntoEditor: vi.fn((p: MapProject) => log.push(`load ${p.spec.id}`)),
    showStatus: vi.fn((text: string) => log.push(text)),
    onDistributedMapOpened: vi.fn((id: string) => log.push(`opened ${id}`)),
  });
  await vi.waitFor(() => expect(q(LIST).childElementCount).toBeGreaterThan(0));
  await vi.waitFor(() => expect(fetch).toHaveResolved());
  await Promise.resolve();
}

beforeEach(() => {
  log = [];
  store = new MapEditorStore(mapOf('town'));
  document.body.innerHTML = PAGE;
  setV4MapStorageAdapter(new InMemoryMapFsAdapter());
  responses = { './maps/v4/index.json': { ok: false } };
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve(responses[url] ?? { ok: false, status: 404 })),
  );
});

afterEach(() => {
  resetV4MapStorageAdapter();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ドラフトと JSON', () => {
  it('ドラフトの保存と読み込みの結果を伝える', async () => {
    await start();
    vi.spyOn(store, 'saveDraftToIndexedDb').mockResolvedValue(undefined as never);
    const load = vi.spyOn(MapEditorStore, 'loadDraftFromIndexedDb').mockResolvedValueOnce(null);
    q('#btn-save-draft').click();
    await expectLog('IndexedDB へドラフトを保存しました');
    q('#btn-load-draft').click();
    await expectLog('保存されたドラフトがありません');
    load.mockResolvedValueOnce(mapOf('draft'));
    q('#btn-load-draft').click();
    await expectLog('load draft');
  });

  it('書き出した JSON を、そのまま読み込める', async () => {
    await start();
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => `blob:${blobs.push(b as Blob)}`);
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(`${this.download} ${this.href}`);
    });
    q('#btn-export-json').click();
    expect(saved).toEqual(['map_project_v3.json blob:1']);
    expect(blobs[0].type).toBe('application/json');

    const input = q<HTMLInputElement>('#file-import');
    const opened = vi.spyOn(input, 'click').mockImplementation(vi.fn());
    q('#btn-import-json').click();
    expect(opened).toHaveBeenCalledOnce();
    input.dispatchEvent(new Event('change'));
    const text = await blobs[0].text();
    Object.defineProperty(input, 'files', { value: [{ text: vi.fn(() => Promise.resolve(text)) }] });
    input.dispatchEvent(new Event('change'));
    await expectLog('load town');
  });
});

describe('ブラウザ内（OPFS）の保存', () => {
  it('保存すると一覧に加わって選ばれ、選び直すと読み込む', async () => {
    await start();
    expect(q(LIST).innerHTML).toBe('<div style="color: #94a3b8;">OPFS に保存されたマップはまだありません。</div>');
    q('#btn-save-opfs').click();
    await expectLog('OPFS にマップ (town) を保存しました');
    const select = q<HTMLSelectElement>(SAVED);
    expect([...select.options].map((o) => [o.value, o.textContent])).toEqual([
      ['', 'OPFSマップ一覧 (1件)...'],
      ['town', 'town (町 / 2x1)'],
    ]);
    expect(select.value).toBe('town');
    choose(SAVED, 'town');
    await expectLog('load town', 'OPFS マップ (town) を読み込みました');
    choose(SAVED, '');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    choose(SAVED, 'town');
    await expectLog('OPFS マップ (town) の読込に失敗しました');
  });

  it('管理画面では、名前を付けて保存すると編集中のマップの ID も変わる', async () => {
    await start();
    const modal = q('#opfs-modal');
    q('#btn-opfs-manager').click();
    await vi.waitFor(() => expect(modal.style.display).toBe('flex'));
    const saveId = q<HTMLInputElement>('#opfs-save-id');
    expect(saveId.value).toBe('town');
    saveId.value = 'my town';
    q('#btn-opfs-save-as').click();
    await expectLog('OPFS にマップ (my_town) を保存しました');
    expect([store.getProject().id, store.getProject().spec.id]).toEqual(['my_town', 'my_town']);
    expect(q<HTMLSelectElement>(SAVED).value).toBe('my_town');
    q('#btn-opfs-close').click();
    expect(modal.style.display).toBe('none');
  });

  it('管理画面の一覧から読み込むと閉じ、削除すると一覧から消える', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    await saveEditorOpfsMap(mapOf('a', 'A 町'));
    await saveEditorOpfsMap(mapOf('b', 'B 町'));
    await start();
    const modal = q('#opfs-modal');
    modal.style.display = 'flex';
    const rows = [...q(LIST).children].map((r) => [
      r.querySelector('strong')?.textContent,
      [...r.querySelectorAll('button')].map((b) => `${b.textContent}/${b.className}`),
    ]);
    expect(rows).toEqual([
      ['a', ['読込/primary', '削除/']],
      ['b', ['読込/primary', '削除/']],
    ]);
    const first = q('#opfs-map-list > div');
    const updated = new Date(1_700_000_000_000).toLocaleString();
    expect(first.outerHTML.replace(updated, '日時')).toMatchSnapshot();
    q('#opfs-map-list button').click();
    await expectLog('load a', 'OPFS マップ (a) を読み込みました');
    expect(modal.style.display).toBe('none');

    modal.style.display = 'flex';
    const [reload, remove] = first.querySelectorAll('button');
    remove.click();
    await expectLog('OPFS マップ (a) を削除しました');
    expect((await listEditorOpfsMaps()).map((m) => m.id)).toEqual(['b']);
    expect(q(LIST).children).toHaveLength(1);
    reload.click();
    await expectLog('OPFS マップ (a) が見つかりません');
    expect(modal.style.display).toBe('flex');
  });

  it('更新日時の無いマップは「-」と表示する', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(0);
    await saveEditorOpfsMap(mapOf('old'));
    await start();
    expect(q(LIST).textContent).toContain('更新: -');
  });
});

describe('配布マップ', () => {
  it('一覧を選択欄に並べ、選ぶと開く', async () => {
    responses['./maps/v4/index.json'] = {
      ok: true,
      json: vi.fn(() =>
        Promise.resolve([
          { id: 'shibuya', name: '渋谷' },
          { id: 'gone', name: '欠番' },
        ]),
      ),
    };
    const bytes = packV4MapTarGz(mapOf('shibuya'));
    responses['./maps/v4/shibuya.tar.gz'] = { ok: true, arrayBuffer: vi.fn(() => Promise.resolve(bytes)) };
    await start();
    const select = q<HTMLSelectElement>(PRESETS);
    await vi.waitFor(() => expect(select.options).toHaveLength(3));
    expect([...select.options].map((o) => [o.value, o.textContent])).toEqual([
      ['', '配布マップ(v4)を開く...'],
      ['shibuya', 'shibuya (渋谷)'],
      ['gone', 'gone (欠番)'],
    ]);
    choose(PRESETS, 'shibuya');
    await expectLog('load shibuya', 'opened shibuya', '配布マップ(v4) (shibuya) を読み込みました');
    choose(PRESETS, 'gone');
    await expectLog('マップ gone の読込に失敗しました (HTTP 404)');
    vi.mocked(fetch).mockClear();
    choose(PRESETS, '');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('一覧を取得できないときは、元の表示のままにする', async () => {
    const before = q(PRESETS).innerHTML;
    await start();
    expect(q(PRESETS).innerHTML).toBe(before);
    expect(log).toEqual([]);
  });
});

describe('ボタンの部品', () => {
  it('押したボタンだけを選択表示にして、その値を伝える', () => {
    const chosen: string[] = [];
    bindExclusiveButtons(
      'data-elev-shape',
      vi.fn((v: string) => chosen.push(v)),
    );
    const buttons = [...document.querySelectorAll<HTMLElement>('[data-elev-shape]')];
    for (const b of [buttons[1], buttons[1], buttons[0]]) b.click();
    expect(chosen).toEqual(['rect', 'rect', 'ellipse']);
    expect(buttons.map((b) => b.classList.contains('active'))).toEqual([true, false]);
  });

  it('配置ボタンの下に描画方式のメニューを開き、選ぶと配置対象と一緒に伝えて閉じる', () => {
    const chosen: string[] = [];
    const menu = q('#connector-menu');
    const onChoose = vi.fn((place: string, item: string) => chosen.push(`${place} ${item}`));
    const close = bindDuringTest(() => bindPlaceMenu('data-place-kind', menu, 'data-connector', onChoose));
    const [road, , railway] = document.querySelectorAll<HTMLElement>('[data-place-kind]');
    /**
     * メニューの項目（同じワーカーで先に動いたテストのメニューを拾わないよう、このメニューの中だけを探す）
     * @param selector セレクタ
     * @returns 項目
     */
    const item = (selector: string) => menu.querySelector(selector) as HTMLElement;
    /**
     * メニューが開いているか
     * @returns 開いていれば true
     */
    const isOpen = () => menu.classList.contains('open');
    road.click();
    expect([isOpen(), menu.parentElement === road.parentElement]).toEqual([true, true]);
    railway.click();
    expect([isOpen(), menu.parentElement === railway.parentElement]).toEqual([true, true]);
    railway.click();
    expect(isOpen()).toBe(false);
    railway.click();
    item('[data-connector=spline]').click();
    expect([isOpen(), chosen]).toEqual([false, ['railway spline']]);
    // 駅は鉄道配置のときだけ選べる
    const station = item('[data-place-as=station][data-connector=line]');
    road.click();
    expect(station.style.display).toBe('none');
    railway.click();
    expect(station.style.display).toBe('');
    station.click();
    expect(chosen).toEqual(['railway spline', 'station line']);
    road.click();
    document.body.click();
    expect(isOpen()).toBe(false);
    road.click();
    close();
    expect(isOpen()).toBe(false);
  });
});

describe('起動時のサンプル', () => {
  it('6×6 チャンクの平らな土地に、交差点から伸びる 3 本の道路を置く', () => {
    const { terrainCells, ...rest } = createInitialSampleProject();
    expect(terrainCells).toHaveLength(48 * 48);
    expect(new Set(terrainCells.map((c) => JSON.stringify(c)))).toEqual(
      new Set(['{"z":0,"slopeEast":true,"slopeSouth":true}']),
    );
    expect(rest).toMatchSnapshot();
  });
});
