import { STRINGS, type Strings } from './strings';

export const DEFAULT_LANGUAGE = 'ru';
export type SupportedLanguage = typeof DEFAULT_LANGUAGE;

export interface LoadedLocalization {
  language: SupportedLanguage;
  strings: Strings;
}

export function resolveSupportedLanguage(platformLanguage: string | null | undefined): SupportedLanguage {
  const normalizedLanguage = (platformLanguage ?? DEFAULT_LANGUAGE).toLowerCase();
  if (normalizedLanguage === DEFAULT_LANGUAGE) {
    return DEFAULT_LANGUAGE;
  }

  return DEFAULT_LANGUAGE;
}

export function loadLocalization(platformLanguage: string | null | undefined): LoadedLocalization {
  const language = resolveSupportedLanguage(platformLanguage);
  return {
    language,
    strings: STRINGS,
  };
}
