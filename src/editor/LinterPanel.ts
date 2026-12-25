import type { MapProject } from '../domain/schema/mapSchema';
import { collectLinterIssues, type LinterIssue } from './GraphEditOps';

/** 編集が止まってから検証するまでの時間 [ms] */
const LINT_DELAY_MS = 300;

/**
 * 検証結果が変わらないマップか（編集のたびに変わった配列だけが作り直されるので、参照で比べる）
 * @param a マップ
 * @param b マップ
 * @returns 道路・標高・横の大きさが同じなら true
 */
function hasSameRoads(a: MapProject, b: MapProject): boolean {
  return (
    a.nodes === b.nodes && a.edges === b.edges && a.terrainCells === b.terrainCells && a.spec.chunksX === b.spec.chunksX
  );
}

/** 静的検証の指摘の一覧。道路か標高が変わったときだけ、編集が止まってから検証し直す */
export class LinterPanel {
  /** 検証した、または検証を待っているマップ */
  private target: MapProject | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /**
   * 表示先とクリックの伝え先を保持する
   * @param list 指摘を並べる要素
   * @param onPick 指摘をクリックしたときの処理
   */
  constructor(
    private readonly list: HTMLElement,
    private readonly onPick: (issue: LinterIssue) => void,
  ) {}

  /**
   * 処理名: 指摘の更新
   *
   * 処理概要:
   * 初回はすぐに検証し、以降は道路・標高が変わったときだけ、変化が止まってから検証する
   *
   * 実装理由:
   * 検証は道路全体の計算なので、視点移動や線のドラッグの 1 コマごとに行うと操作が重くなるため
   * @param project 現在のマップ
   */
  update(project: MapProject): void {
    const prev = this.target;
    if (prev && hasSameRoads(prev, project)) return;
    this.target = project;
    if (!prev) {
      this.show(project);
      return;
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(project), LINT_DELAY_MS);
  }

  /**
   * 検証して指摘を並べる
   * @param project 検証するマップ
   */
  private show(project: MapProject): void {
    const issues = collectLinterIssues(project);
    this.list.innerHTML = issues.length === 0 ? '<div style="color:#10b981;">問題なし</div>' : '';
    for (const issue of issues) {
      const div = document.createElement('div');
      div.className = `linter-item ${issue.severity}`;
      div.textContent = `[${issue.code}] ${issue.msg} (${Math.round(issue.x)}, ${Math.round(issue.y)})`;
      div.addEventListener('click', () => this.onPick(issue));
      this.list.appendChild(div);
    }
  }
}
