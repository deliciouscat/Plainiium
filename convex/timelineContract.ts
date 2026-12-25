import { v } from 'convex/values';
import { languages, type Segment, type TimelineLookup } from '../client/domain/timeline';

// Bump only for deliberate invalidation, independently of inference settings.
export const analysisVersion = 'timeline-v1';
export const reference = v.optional(v.object({
  title: v.optional(v.string()), description: v.optional(v.string()), aiSummary: v.optional(v.string()),
}));
export const job = {
  videoId: v.string(),
  language: v.union(...languages.map(code => v.literal(code))),
  shared: v.boolean(),
};
export const segments = v.array(v.object({ id: v.number(), startMs: v.number(), text: v.string() }));
export const sections = v.array(v.object({
  title: v.string(), startMs: v.number(),
  items: v.array(v.object({ text: v.string(), startMs: v.number(), sourceIds: v.array(v.number()) })),
}));
export const status = v.union(v.literal('generating'), v.literal('completed'), v.literal('failed'));

export function scopeKey(args: Omit<TimelineLookup, 'transcriptHash'>, user: string, version = analysisVersion) {
  if (!/^[\w-]{11}$/.test(args.videoId)) throw Error('Invalid video');
  return JSON.stringify([args.shared ? null : user, args.videoId, args.language, version]);
}

export function validateTranscript(input: Segment[]) {
  if (!input.length || input.length > 7500 ||
      new TextEncoder().encode(JSON.stringify(input)).length > 700000 ||
      input.some((s, i) => !s.text.trim() || s.text.length > 12000 ||
        !Number.isSafeInteger(s.id) || s.id < 0 || !Number.isSafeInteger(s.startMs) || s.startMs < 0 ||
        (i && (s.id <= input[i-1]!.id || s.startMs < input[i-1]!.startMs)))) {
    throw Error('Invalid transcript');
  }
}
