import { v } from 'convex/values';
import { mutation } from './_generated/server';

/** Creates the Plainii domain user record for the signed-in Clerk identity. */
export const ensureCurrentUser = mutation({
  args: {},
  returns: v.id('users'),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Authentication is required.');
    }

    const existing = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (query) => query.eq('clerkUserId', identity.subject))
      .unique();

    if (existing) return existing._id;

    return await ctx.db.insert('users', {
      clerkUserId: identity.subject,
      createdAt: Date.now(),
    });
  },
});
