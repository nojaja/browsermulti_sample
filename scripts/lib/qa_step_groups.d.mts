/** QA ステップ */
export interface QaStep {
  name: string;
  command: string;
  /** 同じ値が続くステップは同時に実行する */
  group?: string;
}

/** 同じ group が続くステップを、同時に実行する 1 組にまとめる */
export function groupSteps<T extends QaStep>(steps: T[]): T[][];

/** 組を順に、組の中は同時に実行する。失敗した組があれば、その組の結果を全て報告してから止める */
export function runStepGroups<T extends QaStep, R extends { code: number }>(
  groups: T[][],
  run: (step: T) => Promise<R>,
  report: (step: T, result: R) => void,
): Promise<boolean>;
