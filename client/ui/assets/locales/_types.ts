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
    watchRecommendations: {
      eyebrow: string;
      title: string;
      description: string;
    };
    watchComments: {
      eyebrow: string;
      title: string;
      description: string;
    };
    home: {
      recommendations: string;
      shorts: string;
    };
    comments: {
      open: string;
      close: string;
    };
  };
  recommendationSource: {
    youtube: string;
    plainii: string;
    ariaLabel: (source: string) => string;
  };
  popup: {
    loading: string;
    brand: string;
    title: string;
    enabled: string;
    backendUrl: string;
    steeringNotice: string;
  };
}
