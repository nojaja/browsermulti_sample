/**
 * プロシージャル合成（シンセ）検証用の AudioContext 代用。
 * 作成したノードを作成順に記録し、AudioParam のスケジュール呼び出し・接続先・開始/停止時刻・
 * 書き込まれたバッファ波形をそのまま読めるようにする。グローバルの AudioContext は差し替えない。
 */

/** AudioParam へのスケジュール呼び出し 1 件 */
export interface RecordedCall {
  method:
    | 'setValueAtTime'
    | 'linearRampToValueAtTime'
    | 'exponentialRampToValueAtTime'
    | 'setTargetAtTime'
    | 'cancelScheduledValues';
  /** 設定値（cancelScheduledValues では取り消し開始時刻） */
  value: number;
  time: number;
}

/** setValueCurveAtTime の呼び出し 1 件 */
export interface RecordedCurve {
  values: Float32Array;
  time: number;
  duration: number;
}

/** 値の代入とスケジュール呼び出しを記録する AudioParam */
export interface RecordedParam {
  value: number;
  calls: RecordedCall[];
  /** setValueCurveAtTime の呼び出し */
  curves: RecordedCurve[];
}

/** 書き込まれた波形を保持する AudioBuffer */
export interface RecordedBuffer {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  channels: Float32Array[];
  getChannelData(channel: number): Float32Array;
}

/** 記録したノードの種別 */
export type RecordedNodeKind =
  | 'gain'
  | 'filter'
  | 'panner'
  | 'oscillator'
  | 'source'
  | 'convolver'
  | 'shaper'
  | 'delay'
  | 'merger'
  | 'compressor';

/** 作成順に記録した音声ノード */
export interface RecordedNode {
  kind: RecordedNodeKind;
  type: string;
  targets: unknown[];
  gain: RecordedParam;
  frequency: RecordedParam;
  Q: RecordedParam;
  pan: RecordedParam;
  detune: RecordedParam;
  delayTime: RecordedParam;
  /** disconnect されたか */
  disconnected: boolean;
  startTime: number | null;
  stopTime: number | null;
  buffer: RecordedBuffer | null;
  curve: Float32Array | null;
  oversample: string;
}

/**
 * スケジュール呼び出しを記録する AudioParam を作る
 * @param value 初期値
 * @returns 記録付きパラメータ
 */
function recordedParam(value: number): RecordedParam {
  const param: RecordedParam = { value, calls: [], curves: [] };
  for (const method of [
    'setValueAtTime',
    'linearRampToValueAtTime',
    'exponentialRampToValueAtTime',
    'setTargetAtTime',
  ] as const) {
    Object.assign(param, {
      /**
       * 呼び出しを記録する
       * @param v 値
       * @param time 時刻
       */
      [method]: (v: number, time: number) => {
        param.calls.push({ method, value: v, time });
      },
    });
  }
  Object.assign(param, {
    /**
     * 取り消しを記録する
     * @param time 取り消し開始時刻
     */
    cancelScheduledValues: (time: number) => {
      param.calls.push({ method: 'cancelScheduledValues', value: time, time });
    },
    /**
     * 値カーブの予約を記録する
     * @param values 値の列
     * @param time 開始時刻
     * @param duration 長さ
     */
    setValueCurveAtTime: (values: Float32Array, time: number, duration: number) => {
      param.curves.push({ values, time, duration });
    },
  });
  return param;
}

/**
 * 記録付きの音声ノードを作る
 * @param kind ノード種別
 * @param nodes 記録先
 * @returns 記録付きノード
 */
function recordedNode(kind: RecordedNodeKind, nodes: RecordedNode[]): RecordedNode {
  const node: RecordedNode = {
    kind,
    type: '',
    targets: [],
    gain: recordedParam(1),
    frequency: recordedParam(0),
    Q: recordedParam(1),
    pan: recordedParam(0),
    detune: recordedParam(0),
    delayTime: recordedParam(0),
    disconnected: false,
    startTime: null,
    stopTime: null,
    buffer: null,
    curve: null,
    oversample: 'none',
  };
  // コンプレッサーの設定値
  for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release'])
    Object.assign(node, { [key]: recordedParam(0) });
  Object.assign(node, {
    /**
     * 接続先を記録する
     * @param target 接続先ノードまたは AudioParam
     * @returns 接続先（連結用）
     */
    connect: (target: unknown) => {
      node.targets.push(target);
      return target;
    },
    /**
     * 切断を記録する（接続先を指定したときは、その接続だけを外す）
     * @param target 接続先
     */
    disconnect: (target?: unknown) => {
      if (target === undefined) node.disconnected = true;
      else node.targets = node.targets.filter((t) => t !== target);
    },
    /** @param t 開始時刻 */
    start: (t: number) => {
      node.startTime = t;
    },
    /** @param t 停止時刻 */
    stop: (t: number) => {
      node.stopTime = t;
    },
  });
  nodes.push(node);
  return node;
}

/**
 * 波形を保持する AudioBuffer を作る
 * @param channels チャンネル数
 * @param length サンプル数
 * @param sampleRate サンプルレート
 * @returns バッファ
 */
function recordedBuffer(channels: number, length: number, sampleRate: number): RecordedBuffer {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    numberOfChannels: channels,
    length,
    sampleRate,
    channels: data,
    /**
     * @param channel チャンネル番号
     * @returns 波形データ
     */
    getChannelData: (channel: number) => data[channel],
  };
}

/**
 * 記録付きの AudioContext 代用を作る
 * @param sampleRate サンプルレート [Hz]
 * @param currentTime 現在時刻 [s]
 * @returns AudioContext として渡せる代用・作成ノード・作成バッファ・出力先
 */
export function createRecordingAudioContext(sampleRate: number, currentTime = 0) {
  const nodes: RecordedNode[] = [];
  const buffers: RecordedBuffer[] = [];
  const destination = { name: 'destination' };
  /**
   * 種別を指定して記録付きノードを作る
   * @param kind ノード種別
   * @param type 初期の type
   * @returns ノード作成関数
   */
  const make =
    (kind: RecordedNodeKind, type = '') =>
    () => {
      const node = recordedNode(kind, nodes);
      node.type = type;
      return node;
    };
  const ctx = {
    sampleRate,
    currentTime,
    createGain: make('gain'),
    createBiquadFilter: make('filter', 'lowpass'),
    createStereoPanner: make('panner'),
    createOscillator: make('oscillator', 'sine'),
    createBufferSource: make('source'),
    createConvolver: make('convolver'),
    createWaveShaper: make('shaper'),
    createDelay: make('delay'),
    createChannelMerger: make('merger'),
    createDynamicsCompressor: make('compressor'),
    /**
     * @param channels チャンネル数
     * @param length サンプル数
     * @param rate サンプルレート
     * @returns 波形を保持するバッファ
     */
    createBuffer: (channels: number, length: number, rate: number) => {
      const buf = recordedBuffer(channels, length, rate);
      buffers.push(buf);
      return buf;
    },
  };
  return {
    ctx: ctx as unknown as AudioContext,
    destination: destination as unknown as AudioNode,
    nodes,
    buffers,
    /**
     * 種別でノードを絞り込む
     * @param kind ノード種別
     * @returns 該当ノード（作成順）
     */
    ofKind: (kind: RecordedNodeKind) => nodes.filter((n) => n.kind === kind),
  };
}

/** createRecordingAudioContext の戻り値 */
export type RecordingAudio = ReturnType<typeof createRecordingAudioContext>;
