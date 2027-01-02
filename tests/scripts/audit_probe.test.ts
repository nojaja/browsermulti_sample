import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type AuditSnapshot, installAuditProbe } from '../../scripts/lib/audit_probe.mjs';

const TEXTURE_2D = 3553;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const RGBA8 = 32856;
const RGBA16F = 34842;

/** 記録の対象になる関数だけを持つ、偽の描画コンテキスト */
class FakeGl {
  canvas = new EventTarget();
  lost = false;
  linked = true;
  /** @returns 喪失したか */
  isContextLost = () => this.lost;
}
const NO_OP_NAMES = [
  'bindVertexArray',
  'bindBuffer',
  'bufferData',
  'deleteBuffer',
  'activeTexture',
  'bindTexture',
  'texImage2D',
  'texStorage2D',
  'deleteTexture',
  'bindRenderbuffer',
  'renderbufferStorage',
  'renderbufferStorageMultisample',
  'deleteRenderbuffer',
  'linkProgram',
  'useProgram',
  'deleteProgram',
];

/** 組み込み後に使う関数を持つコンテキスト */
type Gl = FakeGl & Record<string, (...args: unknown[]) => unknown>;

/**
 * 偽の WebGL2 を用意して記録の仕組みを組み込み、コンテキストを作る
 * @returns コンテキスト
 */
function setup(): Gl {
  /** 試験ごとに作り直す、関数を置き換えてよいコンテキスト */
  class Context extends FakeGl {}
  const proto = Context.prototype as unknown as Record<string, unknown>;
  for (const name of NO_OP_NAMES) proto[name] = vi.fn();
  proto.createVertexArray = vi.fn(() => ({}));
  proto.getProgramParameter = vi.fn(function (this: FakeGl) {
    return this.linked;
  });
  proto.getExtension = vi.fn(function (this: FakeGl) {
    return Object.create({
      /** コンテキストを失わせ、ブラウザと同じ通知を出す */
      loseContext: () => {
        this.lost = true;
        this.canvas.dispatchEvent(new Event('webglcontextlost'));
      },
    });
  });
  vi.stubGlobal('WebGL2RenderingContext', Context);
  installAuditProbe();
  return new Context() as Gl;
}

/**
 * 記録を読む
 * @returns 資源とエラーの数
 */
function snapshot(): AuditSnapshot {
  return (globalThis as unknown as { __audit: { snapshot(): AuditSnapshot } }).__audit.snapshot();
}

describe('WebGL の資源とエラーの記録（監査 B・C）', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as Record<string, unknown>).__audit;
  });

  it('テクスチャは形式と寸法から大きさを求め、作り直しは足さず、削除で 0 に戻す', () => {
    const gl = setup();
    const texture = {};
    gl.bindTexture(TEXTURE_2D, texture);
    gl.texStorage2D(TEXTURE_2D, 2, RGBA16F, 4, 2);
    expect(snapshot()).toMatchObject({ textures: 1, bytes: (4 * 2 + 2 * 1) * 8, maxTextureSize: 4 });
    gl.texImage2D(TEXTURE_2D, 0, RGBA8, 0, 0, { width: 2, height: 2 });
    gl.texImage2D(TEXTURE_2D, 1, RGBA8, 1, 1, 0, 0, 0, null);
    expect(snapshot()).toMatchObject({ textures: 1, bytes: (4 + 1) * 4 });
    gl.deleteTexture(texture);
    expect(snapshot()).toMatchObject({ textures: 0, bytes: 0 });
  });

  it('添字バッファは頂点配列ごとの束縛で数える', () => {
    const gl = setup();
    const [vertices, indices, otherIndices] = [{}, {}, {}];
    const array = gl.createVertexArray();
    gl.bindBuffer(ARRAY_BUFFER, vertices);
    gl.bindBuffer(ELEMENT_ARRAY_BUFFER, indices);
    gl.bindVertexArray(array);
    gl.bindBuffer(ELEMENT_ARRAY_BUFFER, otherIndices);
    gl.bindVertexArray(null);
    gl.bufferData(ELEMENT_ARRAY_BUFFER, new Uint16Array(3));
    gl.bufferData(ARRAY_BUFFER, 100);
    expect(snapshot()).toMatchObject({ buffers: 2, bytes: 106 });
    gl.deleteBuffer(otherIndices);
    expect(snapshot().buffers).toBe(2);
    gl.deleteBuffer(indices);
    expect(snapshot()).toMatchObject({ buffers: 1, bytes: 100 });
  });

  it('レンダーバッファは標本数を掛ける', () => {
    const gl = setup();
    const renderbuffer = {};
    gl.bindRenderbuffer(0, renderbuffer);
    gl.renderbufferStorageMultisample(0, 4, RGBA8, 2, 2);
    expect(snapshot()).toMatchObject({ renderbuffers: 1, bytes: 64 });
    gl.renderbufferStorage(0, RGBA8, 2, 2);
    expect(snapshot().bytes).toBe(16);
    gl.deleteRenderbuffer(renderbuffer);
    expect(snapshot().renderbuffers).toBe(0);
  });

  it('リンクに失敗したプログラムを、使ったとき・消したときに 1 回だけ数える', () => {
    const gl = setup();
    gl.linked = false;
    const [used, unused] = [{}, {}];
    gl.linkProgram(used);
    gl.linkProgram(unused);
    gl.useProgram(used);
    gl.useProgram(used);
    gl.useProgram(null);
    expect(snapshot().linkErrors).toBe(1);
    gl.deleteProgram(unused);
    gl.deleteProgram(used);
    expect(snapshot().linkErrors).toBe(2);
  });

  it('ゲーム自身が手放した場合は喪失と数えず、残っていた資源も無くなったとみなす', () => {
    const gl = setup();
    gl.bindTexture(TEXTURE_2D, {});
    gl.texStorage2D(TEXTURE_2D, 1, RGBA8, 1, 1);
    (gl.getExtension('WEBGL_lose_context') as { loseContext(): void }).loseContext();
    expect(snapshot()).toMatchObject({ unexpectedLost: 0, textures: 0, bytes: 0, contexts: 1 });
  });

  it('それ以外の喪失は、想定外として数える', () => {
    const gl = setup();
    gl.bindTexture(TEXTURE_2D, {});
    gl.canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(snapshot().unexpectedLost).toBe(1);
  });
});
