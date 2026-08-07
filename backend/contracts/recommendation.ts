export interface RecommendationProviderRequest {
  user: { clerkUserId: string };
  context: {
    currentVideoId: string;
    mode: 'balanced' | 'explore' | 'focus';
    interests: Array<{ topic: string; weight: number }>;
  };
}

export interface RecommendationProviderResponse {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  reason?: string;
}
