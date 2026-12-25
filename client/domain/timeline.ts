export const languages = ['ko-KR', 'en-US', 'ja-JP', 'zh-CN'] as const;
export type OutputLanguage = typeof languages[number];
export type Segment = { id: number; startMs: number; text: string };
export type VideoReference = { title?: string; description?: string; aiSummary?: string };

export function cleanReference(input?: VideoReference): VideoReference {
  const result: VideoReference = {};
  for (const key of ['title', 'description', 'aiSummary'] as const) {
    const value = input?.[key];
    if (typeof value !== 'string') continue;
    const text = value.replace(/\s+/gu, ' ').trim();
    if (text) result[key] = key === 'description' ? Array.from(text).slice(0, 256).join('') : text;
  }
  return result;
}

export type TimelineRequest = { language: OutputLanguage; reference?: VideoReference; segments: Segment[] };
export type TimelineItem = { startMs: number; text: string; sourceIds: number[] };
export type Section = { title: string; startMs: number; items: TimelineItem[] };

export type TimelineUpdate = { sections: Section[]; done: boolean } | { error: string };

export function chunkTranscript(segments: Segment[]) {
  const chunks: Segment[][] = [];
  let chunk: Segment[] = [];
  let length = 0;
  for (const segment of segments) {
    if (chunk.length && (length + segment.text.length > 12000 || chunk.length >= 400)) {
      chunks.push(chunk);
      chunk = [];
      length = 0;
    }
    chunk.push(segment);
    length += segment.text.length;
  }
  if (chunk.length) chunks.push(chunk);
  return chunks;
}

export type TimelineJob = { videoId: string; language: OutputLanguage; shared: boolean };
export type TimelineLookup = TimelineJob & { transcriptHash: string };
export type TimelineMessage = TimelineJob & { regenerate?: boolean; reference?: VideoReference; segments?: Segment[] };

export async function fingerprint(segments: Segment[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(segments.map(s => [s.id, s.startMs, s.text])));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
