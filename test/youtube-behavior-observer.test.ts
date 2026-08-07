import { describe, expect, it, vi } from 'vitest';
import { BehaviorEventBuffer } from '../client/behavior/behavior-event-buffer';
import { BehaviorSession } from '../client/behavior/behavior-session';
import type { BehaviorCollector, BehaviorCollectorContext } from '../client/behavior/types';
import { YouTubeBehaviorObserver } from '../client/behavior/youtube-behavior-observer';
import type { BehaviorEvent } from '../client/domain/behavior-event';
import type { YouTubeExtraction } from '../client/extractor/types';

describe('YouTubeBehaviorObserver', () => {
  it('connects collector lifecycle, extraction, session, and buffer', async () => {
    let context: BehaviorCollectorContext | null = null;
    const teardown = vi.fn();
    const reconcile = vi.fn();
    const collector: BehaviorCollector = {
      id: 'test',
      start: (nextContext) => {
        context = nextContext;
        return teardown;
      },
      reconcile,
    };
    const sent: BehaviorEvent[][] = [];
    const buffer = new BehaviorEventBuffer({
      send: async (events) => {
        sent.push([...events]);
      },
      batchSize: 10,
    });
    const ids = ['session-1', 'event-1'];
    const observer = new YouTubeBehaviorObserver({
      collectors: [collector],
      session: new BehaviorSession({ now: () => 10, createId: () => ids.shift()! }),
      buffer,
      document,
      getLocation: () => ({
        href: 'https://www.youtube.com/watch?v=video-1',
        pathname: '/watch',
        search: '?v=video-1',
      }),
    });
    const extraction: YouTubeExtraction = {
      page: 'watch',
      url: 'https://www.youtube.com/watch?v=video-1',
      parts: {},
    };

    observer.start();
    observer.reconcile(extraction);
    expect(reconcile).toHaveBeenCalledWith(extraction);
    expect(context!.getExtraction()).toBe(extraction);

    context!.emit({
      type: 'video_reaction_changed',
      pageUrl: extraction.url,
      videoId: 'video-1',
      payload: { reaction: 'like' },
    });
    await observer.stop();

    expect(teardown).toHaveBeenCalledOnce();
    expect(sent[0]?.[0]).toMatchObject({ eventId: 'event-1', sessionId: 'session-1' });
  });
});
