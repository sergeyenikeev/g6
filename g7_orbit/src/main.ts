import './styles.css';
import { installGlobalErrorHandlers } from './logging/logger';
import { OrbitApp } from './ui/app';
import { MockSdkAdapter, YandexSdkAdapter } from './sdk/yandexSdk';

installGlobalErrorHandlers();
document.addEventListener('contextmenu', (event) => event.preventDefault(), { capture: true });

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('App root missing');

try {
  const useMock = !window.YaGames || new URLSearchParams(window.location.search).has('mock_sdk');
  const sdk = useMock ? new MockSdkAdapter() : new YandexSdkAdapter();
  const app = new OrbitApp(root, sdk);

  void app.start().catch(() => {
    root.innerHTML =
      '<main class="screen info-screen"><section class="result-panel"><h1>Орбитальные кольца</h1><p>Не удалось запустить игру</p><button onclick="location.reload()">Заново</button></section></main>';
  });
} catch {
  root.innerHTML =
    '<main class="screen info-screen"><section class="result-panel"><h1>Орбитальные кольца</h1><p>Не удалось запустить игру</p><button onclick="location.reload()">Заново</button></section></main>';
}
