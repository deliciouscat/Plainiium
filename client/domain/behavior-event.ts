import type { RecommendationSource } from './recommendation';

export type VideoReaction = 'like' | 'dislike' | 'none';
export type CommentReaction = 'like' | 'dislike' | 'none';

interface BehaviorEventContext {
  pageUrl: string;
  videoId?: string;
}

export type BehaviorEventData = BehaviorEventContext &
  (
    | {
        type: 'recommendation_impression';
        payload: {
          impressionId: string;
          source: RecommendationSource;
          recommendations: Array<{ videoId: string; position: number }>;
        };
      }
    | {
        type: 'video_transition';
        payload: {
          fromVideoId?: string;
          toVideoId: string;
          source: RecommendationSource | 'direct' | 'unknown';
          impressionId?: string;
        };
      }
    | {
        type: 'video_reaction_changed';
        payload: { reaction: VideoReaction };
      }
    | {
        type: 'comment_reaction_changed';
        payload: { commentId: string; reaction: CommentReaction };
      }
  );

/** Collector가 생성하고 session이 식별자와 발생 시각을 보완하기 전의 이벤트입니다. */
export type BehaviorSignal = BehaviorEventData & { occurredAt?: number };

/** 백엔드로 전송되는 정규화된 사용자 행동 이벤트입니다. */
export type BehaviorEvent = BehaviorEventData & {
  eventId: string;
  sessionId: string;
  occurredAt: number;
};
