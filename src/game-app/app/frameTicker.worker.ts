/**
 * 一定の間隔で合図を送る Worker
 *
 * 画面のタイマーは、隠れている間 1 秒に 1 回まで減らされるが、Worker のタイマーは減らされない。
 */
setInterval(() => postMessage(null), 1000 / 60);
