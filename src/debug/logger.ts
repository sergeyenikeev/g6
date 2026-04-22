export type LogCategory =
  | 'sdk'
  | 'contour'
  | 'input'
  | 'level'
  | 'save'
  | 'resize'
  | 'audio'
  | 'ads'
  | 'ui'
  | 'error';

export interface LogEntry {
  ts: number;
  category: LogCategory;
  level: 'info' | 'warn' | 'error';
  message: string;
  data?: unknown;
}

export interface Logger {
  info(category: LogCategory, message: string, data?: unknown): void;
  warn(category: LogCategory, message: string, data?: unknown): void;
  error(category: LogCategory, message: string, data?: unknown): void;
  history(): LogEntry[];
  subscribe(listener: () => void): () => void;
  debugEnabled: boolean;
}

export function createLogger(debugEnabled: boolean): Logger {
  const entries: LogEntry[] = [];
  const listeners = new Set<() => void>();

  const push = (level: LogEntry['level'], category: LogCategory, message: string, data?: unknown) => {
    const entry: LogEntry = {
      ts: Date.now(),
      level,
      category,
      message,
      data,
    };
    entries.push(entry);
    while (entries.length > 120) {
      entries.shift();
    }

    if (debugEnabled || level === 'error') {
      const payload = data === undefined ? '' : data;
      const method = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
      method(`[${category}] ${message}`, payload);
    }

    listeners.forEach((listener) => listener());
  };

  return {
    debugEnabled,
    info: (category, message, data) => push('info', category, message, data),
    warn: (category, message, data) => push('warn', category, message, data),
    error: (category, message, data) => push('error', category, message, data),
    history: () => [...entries],
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
