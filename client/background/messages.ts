import type { BehaviorEvent } from '../domain/behavior-event';
import type { RecommendationRequest } from '../domain/recommendation';

export type BackgroundMessage =
  | { type: 'SESSION_STATUS' }
  | { type: 'OPEN_SIGN_IN' }
  | { type: 'READ_CAPTIONS'; videoId: string }
  | { type: 'PUBLIC_VIDEO'; videoId: string }
  | { type: 'PING' }
  | { type: 'FETCH_RECOMMENDATIONS'; payload: RecommendationRequest }
  | { type: 'INGEST_BEHAVIOR_EVENTS'; payload: { events: BehaviorEvent[] } };

export type BackgroundResponse =
  | { ok: true; recommendations?: unknown[]; accepted?: number }
  | { ok: false; error: string };
