import { afterEach, describe, expect, it, vi } from 'vitest';
import { BehaviorApi } from '../client/background/api/behavior-api';

describe('BehaviorApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends authenticated batches through the Convex mutation protocol', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ status: 'success', value: { accepted: 1 }, logLines: [] }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const api = new BehaviorApi('https://plainii.convex.cloud', async () => 'clerk-jwt');

    const accepted = await api.ingest([
      {
        type: 'video_reaction_changed',
        eventId: 'event-1',
        sessionId: 'session-1',
        occurredAt: 10,
        pageUrl: 'https://www.youtube.com/watch?v=video-1',
        videoId: 'video-1',
        payload: { reaction: 'like' },
      },
    ]);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://plainii.convex.cloud/api/mutation',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer clerk-jwt' }),
      }),
    );
    expect(accepted).toBe(1);
  });
});
