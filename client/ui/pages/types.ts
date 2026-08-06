import type { YouTubePartKey } from '../../extractor/types';

export interface MountedYouTubePart {
  key: YouTubePartKey;
  sourceElement: HTMLElement;
  frameElement: HTMLElement;
  nativeSlotElement: HTMLElement;
  placeholderElement: HTMLElement;
}
