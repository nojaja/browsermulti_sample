/**
 * WebGL の資源とエラーを数える仕組みを、ページの処理より先に組み込む
 * ブラウザへ関数ごと渡して実行するため、外側の変数や import は使わない。結果は `window.__audit.snapshot()` で読む。
 * 大きさはテクスチャの形式と寸法からの推定値で、ドライバーが実際に確保する量とは異なる。
 */
export function installAuditProbe() {
  const proto = globalThis.WebGL2RenderingContext.prototype;
  const BUFFER_TARGET_ELEMENT = 34963;
  const TEXTURE_CUBE_MAP = 34067;
  const LINK_STATUS = 35714;
  const CUBE_FACES = 6;
  const DEFAULT_TEXEL_BYTES = 4;
  // 1 画素のバイト数（既定の 4 と異なる内部形式）: RGBA16F, RGB16F, RGBA32F, R8, RG8, DEPTH_COMPONENT16, DEPTH32F_STENCIL8
  const TEXEL_BYTES = { 34842: 8, 34843: 6, 34836: 16, 33321: 1, 33323: 2, 33189: 2, 36013: 8 };
  const states = new Set();
  const byContext = new WeakMap();
  const totals = { unexpectedLost: 0, linkErrors: 0, maxTextureSize: 0, contexts: 0 };
  let vertexArrayId = 0;

  /**
   * まだ確かめていないプログラムのリンク結果を調べる（本番ビルドは Three.js のエラー確認を行わないため、ここで調べる）
   * @param {WebGL2RenderingContext} gl 描画コンテキスト
   * @param {object} state コンテキストの記録
   * @param {Iterable<WebGLProgram>} programs 調べるプログラム
   */
  const checkLinks = (gl, state, programs) => {
    for (const program of programs) {
      if (!state.unchecked.delete(program) || gl.isContextLost()) continue;
      if (!gl.getProgramParameter(program, LINK_STATUS)) totals.linkErrors++;
    }
  };

  /**
   * コンテキストの記録を得る（初めてなら作り、喪失の監視も始める）
   * @param {WebGL2RenderingContext} gl 描画コンテキスト
   * @returns {object} 記録
   */
  const stateOf = (gl) => {
    const known = byContext.get(gl);
    if (known) return known;
    const state = {
      buffers: new Map(),
      textures: new Map(),
      renderbuffers: new Map(),
      bound: new Map(),
      unchecked: new Set(),
      unit: 0,
      vertexArray: 0,
      released: false,
    };
    byContext.set(gl, state);
    states.add(state);
    totals.contexts++;
    gl.canvas.addEventListener?.('webglcontextlost', () => {
      if (!state.released) totals.unexpectedLost++;
      // コンテキストごと破棄されたので、資源も残っていない
      states.delete(state);
    });
    return state;
  };

  /**
   * WebGL の関数を、元の処理の後に記録も行う関数へ置き換える
   * @param {string} name 関数名
   * @param {(state: object, args: unknown[], result: unknown, gl: WebGL2RenderingContext) => void} record 記録
   */
  const wrap = (name, record) => {
    const original = proto[name];
    if (!original) return;
    proto[name] = function (...args) {
      const result = original.apply(this, args);
      record(stateOf(this), args, result, this);
      return result;
    };
  };

  /**
   * テクスチャの 1 段分の大きさを記録する
   * @param {object} state コンテキストの記録
   * @param {number} target 書き込み先
   * @param {number} level ミップの段
   * @param {number} format 内部形式
   * @param {number[]} size 幅・高さ・枚数
   */
  const recordTexture = (state, target, level, format, [width, height, depth = 1]) => {
    const isCubeFace = target > TEXTURE_CUBE_MAP + 1 && target <= TEXTURE_CUBE_MAP + 1 + CUBE_FACES;
    const texture = state.bound.get(`texture${state.unit}:${isCubeFace ? TEXTURE_CUBE_MAP : target}`);
    if (!texture) return;
    const levels = state.textures.get(texture) ?? new Map();
    levels.set(`${target}:${level}`, width * height * depth * (TEXEL_BYTES[format] ?? DEFAULT_TEXEL_BYTES));
    state.textures.set(texture, levels);
    totals.maxTextureSize = Math.max(totals.maxTextureSize, width, height);
  };

  /**
   * 全ての段を一度に確保するテクスチャの大きさを記録する
   * @param {object} state コンテキストの記録
   * @param {number[]} args 書き込み先・段数・内部形式・幅・高さ・枚数
   */
  const recordStorage = (state, [target, levels, format, width, height, depth = 1]) => {
    const layers = target === TEXTURE_CUBE_MAP ? CUBE_FACES : depth;
    for (let level = 0; level < levels; level++) {
      recordTexture(state, target, level, format, [
        Math.max(1, width >> level),
        Math.max(1, height >> level),
        layers,
      ]);
    }
  };

  /**
   * バッファの束縛先のキーを得る（添字バッファの束縛は頂点配列ごとに持つ）
   * @param {object} state コンテキストの記録
   * @param {number} target 束縛先
   * @returns {string} キー
   */
  const bufferKey = (state, target) =>
    `buffer${target}:${target === BUFFER_TARGET_ELEMENT ? state.vertexArray : 0}`;

  const vertexArrays = new WeakMap();
  wrap('createVertexArray', (_state, _args, result) => vertexArrays.set(result, ++vertexArrayId));
  wrap('bindVertexArray', (state, [array]) => {
    state.vertexArray = array ? vertexArrays.get(array) : 0;
  });
  wrap('bindBuffer', (state, [target, buffer]) => state.bound.set(bufferKey(state, target), buffer));
  wrap('bufferData', (state, [target, data]) => {
    const buffer = state.bound.get(bufferKey(state, target));
    if (buffer) state.buffers.set(buffer, typeof data === 'number' ? data : (data?.byteLength ?? 0));
  });
  wrap('deleteBuffer', (state, [buffer]) => state.buffers.delete(buffer));
  wrap('activeTexture', (state, [unit]) => {
    state.unit = unit;
  });
  wrap('bindTexture', (state, [target, texture]) => state.bound.set(`texture${state.unit}:${target}`, texture));
  wrap('texImage2D', (state, args) => {
    const [target, level, format] = args;
    const FULL_ARGUMENTS = 9;
    const source = args[5];
    const size = args.length >= FULL_ARGUMENTS ? [args[3], args[4]] : [source.width, source.height];
    recordTexture(state, target, level, format, size);
  });
  wrap('texImage3D', (state, [target, level, format, width, height, depth]) =>
    recordTexture(state, target, level, format, [width, height, depth]),
  );
  wrap('texStorage2D', recordStorage);
  wrap('texStorage3D', recordStorage);
  wrap('deleteTexture', (state, [texture]) => state.textures.delete(texture));
  wrap('bindRenderbuffer', (state, [, renderbuffer]) => state.bound.set('renderbuffer', renderbuffer));
  const recordRenderbuffer = (state, samples, format, width, height) =>
    state.renderbuffers.set(
      state.bound.get('renderbuffer'),
      width * height * Math.max(1, samples) * (TEXEL_BYTES[format] ?? DEFAULT_TEXEL_BYTES),
    );
  wrap('renderbufferStorage', (state, [, format, width, height]) => recordRenderbuffer(state, 1, format, width, height));
  wrap('renderbufferStorageMultisample', (state, [, samples, format, width, height]) =>
    recordRenderbuffer(state, samples, format, width, height),
  );
  wrap('deleteRenderbuffer', (state, [renderbuffer]) => state.renderbuffers.delete(renderbuffer));
  wrap('linkProgram', (state, [program]) => state.unchecked.add(program));
  wrap('useProgram', (state, [program], _result, gl) => program && checkLinks(gl, state, [program]));
  wrap('getExtension', (state, [name], extension, gl) => {
    if (name !== 'WEBGL_lose_context' || !extension || Object.hasOwn(extension, 'loseContext')) return;
    const lose = extension.loseContext.bind(extension);
    // ゲーム自身による破棄（試合終了時）は、想定外の喪失と区別する
    extension.loseContext = () => {
      checkLinks(gl, state, [...state.unchecked]);
      state.released = true;
      lose();
    };
  });

  const deleteProgram = proto.deleteProgram;
  proto.deleteProgram = function (program) {
    checkLinks(this, stateOf(this), [program]);
    return deleteProgram.call(this, program);
  };

  /**
   * 現在残っている資源とエラーの数を得る
   * @returns {object} 資源の数・推定バイト数・エラーの数
   */
  const snapshot = () => {
    const sum = { textures: 0, buffers: 0, renderbuffers: 0, bytes: 0 };
    for (const state of states) {
      for (const levels of state.textures.values()) for (const bytes of levels.values()) sum.bytes += bytes;
      for (const bytes of [...state.buffers.values(), ...state.renderbuffers.values()]) sum.bytes += bytes;
      sum.textures += state.textures.size;
      sum.buffers += state.buffers.size;
      sum.renderbuffers += state.renderbuffers.size;
    }
    return { ...sum, ...totals };
  };
  globalThis.__audit = { snapshot };
}
