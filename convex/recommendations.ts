import { v } from 'convex/values';
import { action } from './_generated/server';

const requestArgs = {
  currentVideoId: v.string(),
  mode: v.union(v.literal('balanced'), v.literal('explore'), v.literal('focus')),
  interests: v.array(v.object({ topic: v.string(), weight: v.number() })),
};

const recommendation = v.object({
  videoId: v.string(),
  title: v.string(),
  channelTitle: v.string(),
  thumbnailUrl: v.string(),
  reason: v.optional(v.string()),
});

export const getForContext = action({
  args: requestArgs,
  returns: v.array(recommendation),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Authentication is required.');
    }

    const providerUrl = process.env.RECOMMENDATION_PROVIDER_URL;
    const providerKey = process.env.RECOMMENDATION_PROVIDER_API_KEY;
    if (!providerUrl || !providerKey) {
      throw new Error('Recommendation provider is not configured.');
    }

    const response = await fetch(providerUrl, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${providerKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        user: { clerkUserId: identity.subject },
        context: args,
      }),
    });

    if (!response.ok) {
      throw new Error(`Recommendation provider failed: ${response.status}`);
    }

    return await response.json();
  },
});
