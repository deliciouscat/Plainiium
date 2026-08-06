import type { RecommendationRequest } from '../domain/recommendation';

export type BackgroundMessage =
  | { type: 'PING' }
  | { type: 'FETCH_RECOMMENDATIONS'; payload: RecommendationRequest };
