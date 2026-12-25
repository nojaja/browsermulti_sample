/** 元 mp3 上の切り出し区間（秒） */
export interface DeathLaughClip {
  index: number;
  startSec: number;
  endSec: number;
}

export const DEATH_LAUGH_CLIPS: DeathLaughClip[];

export function cutClip(samples: Float32Array, clip: DeathLaughClip, sampleRate: number): Float32Array;
