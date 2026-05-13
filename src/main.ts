import './style.css';
import { AppController } from './app/controller';
import { t } from './localization/i18n';

function preventBrowserDefault(event: Event): void {
  event.preventDefault();
}

for (const eventName of ['contextmenu', 'selectstart', 'dragstart'] as const) {
  window.addEventListener(eventName, preventBrowserDefault, { capture: true });
  document.addEventListener(eventName, preventBrowserDefault, { capture: true });
}

type BootWindow = Window & {
  __konturBootFatal?: unknown;
};

const root = document.querySelector<HTMLElement>('#app');

if (!root) {
  throw new Error(t('loading.rootMissing'));
}

const rootElement = root;

function renderBootError(error: unknown) {
  if (error instanceof Error) {
    rootElement.dataset.bootError = error.message;
  }
  rootElement.innerHTML = `
    <div class="shell loading-screen">
      <section class="loading-card">
        <div class="loading-mark" aria-hidden="true"></div>
        <h1>${t('loading.bootErrorTitle')}</h1>
        <p>${t('loading.bootErrorText')}</p>
      </section>
    </div>
  `;
}

void AppController.bootstrap(rootElement).catch((error) => {
  const bootWindow = window as BootWindow;
  bootWindow.__konturBootFatal = error;
  console.error(`[boot] ${t('loading.bootErrorTitle')}.`, error);
  renderBootError(error);
});
