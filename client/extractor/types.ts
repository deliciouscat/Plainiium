export type YouTubePageKind = 'home' | 'watch' | 'unsupported';

export type YouTubePartKey =
  | 'homeFeed'
  | 'watchRecommendations'
  | 'watchComments';

export interface ExtractedYouTubePart {
  key: YouTubePartKey;
  element: HTMLElement;
  /** 유지보수 시 어떤 selector가 성공했는지 확인하기 위한 진단 정보입니다. */
  matchedSelector: string;
  groups?: {
    recommendations?: HTMLElement[];
    shorts?: HTMLElement[];
  };
}

export type ExtractedYouTubeParts = Partial<
  Record<YouTubePartKey, ExtractedYouTubePart>
>;

export interface YouTubeExtraction {
  page: YouTubePageKind;
  secondaryHost?: HTMLElement;
  videoId?: string;
  url: string;
  parts: ExtractedYouTubeParts;
}

export interface YouTubeExtractor {
  extract(root?: ParentNode, location?: Pick<Location, 'pathname' | 'href'>): YouTubeExtraction;
}
