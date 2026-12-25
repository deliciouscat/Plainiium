import type {
  ExtractedYouTubePart,
  YouTubeExtraction,
  YouTubeExtractor,
  YouTubePageKind,
  YouTubePartKey,
} from './types';

type SelectorRegistry = Record<YouTubePartKey, readonly string[]>;

/**
 * 변동이 잦은 YouTube DOM selector를 이 Adapter 한 곳에 격리합니다.
 * 앞쪽 selector일수록 범위가 좁고 안전하며, 뒤쪽 selector는 구조 변경용 fallback입니다.
 */
export const YOUTUBE_PART_SELECTORS: SelectorRegistry = {
  homeFeed: [
    'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
    'ytd-browse[page-subtype="home"] #contents.ytd-rich-grid-renderer',
    'ytd-two-column-browse-results-renderer ytd-rich-grid-renderer',
  ],
  watchRecommendations: [
    'ytd-watch-flexy #secondary #related',
    'ytd-watch-flexy ytd-watch-next-secondary-results-renderer',
    '#secondary ytd-watch-next-secondary-results-renderer',
  ],
  watchComments: [
    'ytd-watch-flexy #below ytd-comments#comments',
    'ytd-watch-flexy ytd-comments#comments',
    'ytd-comments#comments',
  ],
};

export class YouTubeDomExtractor implements YouTubeExtractor {
  extract(
    root: ParentNode = document,
    location: Pick<Location, 'pathname' | 'href'> = window.location,
  ): YouTubeExtraction {
    const page = this.getPageKind(location.pathname);
    const videoId = page === 'watch' ? new URL(location.href, document.baseURI).searchParams.get('v') : null;
    const secondary = page === 'watch'
      ? root.querySelector<HTMLElement>('ytd-watch-flexy:not([hidden]) #secondary')
      : null;
    const secondaryHost = secondary?.querySelector<HTMLElement>('#secondary-inner') ?? secondary;

    return {
      page,
      ...(videoId ? { videoId } : {}),
      ...(secondaryHost ? { secondaryHost } : {}),
      url: location.href,
      parts: this.extractForPage(page, root),
    };
  }

  private getPageKind(pathname: string): YouTubePageKind {
    if (pathname === '/') return 'home';
    if (pathname === '/watch') return 'watch';
    return 'unsupported';
  }

  private extractForPage(page: YouTubePageKind, root: ParentNode) {
    if (page === 'home') {
      const homeFeed = this.findPart('homeFeed', root);
      return homeFeed ? { homeFeed: this.partitionHomeFeed(homeFeed) } : {};
    }

    if (page === 'watch') {
      const watchRecommendations = this.findPart('watchRecommendations', root);
      const watchComments = this.findPart('watchComments', root);

      return {
        ...(watchRecommendations ? { watchRecommendations } : {}),
        ...(watchComments ? { watchComments } : {}),
      };
    }

    return {};
  }

  private findPart(
    key: YouTubePartKey,
    root: ParentNode,
  ): ExtractedYouTubePart | null {
    for (const selector of YOUTUBE_PART_SELECTORS[key]) {
      const element = root.querySelector<HTMLElement>(selector);
      if (element) return { key, element, matchedSelector: selector };
    }

    return null;
  }

  private partitionHomeFeed(part: ExtractedYouTubePart): ExtractedYouTubePart {
    const contents =
      part.element.querySelector<HTMLElement>(':scope > #contents') ??
      part.element.querySelector<HTMLElement>('#contents');
    const children = contents ? [...contents.children] : [];

    return {
      ...part,
      groups: {
        recommendations: children.filter(
          (element): element is HTMLElement =>
            element instanceof HTMLElement && element.matches('ytd-rich-item-renderer'),
        ),
        shorts: children.filter(
          (element): element is HTMLElement =>
            element instanceof HTMLElement &&
            element.matches('ytd-rich-section-renderer') &&
            Boolean(
              element.querySelector(
                'ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts]',
              ),
            ),
        ),
      },
    };
  }
}
