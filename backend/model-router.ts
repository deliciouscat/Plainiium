import { modelConfig } from './model.config';
import { detectTranscriptLanguage } from './transcript-language';
import type { TimelineRequest } from '../client/domain/timeline';

export function routeTimeline({ segments, language }: TimelineRequest) {
  const source = detectTranscriptLanguage(segments);
  const { models, solarRoutes, temperature, max_tokens } = modelConfig.semanticIndexing;
  const solar = solarRoutes.some(pair => pair === source + ':' + language);
  return { source, settings: { model: solar ? models.solar : models.gemma, temperature, max_tokens } };
}
