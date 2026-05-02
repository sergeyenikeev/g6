export type LogCategory =
  | 'sdk'
  | 'ads'
  | 'game'
  | 'rings'
  | 'routes'
  | 'input'
  | 'level'
  | 'generator'
  | 'save'
  | 'layout'
  | 'audio'
  | 'ui'
  | 'error';

const debugEnabled = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('orbit_debug');
const isDev = import.meta.env.DEV || debugEnabled;

export const logger = {
  info(category: LogCategory, message: string, data?: unknown): void {
    if (isDev) console.info(`[${category}] ${message}`, data ?? '');
  },
  warn(category: LogCategory, message: string, data?: unknown): void {
    if (isDev) console.warn(`[${category}] ${message}`, data ?? '');
  },
  error(category: LogCategory, message: string, data?: unknown): void {
    console.error(`[${category}] ${message}`, data ?? '');
  },
};

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (event) => {
    logger.error('error', 'window error', { message: event.message });
  });
  window.addEventListener('unhandledrejection', (event) => {
    logger.error('error', 'unhandled rejection', { reason: String(event.reason) });
  });
}
