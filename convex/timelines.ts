import type schema from './schema';
import { anyApi, type Auth, type GenericDatabaseReader, type DataModelFromSchemaDefinition } from 'convex/server';
import { v } from 'convex/values';
import { action, internalMutation, query } from './_generated/server';
import { analysisVersion, job, reference, scopeKey, sections, segments, status, validateTranscript } from './timelineContract';
import { cleanReference, fingerprint, type TimelineJob } from '../client/domain/timeline';

const refs = anyApi.timelines!;
async function user(auth: Auth) {
  const identity = await auth.getUserIdentity();
  if (!identity) throw Error('Authentication required');
  return identity.tokenIdentifier;
}

// New writes use one stable row per scope. Read older model-keyed records
// in completion order without rewriting them or crossing account boundaries.
async function current(db: GenericDatabaseReader<DataModelFromSchemaDefinition<typeof schema>>, args: TimelineJob, owner: string) {
  const scope = scopeKey(args, owner);
  const row = await db.query('videoTimelines').withIndex('by_scope', q => q.eq('scopeKey', scope)).unique();
  if (row || analysisVersion !== 'timeline-v1') return row;
  const legacy = db.query('videoTimelines')
    .withIndex('by_video_updated', q => q.eq('videoId', args.videoId))
    .order('desc');
  for await (const old of legacy) {
    if (old.status !== 'completed' || old.language !== args.language ||
        old.shared !== args.shared || old.analysisVersion.startsWith('timeline-')) continue;
    if (old.scopeKey === scopeKey(args, owner, old.analysisVersion)) return old;
  }
  return null;
}

// Compatibility probe for previous extension builds.
export const exists = query({
  args: job,
  handler: async (ctx, args) => {
    return !!await current(ctx.db, args, await user(ctx.auth));
  },
});

export const latest = query({
  args: job,
  handler: async (ctx, args) => {
    const row = await current(ctx.db, args, await user(ctx.auth));
    if (row?.previousSections) return { sections: row.previousSections, done: true };
    if (!row) return { error: 'miss' };
    if (row.status === 'failed') return { error: 'failed' };
    return { sections: row.sections, done: row.status === 'completed' };
  },
});

export const read = query({
  args: { ...job, transcriptHash: v.string() },
  handler: async (ctx, args) => {
    const row = await current(ctx.db, args, await user(ctx.auth));
    if (!row || (row.transcriptHash !== args.transcriptHash && row.restoredFromHash !== args.transcriptHash)) return { error: 'miss' };
    if (row.status === 'failed') return { error: 'failed' };
    return { sections: row.sections, done: row.status === 'completed' };
  },
});

export const start = action({
  args: { ...job, segments, reference, regenerate: v.optional(v.boolean()) },
  handler: async (ctx, { segments, reference, regenerate = false, ...args }) => {
    const owner = await user(ctx.auth);
    validateTranscript(segments);
    const transcriptHash = await fingerprint(segments);
    return ctx.runMutation(refs.reserve!, { ...args, owner, transcriptHash, segments, regenerate, reference: cleanReference(reference) });
  },
});

export const reserve = internalMutation({
  args: { ...job, owner: v.string(), transcriptHash: v.string(), segments, reference, regenerate: v.optional(v.boolean()) },
  handler: async (ctx, { owner, segments, reference, regenerate = false, ...args }) => {
    const scope = scopeKey(args, owner);
    const cacheKey = scope + args.transcriptHash;
    const existing = await current(ctx.db, args, owner);
    if (existing?.status === 'generating' || (existing?.status === 'completed' && !regenerate)) {
      return existing.transcriptHash;
    }
    const row = existing?.scopeKey === scope ? existing : null;
    const attempt = (row?.attempt ?? 0) + 1;
    const updatedAt = Date.now();
    const fields = {
      attempt, updatedAt, status: 'generating', sections: [], cacheKey, transcriptHash: args.transcriptHash,
      restoredFromHash: undefined,
      previousSections: existing?.status === 'completed' ? existing.sections : undefined,
      previousHash: existing?.status === 'completed' ? existing.transcriptHash : undefined,
    };
    const id = row?._id ?? await ctx.db.insert('videoTimelines', {
      ...args, ...fields, analysisVersion, scopeKey: scope, createdAt: updatedAt,
    });
    if (row) await ctx.db.patch(id, fields);
    await ctx.scheduler.runAfter(0, anyApi.timelineWorker!.run!, { id, attempt, language: args.language, segments, reference: reference ?? {} });
    await ctx.scheduler.runAfter(610000, refs.publish!, { id, attempt, status: 'failed', sections: [] });
    return args.transcriptHash;
  },
});

export const publish = internalMutation({
  args: { id: v.id('videoTimelines'), attempt: v.number(), status, sections },
  handler: async (ctx, { id, attempt, status, sections }) => {
    const row = await ctx.db.get(id);
    if (row?.status !== 'generating' || row.attempt !== attempt) return false;
    const restore = status === 'failed' && row.previousSections;
    await ctx.db.patch(id, {
      status: restore ? 'completed' : status, sections: restore || sections, updatedAt: Date.now(),
      ...(restore && row.previousHash ? {
        restoredFromHash: row.transcriptHash,
        transcriptHash: row.previousHash, cacheKey: row.scopeKey + row.previousHash,
      } : {}),
      ...(status === 'generating' ? {} : { previousSections: undefined, previousHash: undefined }),
    });
    return true;
  },
});
