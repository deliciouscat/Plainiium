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
    home: {
      recommendations: 'YouTube recommendations',
      shorts: 'YouTube Shorts',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `Recommendation source: ${source}`,
  },
  popup: {
    loading: 'Loading settings…',
    missingClerkConfiguration: 'Missing Clerk configuration. Copy .env.example to .env.',
    brand: 'YT / CUSTOM REC',
    title: 'Recommendation settings',
    enabled: 'Enable custom recommendations',
    backendUrl: 'Backend URL',
    steeringNotice: 'Topic interests and detailed steering controls are coming next.',
    auth: {
      signIn: 'Sign in',
      signedIn: 'Signed in',
      signOut: 'Sign out',
    },
  },
} as const satisfies LocaleDictionary;
