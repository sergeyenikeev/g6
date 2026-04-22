import type { Logger } from './logger';

export function installGlobalErrorHooks(logger: Logger): void {
  window.addEventListener('error', (event) => {
    logger.error('error', 'Глобальная ошибка.', {
      message: event.message,
      source: event.filename,
      line: event.lineno,
      column: event.colno,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    logger.error('error', 'Необработанное обещание.', event.reason);
  });
}
