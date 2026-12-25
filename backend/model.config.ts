// OpenRouter request settings. Change the model here for every indexing path.
export const modelConfig = {
  semanticIndexing: {
    models: {
      solar: 'upstage/solar-mini-4-5',
      gemma: 'google/gemma-4-26b-a4b-it',
    },
    solarRoutes: ['ko:ko-KR', 'en:ko-KR', 'en:en-US', 'ja:ja-JP'],
    temperature: 0.17,
    max_tokens: 16384,
  },
} as const;
