import type { ExtractedYouTubePart, ExtractedYouTubeParts } from '../../../extractor/types';
import type { RecommendationSource } from '../../../domain/recommendation';
import type { ExtensionViewState } from '../../../store/app-store';
import { locale } from '../../assets/locales/_index';
import { Placeholder } from '../../elements/placeholder/placeholder';
import { RecommendationSourceToggle } from '../../elements/toggle/recommendation-source-toggle';
import type { MountedYouTubePart } from '../types';

export interface VideoPageOptions {
  getViewState: () => ExtensionViewState;
  onViewStateChange: (patch: Partial<ExtensionViewState>) => void;
}

interface SourcePosition {
  parent: Node;
  nextSibling: Node | null;
}

class VideoPartFrame implements MountedYouTubePart {
  readonly key = 'watchRecommendations' as const;
  readonly frameElement: HTMLElement;
  readonly nativeSlotElement: HTMLElement;
  readonly placeholderElement: HTMLElement;
  readonly sourceElement: HTMLElement;
  private readonly sourcePosition: SourcePosition;
  private readonly sourceToggle: RecommendationSourceToggle;

  constructor(part: ExtractedYouTubePart, options: VideoPageOptions) {
    if (!part.element.parentNode) {
      throw new Error('Detached video part: watchRecommendations');
    }
    this.sourceElement = part.element;
    this.sourcePosition = {
      parent: part.element.parentNode,
      nextSibling: part.element.nextSibling,
    };

    this.frameElement = document.createElement('section');
    this.frameElement.dataset.plainiiPage = 'video';
    this.frameElement.dataset.plainiiVideoPart = this.key;
    this.frameElement.dataset.ycrFrame = '';
    this.frameElement.dataset.ycrPart = this.key;
    this.frameElement.setAttribute('aria-label', locale.frame.watchRecommendations.title);

    const toolbar = document.createElement('div');
    toolbar.dataset.plainiiVideoToolbar = '';
    this.sourceToggle = new RecommendationSourceToggle({
      value: options.getViewState().watchRecommendationSource,
      onChange: (watchRecommendationSource) =>
        options.onViewStateChange({ watchRecommendationSource }),
    });
    toolbar.append(this.sourceToggle.element);
    this.frameElement.append(toolbar);

    const placeholder = new Placeholder(locale.frame.watchRecommendations);
    this.placeholderElement = placeholder.element;
    this.frameElement.append(this.placeholderElement);

    this.nativeSlotElement = document.createElement('div');
    this.nativeSlotElement.dataset.plainiiNativeSlot = '';
    this.frameElement.append(this.nativeSlotElement);
    this.setNativeSlotVisible(false);

    this.sourcePosition.parent.insertBefore(this.frameElement, this.sourceElement);
    this.nativeSlotElement.append(this.sourceElement);
    this.applyViewState(options.getViewState());
  }

  applyViewState(view: ExtensionViewState): void {
    this.applyRecommendationSource(view.watchRecommendationSource);
  }

  destroy(): void {
    this.sourceToggle.destroy();
    const { parent, nextSibling } = this.sourcePosition;
    if (nextSibling?.parentNode === parent) {
      parent.insertBefore(this.sourceElement, nextSibling);
    } else {
      parent.appendChild(this.sourceElement);
    }
    this.frameElement.remove();
  }

  private applyRecommendationSource(source: RecommendationSource): void {
    const showYouTube = source === 'youtube';
    this.setNativeSlotVisible(showYouTube);
    this.placeholderElement.hidden = showYouTube;
    this.frameElement.dataset.plainiiRecommendationSource = source;
    this.sourceToggle.setValue(source);
  }

  private setNativeSlotVisible(visible: boolean): void {
    this.nativeSlotElement.hidden = !visible;
    this.nativeSlotElement.inert = !visible;
    this.nativeSlotElement.setAttribute('aria-hidden', String(!visible));
  }
}

/** YouTube video page의 추천 골격과 native slot을 소유합니다. */
export class VideoPage {
  private mounted: VideoPartFrame | null = null;

  constructor(private readonly options: VideoPageOptions) {}

  reconcile(parts: ExtractedYouTubeParts): void {
    const next = parts.watchRecommendations;
    const current = this.mounted;

    if (current && (!next || next.element !== current.sourceElement)) {
      current.destroy();
      this.mounted = null;
    }

    if (next && !this.mounted && next.element.isConnected) {
      this.mounted = new VideoPartFrame(next, this.options);
    }
  }

  applyViewState(view: ExtensionViewState): void {
    this.mounted?.applyViewState(view);
  }

  getMountedParts(): readonly MountedYouTubePart[] {
    return this.mounted ? [this.mounted] : [];
  }

  destroy(): void {
    this.mounted?.destroy();
    this.mounted = null;
  }
}
