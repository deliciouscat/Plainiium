import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import type { TimelineMessage, TimelineJob, TimelineLookup, TimelineUpdate, Segment, VideoReference } from '../../domain/timeline';
import { getConvexToken } from '../auth/clerk-session';

const latest = makeFunctionReference<'query', TimelineJob, TimelineUpdate>('timelines:latest');
const start = makeFunctionReference<'action', TimelineJob & { segments: Segment[]; regenerate?: boolean; reference?: VideoReference }, string>('timelines:start');
const read = makeFunctionReference<'query', TimelineLookup, TimelineUpdate>('timelines:read');

export async function requestTimeline(payload: TimelineMessage, signal: AbortSignal,
  update: (value: TimelineUpdate) => void) {
  const url = import.meta.env.WXT_PUBLIC_CONVEX_URL;
  if (!url) throw Error('configuration');
  const client = new ConvexHttpClient(url);
  async function authorize() {
    client.setAuth(await getConvexToken().catch(() => { throw Error('auth'); }));
    signal.throwIfAborted();
    return Date.now();
  }
  let authorized = await authorize();
  const { segments, reference, regenerate, ...job } = payload;
  const hash = segments ? await client.action(start, { ...job, segments, reference: reference ?? {}, ...(regenerate && { regenerate }) }) : null;
  while (!signal.aborted) {
    if (Date.now() - authorized > 30000) authorized = await authorize();
    const event = hash ? await client.query(read, { ...job, transcriptHash: hash })
      : await client.query(latest, job);
    if (signal.aborted) return;
    update(event);
    if ('error' in event || event.done) return;
    await new Promise(resolve => setTimeout(resolve, 900));
  }
}
