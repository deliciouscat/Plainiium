import type { ExtractedYouTubeParts } from '../../extractor/types';
import type { ExtensionViewState } from '../../store/app-store';
import { MainPage } from './main-page/main-page';
import type { MountedYouTubePart } from './types';
import { VideoPage } from './video-page/video-page';

export interface PageManagerOptions {
  getViewState: () => ExtensionViewState;
  onViewStateChange: (patch: Partial<ExtensionViewState>) => void;
}

/** 추출 결과에 맞는 독립 page 모듈을 mount/unmount하는 UI 진입점입니다. */
export class PageManager {
  private mainPage: MainPage | null = null;
  private videoPage: VideoPage | null = null;

  constructor(private readonly options: PageManagerOptions) {}

  reconcile(parts: ExtractedYouTubeParts): void {
    const homeFeed = parts.homeFeed;
    const hasVideoParts = Boolean(parts.watchRecommendations || parts.watchComments);

    if (homeFeed) {
      this.videoPage?.destroy();
      this.videoPage = null;
      if (this.mainPage && this.mainPage.sourceElement !== homeFeed.element) {
        this.mainPage.destroy();
        this.mainPage = null;
      }
      if (this.mainPage) this.mainPage.sync(homeFeed);
      else if (homeFeed.element.isConnected) {
        this.mainPage = new MainPage(homeFeed, this.options);
      }
      return;
    }

    this.mainPage?.destroy();
    this.mainPage = null;

    if (hasVideoParts) {
      this.videoPage ??= new VideoPage(this.options);
      this.videoPage.reconcile(parts);
    } else {
      this.videoPage?.destroy();
      this.videoPage = null;
    }
  }

  applyViewState(view: ExtensionViewState): void {
    this.mainPage?.applyViewState(view);
    this.videoPage?.applyViewState(view);
  }

  getMountedParts(): readonly MountedYouTubePart[] {
    return [
      ...(this.mainPage ? [this.mainPage] : []),
      ...(this.videoPage?.getMountedParts() ?? []),
    ];
  }

  restoreAll(): void {
    this.mainPage?.destroy();
    this.mainPage = null;
    this.videoPage?.destroy();
    this.videoPage = null;
  }
}
