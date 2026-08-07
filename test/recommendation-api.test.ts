import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecommendationApi } from '../client/background/api/recommendation-api';

describe('RecommendationApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the Clerk Convex token to the public Convex action', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'success',
          value: [
            {
              videoId: 'video-1',
              title: 'Video',
              channelTitle: 'Channel',
              thumbnailUrl: 'https://example.com/thumbnail.jpg',
            },
          ],
          logLines: [],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const api = new RecommendationApi('https://plainii.convex.cloud', async () => 'clerk-jwt');

    const recommendations = await api.getRecommendations({
      currentVideoId: 'current-video',
      mode: 'balanced',
      interests: [],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://plainii.convex.cloud/api/action',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer clerk-jwt' }),
      }),
    );
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      path: 'recommendations:getForContext',
      format: 'convex_encoded_json',
      args: [
        {
          currentVideoId: 'current-video',
          mode: 'balanced',
          interests: [],
        },
      ],
    });
    expect(recommendations).toEqual([
      {
        videoId: 'video-1',
        title: 'Video',
        channelTitle: 'Channel',
        thumbnailUrl: 'https://example.com/thumbnail.jpg',
      },
    ]);
  });
});
