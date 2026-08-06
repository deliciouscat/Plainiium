import { describe, expect, it } from 'vitest';
import { locales, resolveLocale } from '../client/ui/assets/locales/_index';

describe('locales', () => {
  it.each([
    ['ko-KR', '추천 알고리즘 설정'],
    ['en-US', 'Recommendation settings'],
    ['ja-JP', 'おすすめアルゴリズム設定'],
    ['zh-CN', '推荐算法设置'],
  ])('resolves %s by language prefix', (language, expectedTitle) => {
    expect(resolveLocale(language).popup.title).toBe(expectedTitle);
  });

  it('falls back to Korean for unsupported languages', () => {
    expect(resolveLocale('fr-FR')).toBe(locales.ko);
  });
});
