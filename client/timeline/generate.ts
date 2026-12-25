import { readVideoReference } from '../extractor/transcript/video-reference';
import { streamJob } from './stream';
import { type OutputLanguage, type Section } from '../domain/timeline';
import { loadTranscript } from '../extractor/transcript';

export async function generateTimeline(
  videoId: string,
  language: OutputLanguage,
  stale: () => boolean,
  signal: AbortSignal,
  preview: (sections: Section[]) => void,
  mode: 'lookup' | 'generate' | 'regenerate' = 'generate',
) {
  const visibility = await browser.runtime.sendMessage({ type: 'PUBLIC_VIDEO', videoId }).catch(() => null);
  signal.throwIfAborted();
  const job = { videoId, language, shared: visibility?.shared === true };
  const render = (sections: Section[]) => {
    if (!stale() && sections.length) preview(sections);
  };
  if (mode === 'lookup') return streamJob(job, signal, render);
  const segments = await loadTranscript(videoId, stale);
  if (stale()) return [];
  if (!segments.length) throw Error('missing');
  return streamJob({ ...job, segments, ...(mode === 'regenerate' && { regenerate: true }), reference: readVideoReference(videoId) }, signal, render);
}
