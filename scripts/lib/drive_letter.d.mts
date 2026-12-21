export declare function upperDriveLetter(p: string): string;
export declare const DRIVE_RELAUNCH_ENV: string;
export declare function planUpperDriveRelaunch(proc: {
  platform: string;
  execArgv: readonly string[];
  argv: readonly string[];
  cwd: string;
  env: Record<string, string | undefined>;
}): { args: string[]; cwd: string } | null;
export declare function relaunchVitestWithUpperDriveIfNeeded(): void;
