import { describe, expect, it } from 'vitest';
import { BehaviorSession } from '../client/behavior/behavior-session';

describe('BehaviorSession', () => {
  it('adds stable session metadata to collector signals', () => {
    const ids = ['session-1', 'event-1'];
    const session = new BehaviorSession({
      now: () => 123,
      createId: () => ids.shift()!,
    });

    expect(
      session.capture({
        type: 'video_reaction_changed',
        pageUrl: 'https://www.youtube.com/watch?v=video-1',
        videoId: 'video-1',
        payload: { reaction: 'like' },
      }),
    ).toEqual({
      type: 'video_reaction_changed',
      pageUrl: 'https://www.youtube.com/watch?v=video-1',
      videoId: 'video-1',
      payload: { reaction: 'like' },
      eventId: 'event-1',
      sessionId: 'session-1',
      occurredAt: 123,
    });
  });
});
