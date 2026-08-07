import { v } from 'convex/values';
import { mutation } from './_generated/server';

const behaviorEvent = v.object({
  eventId: v.string(),
  sessionId: v.string(),
  occurredAt: v.number(),
  type: v.union(
    v.literal('recommendation_impression'),
    v.literal('video_transition'),
    v.literal('video_reaction_changed'),
    v.literal('comment_reaction_changed'),
  ),
  pageUrl: v.string(),
  videoId: v.optional(v.string()),
  payload: v.any(),
});

/** 재시도된 eventId를 중복 저장하지 않는 authenticated behavior ingest endpoint입니다. */
export const ingestBatch = mutation({
  args: { events: v.array(behaviorEvent) },
  returns: v.object({ accepted: v.number() }),
  handler: async (ctx, { events }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error('Authentication is required.');

    let accepted = 0;
    for (const event of events) {
      const dedupeKey = `${identity.subject}:${event.eventId}`;
      const existing = await ctx.db
        .query('behaviorEvents')
        .withIndex('by_dedupe_key', (query) => query.eq('dedupeKey', dedupeKey))
        .unique();
      if (existing) continue;

      await ctx.db.insert('behaviorEvents', {
        clerkUserId: identity.subject,
        dedupeKey,
        receivedAt: Date.now(),
        ...event,
      });
      accepted += 1;
    }

    return { accepted };
  },
});
