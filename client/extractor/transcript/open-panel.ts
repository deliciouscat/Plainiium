import { readTranscriptPanel } from './read-panel';

// Only touch the description and transcript controls of the requested video.
export async function openTranscript(videoId: string, stale: () => boolean) {
  let expanded = false;
  let opened = false;
  let previousCount = 0;
  const deadline = Date.now() + 9000;
  while (!stale() && Date.now() < deadline) {
    const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
    if (watch?.getAttribute('video-id') !== videoId) return [];
    const rows = readTranscriptPanel(videoId);
    if (rows.length) {
      if (rows.length === previousCount) return rows;
      previousCount = rows.length;
    } else if (!opened) {
      const button = watch.querySelector<HTMLButtonElement>(
        'ytd-video-description-transcript-section-renderer button:not([disabled])',
      );
      const expand = watch.querySelector<HTMLElement>('#description-inline-expander[is-collapsed] #expand, #description-inline-expander #expand:not([hidden])');
      if (button) {
        opened = true;
        button.click();
      } else if (!expanded && expand && expand.getClientRects().length) {
        expanded = true;
        expand.click();
      }
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  return [];
}
