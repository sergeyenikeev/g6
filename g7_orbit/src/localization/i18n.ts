import { logger } from '../logging/logger';
import { ru, type LocaleKey } from './ru';

type Dictionary = typeof ru;

const dictionaries: Record<string, Dictionary> = {
  ru,
};

let currentLanguage = 'ru';

export function setLanguage(language: string): void {
  currentLanguage = dictionaries[language] ? language : 'ru';
  logger.info('ui', 'i18n language selected', { requested: language, active: currentLanguage });
}

export function getLanguage(): string {
  return currentLanguage;
}

export function t(key: LocaleKey): string {
  return dictionaries[currentLanguage][key];
}
