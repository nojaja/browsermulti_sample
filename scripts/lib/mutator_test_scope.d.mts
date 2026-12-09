export interface MutatorTestScopeOptions {
  testsDir?: string;
  srcDir?: string;
  testPattern?: RegExp;
}

export function listTestsNotReachingSrc(root: string, options?: MutatorTestScopeOptions): string[];
