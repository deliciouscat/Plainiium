import { franc } from 'franc-min';
import type { Segment } from '../client/domain/timeline';

export type TranscriptLanguage = 'ko' | 'ja' | 'en' | 'other';

export function detectTranscriptLanguage(segments: readonly Segment[]): TranscriptLanguage {
  const text = segments.map(s => s.text).join(' ').normalize('NFC')
    .replace(/https?:\/\/\S+|\[[^\]]{0,80}\]/gu, ' ').replace(/\s+/gu, ' ').trim();
  const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0;
  const letters = count(/\p{L}/gu);
  if (letters < 2) return 'other';
  if (count(/\p{Script=Hangul}/gu) >= letters * 0.4) return 'ko';
  const kana = count(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu);
  if (kana >= letters * 0.1 && kana + count(/\p{Script=Han}/gu) > letters / 2) return 'ja';
  if (count(/\p{Script=Latin}/gu) <= letters / 2) return 'other';

  // Short captions often lack enough trigrams for statistical identification.
  if (letters < 60) {
    const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
    const cues = new Set(words.filter(word =>
      /^(hello|world|welcome|everyone|this|that|the|and|with|from|how|are|you|your|we|what|is|today|about|thanks|watching|english)$/.test(word)));
    if (cues.size >= 2 && cues.size >= words.length / 3) return 'en';
  }

  // franc reads at most 2048 characters. Sample across the video, not just its intro.
  const sample = text.length <= 2048 ? text : Array.from({ length: 8 }, (_, i) => {
    const start = Math.floor((text.length - 250) * i / 7);
    return text.slice(start, start + 250);
  }).join(' ');
  return franc(sample) === 'eng' ? 'en' : 'other';
}
