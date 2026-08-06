export type SteeringMode = 'balanced' | 'explore' | 'focus';
export type RecommendationSource = 'youtube' | 'plainii';

export interface Interest {
  topic: string;
  weight: number;
}

export interface Recommendation {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  reason?: string;
}

export interface RecommendationRequest {
  currentVideoId: string;
  mode: SteeringMode;
  interests: Interest[];
}
