import { cleanReference } from '../../domain/timeline';

export function readVideoReference(videoId: string) {
  const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
  if (watch?.getAttribute('video-id') !== videoId) return {};
  const read = (selectors: string[]) => {
    for (const selector of selectors) {
      const text = watch.querySelector(selector)?.textContent?.trim();
      if (text) return text;
    }
    return '';
  };
  return cleanReference({
    title: read(['ytd-watch-metadata h1', '#title h1', 'h1.title']),
    description: read(['#description-inline-expander #attributed-snippet-text',
      '#description-inline-expander #description-text', '#description-inline-expander yt-attributed-string',
      'ytd-text-inline-expander#description-inline-expander #content', '#description #description-text']),
    aiSummary: read(['#video-summary #summary-text', 'ytd-video-summary-renderer #summary',
      'yt-video-summary-view-model .yt-core-attributed-string', 'ytd-video-summary-renderer',
      '#video-summary', '#description [class*="VideoSummaryViewModelSummary"]']),
  });
}
