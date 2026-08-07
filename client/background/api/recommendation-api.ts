import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import type {
  Recommendation,
  RecommendationRequest,
} from '../../domain/recommendation';

const getRecommendationsAction = makeFunctionReference<
  'action',
  RecommendationRequest,
  Recommendation[]
>('recommendations:getForContext');

export class RecommendationApi {
  constructor(
    private readonly convexUrl: string,
    private readonly getToken: () => Promise<string>,
  ) {}

  async getRecommendations(
    request: RecommendationRequest,
    signal?: AbortSignal,
  ): Promise<Recommendation[]> {
    const token = await this.getToken();
    const client = new ConvexHttpClient(this.convexUrl, {
      auth: token,
      fetch: (input, init) => fetch(input, { ...init, ...(signal ? { signal } : {}) }),
    });
    return await client.action(getRecommendationsAction, request);
  }
}
