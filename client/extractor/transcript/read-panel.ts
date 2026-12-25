import type { Segment } from '../../domain/timeline';

export function readTranscriptPanel(videoId: string): Segment[] {
  const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
  if (watch?.getAttribute('video-id') !== videoId) return [];
  const rows = watch.querySelectorAll('ytd-transcript-segment-renderer, transcript-segment-view-model, yt-transcript-segment-view-model');
  return Array.from(rows).flatMap((row, id) => {
    const time = row.querySelector('.segment-timestamp, [class*="Timestamp"], [class*="StartTime"]')?.textContent?.trim();
    const text = row.querySelector(
      '.segment-text, [class*="SegmentText"], [class*="SegmentViewModelText"], .ytAttributedStringHost',
    )?.textContent?.trim();
    if (!time || !text || !/^\d+(:\d{2}){1,2}$/.test(time)) return [];
    const startMs = time.split(':').reduce((n, part) => n * 60 + Number(part), 0) * 1000;
    return [{ id, startMs, text }];
  });
}
