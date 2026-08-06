import { en } from './en';
import { ja } from './ja';
import { ko } from './ko';
import type { LocaleDictionary } from './_types';
import { zh } from './zh';

export type SupportedLocale = 'ko' | 'en' | 'ja' | 'zh';

export const locales: Record<SupportedLocale, LocaleDictionary> = {
  ko,
  en,
  ja,
  zh,
};

export function resolveLocale(language?: string): LocaleDictionary {
  const languageCode = language?.trim().toLowerCase().split(/[-_]/)[0];
  if (languageCode && languageCode in locales) {
    return locales[languageCode as SupportedLocale];
  }
  return ko;
}

const browserLanguage = typeof navigator === 'undefined' ? undefined : navigator.language;

/** 브라우저 언어를 따르는 현재 locale. 미지원 언어와 빌드 환경은 한국어를 사용합니다. */
export const locale = resolveLocale(browserLanguage);

export type { LocaleDictionary } from './_types';
