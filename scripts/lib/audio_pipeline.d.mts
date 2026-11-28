export function writeWav(
  outPath: string,
  samples: Float32Array,
  sampleRate?: number,
  numChannels?: number
): void;

export function measureLufs(samples: Float32Array, sampleRate?: number): number;

export function normalizeToLufs(
  samples: Float32Array,
  targetLufs: number,
  sampleRate?: number
): Float32Array;

export function makeSeamlessLoop(samples: Float32Array, fadeSamples?: number): Float32Array;

export function createRng(seed?: number): () => number;
