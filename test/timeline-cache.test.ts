import { expect, it, vi } from 'vitest';
import { fingerprint } from '../client/domain/timeline';
import { isPublicVideo } from '../client/extractor/transcript/visibility';
import { scopeKey, validateTranscript } from '../convex/timelineContract';

import { latest, read, reserve, publish } from '../convex/timelines';

vi.mock('../convex/_generated/server', () => {
  const unwrap = (fn: { handler: unknown }) => fn.handler;
  return { query: unwrap, internalMutation: unwrap, action: unwrap };
});

const job = { videoId: 'PlainiiTest', language: 'ko-KR', shared: true } as const;
const segment = { id: 1, text: 'example', startMs: 10 };

it('isolates personal jobs, languages and transcript revisions', async () => {
  expect(scopeKey(job, 'a')).toBe(scopeKey(job, 'b'));
  const personal = { ...job, shared: false };
  expect(scopeKey(personal, 'a')).not.toBe(scopeKey(personal, 'b'));
  expect(scopeKey(job, 'a')).not.toBe(scopeKey({ ...job, language: 'ja-JP' }, 'a'));
  const hash = await fingerprint([segment]);
  expect(await fingerprint([{ text: 'example', startMs: 10, id: 1 }])).toBe(hash);
  expect(await fingerprint([{ ...segment, startMs: 11 }])).not.toBe(hash);
  expect(await fingerprint([{ ...segment, text: 'changed' }])).not.toBe(hash);
  expect(() => validateTranscript([segment, segment])).toThrow();
  expect(() => validateTranscript([segment, { ...segment, id: 2, startMs: 0 }])).toThrow();
});

it('shares only when the player explicitly reports a public non-live video', async () => {
  const videoDetails = { videoId: job.videoId, isPrivate: false, isLiveContent: false };
  const response = { videoDetails, playabilityStatus: { status: 'OK' },
    microformat: { playerMicroformatRenderer: { isUnlisted: false } } };
  const player = Object.assign(document.createElement('div'), {
    id: 'movie_player', getPlayerResponse: () => response,
  });
  document.body.append(player);
  expect(await isPublicVideo(job.videoId)).toBe(true);
  videoDetails.isLiveContent = true;
  expect(await isPublicVideo(job.videoId)).toBe(false);
  videoDetails.isLiveContent = false;
  videoDetails.isPrivate = true;
  expect(await isPublicVideo(job.videoId)).toBe(false);
  videoDetails.isPrivate = false;
  response.microformat.playerMicroformatRenderer.isUnlisted = true;
  expect(await isPublicVideo(job.videoId)).toBe(false);
  Reflect.deleteProperty(response, 'microformat');
  expect(await isPublicVideo(job.videoId)).toBe(false);
  player.remove();
});

it('uses one cache across models, replacing it only on successful explicit regeneration', async () => {
  const legacy = (model: string) => {
    const version = JSON.stringify([4, model, 0.17, 16384]);
    return { ...job, scopeKey: scopeKey(job, 'a', version), analysisVersion: version,
      status: 'completed', transcriptHash: 'old', sections: [model] };
  };
  const history = [{ ...legacy('private'), shared: false }, legacy('newer'), legacy('older')];
  let row: Record<string, unknown> | undefined;
  const schedule = vi.fn();
  const ctx = {
    auth: { getUserIdentity: async () => ({ tokenIdentifier: 'a' }) },
    scheduler: { runAfter: schedule },
    db: {
      query: () => ({ withIndex: () => ({ unique: async () => row, order: () => history }) }),
      get: async () => row,
      insert: async (_: string, data: object) => { row = { _id: 'id', ...data }; return 'id'; },
      patch: async (_: string, data: object) => { row = { ...row, ...data }; },
    },
  };
  const invoke = (fn: unknown, args: object) =>
    (fn as (context: typeof ctx, input: object) => Promise<unknown>)(ctx, args);
  const request = { ...job, owner: 'a', segments: [segment], transcriptHash: 'new' };
  const previous = { done: true, sections: ['newer'] };
  expect(await invoke(latest, job)).toEqual(previous);
  expect(await invoke(reserve, request)).toBe('old');
  expect(schedule).not.toHaveBeenCalled();
  await invoke(reserve, { ...request, regenerate: true });
  await invoke(reserve, { ...request, regenerate: true });
  expect(schedule).toHaveBeenCalledTimes(2); // worker + timeout
  expect(await invoke(latest, job)).toEqual(previous);
  await invoke(publish, { id: 'id', attempt: 1, status: 'failed', sections: [] });
  expect(await invoke(latest, job)).toEqual(previous);
  expect(row?.transcriptHash).toBe('old');
  expect(await invoke(read, { ...job, transcriptHash: 'new' })).toEqual(previous);
  await invoke(reserve, { ...request, regenerate: true });
  await invoke(publish, { id: 'id', attempt: 2, status: 'completed', sections: ['replacement'] });
  expect(await invoke(latest, job)).toEqual({ done: true, sections: ['replacement'] });
  expect(await invoke(reserve, request)).toBe('new');
  expect(schedule).toHaveBeenCalledTimes(4);
});
