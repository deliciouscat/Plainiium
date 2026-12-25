import type { BackgroundMessage } from '../../background/messages';
import type { Segment } from '../../domain/timeline';
import { openTranscript } from './open-panel';
import { readTranscriptPanel } from './read-panel';

export async function loadTranscript(videoId: string, stale: () => boolean): Promise<Segment[]> {
  const existing = readTranscriptPanel(videoId);
  if (existing.length) return existing;
  const result = await browser.runtime.sendMessage({
    type: 'READ_CAPTIONS', videoId,
  } satisfies BackgroundMessage).catch(() => null);
  if (stale()) return [];
  if (result?.segments?.length) return result.segments;
  const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
  if (result?.noTracks && watch?.getAttribute('video-id') === videoId &&
      !watch.querySelector('ytd-video-description-transcript-section-renderer')) {
    throw Error('no-transcript');
  }
  return openTranscript(videoId, stale);
}
