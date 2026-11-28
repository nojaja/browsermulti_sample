import './ui/styles.css';
import { GameApp } from './app/GameApp';

const root = document.getElementById('app');
if (root) {
  const app = new GameApp(root);
  app.start();
}
