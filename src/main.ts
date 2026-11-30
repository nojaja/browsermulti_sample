import './ui/styles.css';
import { GameApp } from './app/GameApp';
import { startV3PreviewMode } from './map/V3PreviewRunner';

const root = document.getElementById('app');
if (root) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') {
    startV3PreviewMode(root).catch((err) => {
      root.innerHTML = `<pre style="color:#ef4444;padding:24px;">Preview Error: ${String(err)}</pre>`;
      console.error(err);
    });
  } else {
    const app = new GameApp(root);
    app.start();
  }
}
