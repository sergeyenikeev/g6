import { STRINGS, type Strings } from './strings';

export const DEFAULT_LANGUAGE = 'ru';
export type SupportedLanguage = typeof DEFAULT_LANGUAGE;
type Primitive = string | number | boolean;
export type TranslationKey = LeafPaths<Strings>;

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

let currentLocalization = loadLocalization(DEFAULT_LANGUAGE);

export function setLocalizationLanguage(platformLanguage: string | null | undefined): SupportedLanguage {
  currentLocalization = loadLocalization(platformLanguage);
  return currentLocalization.language;
}

export function getLocalization(): LoadedLocalization {
  return currentLocalization;
}

export function t(key: TranslationKey, params?: Record<string, Primitive>): string {
  const value = readStringValue(currentLocalization.strings, key);
  if (!params) {
    return value;
  }

  return Object.entries(params).reduce(
    (text, [name, replacement]) => text.split(`{${name}}`).join(String(replacement)),
    value,
  );
}

type LeafPaths<T, Prefix extends string = ''> = {
  [Key in keyof T & string]: T[Key] extends string ? `${Prefix}${Key}` : LeafPaths<T[Key], `${Prefix}${Key}.`>;
}[keyof T & string];

function readStringValue(strings: Strings, key: TranslationKey): string {
  const value = key.split('.').reduce<unknown>((node, part) => {
    if (!node || typeof node !== 'object') {
      return undefined;
    }
    return (node as Record<string, unknown>)[part];
  }, strings);

  if (typeof value !== 'string') {
    throw new Error(`Missing localization key: ${key}`);
  }

  return value;
}
