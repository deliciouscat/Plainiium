import { diagnostics } from './timelineDiagnostics';
import { routeTimeline } from '../backend/model-router';
import { anyApi } from 'convex/server';
import { v } from 'convex/values';
import { internalAction } from './_generated/server';
import { job, reference, segments } from './timelineContract';
import { chunkTranscript, type Section } from '../client/domain/timeline';
import { openRouter } from './videoAnalysis';
import { streamTimeline } from './timelineStream';

export const run = internalAction({
  args: { id: v.id('videoTimelines'), attempt: v.number(), language: job.language, reference, segments },
  handler: async (ctx, { id, attempt, language, reference, segments }) => {
    const publish = (status: 'generating' | 'completed' | 'failed', sections: Section[]) =>
      ctx.runMutation(anyApi.timelines!.publish!, { id, attempt, status, sections });
    const { source, settings } = routeTimeline({ language, segments });
    console.info('timeline.route', { jobId: id, attempt, source, language, model: settings.model });
    let stage = 'configuration';
    let chunkNumber = 0;
    let finishReason: unknown;
    const started = Date.now();
    try {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) throw Error('Missing provider');
      const complete: Section[] = [];
      const decoder = new TextDecoder();
      let last = 0;
      for (const chunk of chunkTranscript(segments)) {
        chunkNumber++;
        finishReason = null;
        stage = 'request';
        const response = await openRouter({ language, reference: reference ?? {}, segments: chunk }, key, true, settings);
        if (!response.body) throw Error('Empty stream');
        stage = 'stream';
        const reader = streamTimeline(response.body, chunk, reason => {
          finishReason = reason;
          stage = 'completion';
        }).getReader();
        while (true) {
          const { value, done } = await reader.read();
          if (done) throw Error('Incomplete stream');
          const update: { sections: Section[]; done: boolean } = JSON.parse(decoder.decode(value));
          if (update.done) {
            complete.push(...update.sections);
            break;
          }
          if (Date.now() - last >= 750) {
            stage = 'preview';
            if (!await publish('generating', [...complete, ...update.sections])) return;
            stage = finishReason == null ? 'stream' : 'completion';
            last = Date.now();
          }
        }
      }
      stage = 'validate';
      if (!complete.length) throw Error('Empty timeline');
      stage = 'save';
      await publish('completed', complete);
    } catch (error) {
      console.error('timeline.failed', {
        jobId: id, attempt, stage, chunkNumber, language, segmentCount: segments.length,
        source, ...settings, elapsedMs: Date.now() - started,
        ...diagnostics(error, finishReason),
      });
      await publish('failed', []);
    }
  },
});
