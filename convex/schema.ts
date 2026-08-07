import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    createdAt: v.number(),
  }).index('by_clerk_user_id', ['clerkUserId']),
  behaviorEvents: defineTable({
    clerkUserId: v.string(),
    dedupeKey: v.string(),
    eventId: v.string(),
    sessionId: v.string(),
    occurredAt: v.number(),
    receivedAt: v.number(),
    type: v.string(),
    pageUrl: v.string(),
    videoId: v.optional(v.string()),
    payload: v.any(),
  })
    .index('by_dedupe_key', ['dedupeKey'])
    .index('by_clerk_user_time', ['clerkUserId', 'occurredAt']),
});
