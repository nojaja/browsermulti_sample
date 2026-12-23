export interface MutatorTestScopeOptions {
  testsDir?: string;
  srcDir?: string;
  testPattern?: RegExp;
}

/** 調査用の一時テストに一致するグロブ */
export const TEMPORARY_TEST_GLOB: string;

export function listTestsNotReachingSrc(root: string, options?: MutatorTestScopeOptions): string[];
