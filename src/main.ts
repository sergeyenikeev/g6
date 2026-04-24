import './style.css';
import { AppController } from './app/controller';

function preventBrowserContextMenu(event: MouseEvent): void {
  event.preventDefault();
}

window.addEventListener('contextmenu', preventBrowserContextMenu, { capture: true });
document.addEventListener('contextmenu', preventBrowserContextMenu, { capture: true });

type BootWindow = Window & {
  __konturBootFatal?: unknown;
};

const root = document.querySelector<HTMLElement>('#app');

if (!root) {
  throw new Error('Корневой контейнер приложения не найден.');
}

const rootElement = root;

function renderBootError(error: unknown) {
  const message =
    error instanceof Error && error.message.trim().length > 0
      ? error.message
      : 'Игра не смогла завершить запуск.';

  rootElement.innerHTML = `
    <div class="shell loading-screen">
      <section class="loading-card">
        <div class="loading-mark" aria-hidden="true"></div>
        <h1>Не удалось запустить игру</h1>
        <p>Обновите страницу и попробуйте ещё раз.</p>
        <p class="result-extra">${message}</p>
      </section>
    </div>
  `;
}

void AppController.bootstrap(rootElement).catch((error) => {
  const bootWindow = window as BootWindow;
  bootWindow.__konturBootFatal = error;
  console.error('[boot] Не удалось запустить игру.', error);
  renderBootError(error);
});
