import { expect, it, vi } from 'vitest';
import { TimelineList } from '../client/ui/components/timeline/timeline-list';

it('points to offscreen playback and scrolls only the list without seeking', () => {
  vi.stubGlobal('location', new URL('https://www.youtube.com/watch?v=a'));
  document.body.innerHTML = '<ytd-watch-flexy video-id="a"><div id="movie_player"><video class="html5-main-video"></video></div></ytd-watch-flexy>';
  const video = document.querySelector('video')!;
  video.currentTime = 5;
  const body = document.createElement('div');
  const indicate = vi.fn();
  const list = new TimelineList(body, indicate);
  try {
    list.bind('a');
    body.getBoundingClientRect = () => new DOMRect(0, 100, 300, 200);
    list.render([{ title: 'A', startMs: 0, items: [{ text: 'B', startMs: 5000, sourceIds: [0] }] }]);
    const row = body.querySelector<HTMLElement>('[data-active]')!;
    body.scrollTo = vi.fn();
    for (const [top, expected] of [[60, 'up'], [90, null], [310, 'down']] as const) {
      row.getBoundingClientRect = () => new DOMRect(0, top, 300, 40);
      body.dispatchEvent(new Event('scroll'));
      expect(indicate).toHaveBeenLastCalledWith(expected);
    }
    list.scrollToCurrent();
    expect(body.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 130 }));
    expect(video.currentTime).toBe(5);
    video.currentTime = 0;
    video.dispatchEvent(new Event('timeupdate'));
    expect(indicate).toHaveBeenLastCalledWith(null);
  } finally {
    list.destroy();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  }
});
