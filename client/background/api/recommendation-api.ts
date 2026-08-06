import type {
  Recommendation,
  RecommendationRequest,
} from '../../domain/recommendation';

export class RecommendationApi {
  constructor(private readonly baseUrl: string) {}

  async getRecommendations(
    request: RecommendationRequest,
    signal?: AbortSignal,
  ): Promise<Recommendation[]> {
    const response = await fetch(`${this.baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
      ...(signal ? { signal } : {}),
    });

    if (!response.ok) {
      throw new Error(`Recommendation API failed: ${response.status}`);
    }

    return (await response.json()) as Recommendation[];
  }
}
