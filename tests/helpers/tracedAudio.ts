import { installObservedAudio } from './observedAudio';

/** AudioParam に対する操作の記録（メソッド名・値・時刻） */
export interface ParamCall {
  method: string;
  value: number;
  time?: number;
}

/** 値の代入とスケジュール操作を記録する AudioParam */
export interface TracedParam {
  value: number;
  /** value への代入履歴 */
  assigned: number[];
  /** setTargetAtTime などの呼び出し履歴 */
  calls: ParamCall[];
}

/** 接続先・切断・停止を記録する音声ノード */
export interface TracedNode {
  kind: 'gain' | 'filter' | 'panner' | 'oscillator' | 'source' | 'effect';
  /** connect した接続先（ノードまたは AudioParam） */
  targets: unknown[];
  disconnected: boolean;
  stopped?: boolean;
  started?: boolean;
  startTime?: number;
  stopTime?: number;
  startOffset?: number;
  type?: string;
  loop?: boolean;
  buffer?: { url?: string; duration?: number; length?: number; sampleRate?: number } | null;
  gain: TracedParam;
  frequency: TracedParam;
  Q: TracedParam;
  pan: TracedParam;
  playbackRate: TracedParam;
}

const SCHEDULE_METHODS = [
  'setTargetAtTime',
  'setValueAtTime',
  'linearRampToValueAtTime',
  'exponentialRampToValueAtTime',
] as const;

/**
 * AudioParam の代用に代入・スケジュール操作の記録を追加する
 * @param param - 記録を追加するパラメータ
 */
function traceParam(param: Record<string, unknown>): void {
  let current = Number(param.value);
  const assigned: number[] = [];
  const calls: ParamCall[] = [];
  Object.defineProperty(param, 'value', {
    /** @returns 現在値 */
    get: () => current,
    /** @param v - 代入値 */
    set: (v: number) => {
      current = v;
      assigned.push(v);
    },
    configurable: true,
  });
  param.assigned = assigned;
  param.calls = calls;
  for (const method of SCHEDULE_METHODS) {
    /**
     * 呼び出しを記録し、値を変える操作は現在値へ反映する
     * @param value - 設定値
     * @param time - 時刻
     */
    param[method] = (value: number, time?: number) => {
      calls.push({ method, value, time });
      if (method === 'setTargetAtTime' || method === 'setValueAtTime') current = value;
    };
  }
}

/**
 * ノードへ接続・切断・停止の記録を追加する
 * @param kind - ノード種別
 * @param node - 記録を追加するノード
 * @param nodes - 作成したノードの記録先
 * @returns 同じノード
 */
function traceNode<T>(kind: TracedNode['kind'], node: T, nodes: TracedNode[]): T {
  const n = node as unknown as Record<string, unknown> & TracedNode;
  n.kind = kind;
  n.targets = [];
  n.disconnected = false;
  /**
   * 接続先を記録する
   * @param target - 接続先
   * @returns 接続先
   */
  n.connect = (target: unknown) => {
    n.targets.push(target);
    return target;
  };
  /** 切断を記録する */
  n.disconnect = () => {
    n.disconnected = true;
  };
  for (const key of ['gain', 'frequency', 'Q', 'pan', 'playbackRate'] as const) {
    const p = n[key] as unknown as Record<string, unknown> | undefined;
    if (p && typeof p === 'object' && 'setValueAtTime' in p) traceParam(p);
  }
  nodes.push(n);
  return node;
}

/**
 * 発振器へ開始・停止フラグの記録を追加する
 * @param node - 発振器
 */
function traceOscillatorLifecycle(node: Record<string, unknown>): void {
  const start = node.start as (t?: number) => void;
  const stop = node.stop as (t?: number) => void;
  /** @param t - 開始時刻 */
  node.start = (t?: number) => {
    node.started = true;
    start(t);
  };
  /** @param t - 停止時刻 */
  node.stop = (t?: number) => {
    node.stopped = true;
    stop(t);
  };
}

/**
 * 音声グラフの接続・切断・パラメータ操作をすべて記録する AudioContext と fetch へ差し替える
 * @param deferred - 読み込みを保留する URL の判定（release まで完了しない）
 * @returns 記録と差し替え操作
 */
export function installTracedAudio(deferred?: (url: string) => boolean) {
  const observed = installObservedAudio(deferred);
  const nodes: TracedNode[] = [];
  const contexts: AudioContext[] = [];
  const Base = globalThis.AudioContext;

  /** 作成したノードをすべて記録する AudioContext */
  class TracedAudioContext extends Base {
    /** 作成した AudioContext を記録する */
    constructor() {
      super();
      contexts.push(this);
    }
    /** @returns 記録付きゲイン */
    override createGain() {
      return traceNode('gain', super.createGain(), nodes);
    }
    /** @returns 記録付きフィルタ */
    override createBiquadFilter() {
      return traceNode('filter', super.createBiquadFilter(), nodes);
    }
    /** @returns 記録付きパンナー */
    override createStereoPanner() {
      return traceNode('panner', super.createStereoPanner(), nodes);
    }
    /** @returns 記録付き発振器 */
    override createOscillator() {
      const osc = super.createOscillator();
      traceOscillatorLifecycle(osc as unknown as Record<string, unknown>);
      return traceNode('oscillator', osc, nodes);
    }
    /** @returns 記録付き音源 */
    override createBufferSource() {
      return traceNode('source', super.createBufferSource(), nodes);
    }
    /** @returns 記録付きコンボルバ（歩行者用音響信号の残響） */
    override createConvolver() {
      return traceNode('effect', { buffer: null } as unknown as ConvolverNode, nodes);
    }
    /** @returns 記録付きウェーブシェイパ（歩行者用音響信号の歪み） */
    override createWaveShaper() {
      return traceNode('effect', { curve: null, oversample: 'none' } as unknown as WaveShaperNode, nodes);
    }
  }

  globalThis.AudioContext = TracedAudioContext;
  return {
    ...observed,
    nodes,
    contexts,
    /**
     * 種別でノードを絞り込む
     * @param kind - ノード種別
     * @returns 該当ノード（作成順）
     */
    ofKind(kind: TracedNode['kind']): TracedNode[] {
      return nodes.filter((n) => n.kind === kind);
    },
    /**
     * 指定 URL のバッファを再生する音源を返す
     * @param url - 音源 URL の一部
     * @returns 該当する音源（作成順）
     */
    sourcesOf(url: string): TracedNode[] {
      return nodes.filter((n) => n.kind === 'source' && n.buffer?.url?.includes(url));
    },
  };
}

/**
 * private フィールドに保持された音声ノードを記録付きノードとして読む
 * @param owner - フィールドを持つオブジェクト
 * @param field - フィールド名
 * @returns 記録付きノード
 */
export function nodeOf(owner: object, field: string): TracedNode {
  return (owner as Record<string, TracedNode>)[field];
}

/**
 * 以降の fetch を、指定のバイト列を返す応答（省略時は取得失敗の応答）へ差し替える。
 * installTracedAudio の restore で元の fetch に戻る。
 * @param bytes - 返すバイト列（省略時は ok: false）
 */
export function stubAudioFetch(bytes?: ArrayBuffer): void {
  const response = {
    ok: bytes !== undefined,
    /** @returns 取得したバイト列 */
    arrayBuffer: async () => bytes ?? new ArrayBuffer(0),
  };
  /** @returns 固定の応答 */
  const fetchStub = async () => response;
  (globalThis as Record<string, unknown>).fetch = fetchStub;
}

/** installTracedAudio の戻り値 */
export type TracedAudio = ReturnType<typeof installTracedAudio>;
