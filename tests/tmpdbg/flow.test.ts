// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { GameApp } from '../../src/app/GameApp';
import { WorldState } from '../../src/game/WorldState';
it('flow', () => {
  document.body.innerHTML = '<div id="app"></div>';
  const app = new GameApp(document.getElementById('app') as HTMLElement);
  const a = app as any;
  const cfg = { mode: 'points', mapId: 'shibuya', targetValue: 50000, timeLimitSec: 300, copsEnabled: false, maxWantedLevel: 4 };
  a.hiddenMode = true;
  a.isMultiplayerHost = true;
  a.world = new WorldState(cfg as any, { seed: 1 });
  a.world.addPlayer('p1', 'Host', false);
  a.matchSeed = 1;
  a.beginReplayRecording(true, cfg, [], 0);
  console.log('recorder', !!a.replayRecorder);
  a.showResultScreen();
  console.log('btn', !!document.querySelector('#btn-replay-download'), 'pending', !!a.pendingReplay);
  expect(document.querySelector('#btn-replay-download')).not.toBeNull();
});
