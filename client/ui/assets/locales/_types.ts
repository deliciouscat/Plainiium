export interface LocaleDictionary {
  extension: {
    name: string;
    description: string;
  };
  frame: {
    homeFeed: {
      eyebrow: string;
      title: string;
      description: string;
    };
    semanticIndexing: {
      scrollToCurrent: string;
      regenerate: string;
      copy: string;
      copied: string;
      copyFailed: string;
      eyebrow: string;
      title: string;
      language: string;
      generate: string;
      loading: string;
      retry: string;
      noTranscript: string;
      missing: string;
      failed: string;
      auth: string;
      loginFailed: string;
      configuration: string;
      empty: string;
      description: string;
    };
    watchRecommendations: {
      eyebrow: string;
      title: string;
      description: string;
    };
    home: {
      recommendations: string;
      shorts: string;
    };
  };
  recommendationSource: {
    youtube: string;
    plainii: string;
    ariaLabel: (source: string) => string;
  };
  popup: {
    loading: string;
    missingClerkConfiguration: string;
    brand: string;
    title: string;
    enabled: string;
    backendUrl: string;
    steeringNotice: string;
    auth: {
      signIn: string;
      signedIn: string;
      signOut: string;
    };
  };
}
