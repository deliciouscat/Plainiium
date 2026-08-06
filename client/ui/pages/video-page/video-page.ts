import type {
  ExtractedYouTubePart,
  ExtractedYouTubeParts,
  YouTubePartKey,
} from '../../../extractor/types';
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
  readonly frameElement: HTMLElement;
  readonly nativeSlotElement: HTMLElement;
  readonly placeholderElement: HTMLElement;
  readonly sourceElement: HTMLElement;
  private readonly sourcePosition: SourcePosition;
  private sourceToggle: RecommendationSourceToggle | null = null;

  constructor(
    readonly key: Extract<'watchRecommendations' | 'watchComments', YouTubePartKey>,
    part: ExtractedYouTubePart,
    private readonly options: VideoPageOptions,
  ) {
    if (!part.element.parentNode) throw new Error(`Detached video part: ${key}`);
    this.sourceElement = part.element;
    this.sourcePosition = {
      parent: part.element.parentNode,
      nextSibling: part.element.nextSibling,
    };

    this.frameElement = document.createElement('section');
    this.frameElement.dataset.plainiiPage = 'video';
    this.frameElement.dataset.plainiiVideoPart = key;
    this.frameElement.dataset.ycrFrame = '';
    this.frameElement.dataset.ycrPart = key;

    const copy =
      key === 'watchRecommendations'
        ? locale.frame.watchRecommendations
        : locale.frame.watchComments;
    this.frameElement.setAttribute('aria-label', copy.title);

    if (key === 'watchRecommendations') this.frameElement.append(this.createToolbar());

    const placeholder = new Placeholder(copy);
    this.placeholderElement = placeholder.element;
    this.frameElement.append(this.placeholderElement);

    if (key === 'watchComments') this.frameElement.append(this.createCommentsControl());

    this.nativeSlotElement = document.createElement('div');
    this.nativeSlotElement.dataset.plainiiNativeSlot = '';
    this.frameElement.append(this.nativeSlotElement);
    this.setNativeSlotVisible(false);

    this.sourcePosition.parent.insertBefore(this.frameElement, this.sourceElement);
    this.nativeSlotElement.append(this.sourceElement);
    this.frameElement.addEventListener('click', this.handleClick);
    this.applyViewState(options.getViewState());
  }

  applyViewState(view: ExtensionViewState): void {
    if (this.key === 'watchRecommendations') {
      this.applyRecommendationSource(view.watchRecommendationSource);
    } else {
      this.applyCommentsOpen(view.watchCommentsOpen);
    }
  }

  destroy(): void {
    this.frameElement.removeEventListener('click', this.handleClick);
    this.sourceToggle?.destroy();
    const { parent, nextSibling } = this.sourcePosition;
    if (nextSibling?.parentNode === parent) {
      parent.insertBefore(this.sourceElement, nextSibling);
    } else {
      parent.appendChild(this.sourceElement);
    }
    this.frameElement.remove();
  }

  private createToolbar(): HTMLElement {
    const toolbar = document.createElement('div');
    toolbar.dataset.plainiiVideoToolbar = '';
    this.sourceToggle = new RecommendationSourceToggle({
      value: this.options.getViewState().watchRecommendationSource,
      onChange: (watchRecommendationSource) =>
        this.options.onViewStateChange({ watchRecommendationSource }),
    });
    toolbar.append(this.sourceToggle.element);
    return toolbar;
  }

  private createCommentsControl(): HTMLElement {
    const controls = document.createElement('div');
    controls.dataset.plainiiCommentsControls = '';
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.plainiiCommentsTrigger = '';
    button.setAttribute('aria-expanded', 'false');
    controls.append(button);
    return controls;
  }

  private applyCommentsOpen(open: boolean): void {
    this.setNativeSlotVisible(open);
    this.placeholderElement.hidden = open;
    const button = this.frameElement.querySelector<HTMLButtonElement>(
      '[data-plainii-comments-trigger]',
    );
    if (button) {
      button.textContent = open
        ? locale.frame.comments.close
        : locale.frame.comments.open;
      button.setAttribute('aria-expanded', String(open));
    }
  }

  private applyRecommendationSource(source: RecommendationSource): void {
    const showYouTube = source === 'youtube';
    this.setNativeSlotVisible(showYouTube);
    this.placeholderElement.hidden = showYouTube;
    this.frameElement.dataset.plainiiRecommendationSource = source;
    this.sourceToggle?.setValue(source);
  }

  private setNativeSlotVisible(visible: boolean): void {
    this.nativeSlotElement.hidden = !visible;
    this.nativeSlotElement.inert = !visible;
    this.nativeSlotElement.setAttribute('aria-hidden', String(!visible));
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const trigger = (event.target as Element).closest<HTMLButtonElement>(
      '[data-plainii-comments-trigger]',
    );
    if (!trigger || !this.frameElement.contains(trigger)) return;
    const view = this.options.getViewState();
    this.options.onViewStateChange({ watchCommentsOpen: !view.watchCommentsOpen });
  };
}

/** YouTube video page의 추천·댓글 골격과 native slot을 소유합니다. */
export class VideoPage {
  private readonly mounted = new Map<YouTubePartKey, VideoPartFrame>();

  constructor(private readonly options: VideoPageOptions) {}

  reconcile(parts: ExtractedYouTubeParts): void {
    const keys = ['watchRecommendations', 'watchComments'] as const;
    for (const key of keys) {
      const next = parts[key];
      const current = this.mounted.get(key);
      if (current && (!next || next.element !== current.sourceElement)) {
        current.destroy();
        this.mounted.delete(key);
      }
      if (next && !this.mounted.has(key) && next.element.isConnected) {
        this.mounted.set(key, new VideoPartFrame(key, next, this.options));
      }
    }
  }

  applyViewState(view: ExtensionViewState): void {
    this.mounted.forEach((part) => part.applyViewState(view));
  }

  getMountedParts(): readonly MountedYouTubePart[] {
    return [...this.mounted.values()];
  }

  destroy(): void {
    this.mounted.forEach((part) => part.destroy());
    this.mounted.clear();
  }
}
