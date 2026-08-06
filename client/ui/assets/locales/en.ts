import type { LocaleDictionary } from './_types';

export const en = {
  extension: {
    name: 'YouTube Custom Rec',
    description: 'A third-party YouTube recommendation algorithm you control',
  },
  frame: {
    homeFeed: {
      eyebrow: 'PLAINII FEED',
      title: 'Recommendation feed slot',
      description: 'Plainii recommendations will appear here.',
    },
    watchRecommendations: {
      eyebrow: 'PLAINII RECOMMENDATIONS',
      title: 'Recommended videos slot',
      description: 'Plainii recommended videos will appear here.',
    },
    watchComments: {
      eyebrow: 'COMMENTS',
      title: 'Comments slot',
      description: 'Plainii comments will appear here.',
    },
    home: {
      recommendations: 'YouTube recommendations',
      shorts: 'YouTube Shorts',
    },
    comments: {
      open: 'Show original YouTube comments',
      close: 'Hide original YouTube comments',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `Recommendation source: ${source}`,
  },
  popup: {
    loading: 'Loading settings…',
    brand: 'YT / CUSTOM REC',
    title: 'Recommendation settings',
    enabled: 'Enable custom recommendations',
    backendUrl: 'Backend URL',
    steeringNotice: 'Topic interests and detailed steering controls are coming next.',
  },
} as const satisfies LocaleDictionary;
