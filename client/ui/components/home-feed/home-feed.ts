import type { ExtractedYouTubePart } from '../../../extractor/types';
import type { ExtensionViewState, HomeDrawer } from '../../../store/app-store';
import { locale } from '../../assets/locales/_index';
import { Carousel } from '../../elements/carousel/carousel';
import { DropUp } from '../../elements/dropUp/drop-up';
import { Placeholder } from '../../elements/placeholder/placeholder';
import type { MountedYouTubePart } from '../types';

export interface HomeFeedOptions {
  getViewState: () => ExtensionViewState;
  onViewStateChange: (patch: Partial<ExtensionViewState>) => void;
}

interface SourcePosition {
  parent: Node;
  nextSibling: Node | null;
}

/** YouTube main page의 골격과 원본 feed slot 배치를 소유합니다. */
export class HomeFeed implements MountedYouTubePart {
  readonly key = 'homeFeed' as const;
  readonly frameElement: HTMLElement;
  readonly nativeSlotElement: HTMLElement;
  readonly placeholderElement: HTMLElement;
  readonly sourceElement: HTMLElement;
  private readonly sourcePosition: SourcePosition;
  private readonly recommendationCarousel = new Carousel({ itemSize: 'card' });
  private readonly shortsCarousel = new Carousel({ itemSize: 'full' });
  private readonly dropUp: DropUp<Exclude<HomeDrawer, null>>;

  constructor(part: ExtractedYouTubePart, private readonly options: HomeFeedOptions) {
    if (part.key !== 'homeFeed' || !part.element.parentNode) {
      throw new Error('HomeFeed requires an attached homeFeed part');
    }

    this.sourceElement = part.element;
    this.sourcePosition = {
      parent: part.element.parentNode,
      nextSibling: part.element.nextSibling,
    };

    this.frameElement = document.createElement('section');
    this.frameElement.dataset.plainiiComponent = 'home-feed';
    this.frameElement.dataset.ycrFrame = '';
    this.frameElement.dataset.ycrPart = this.key;
    this.frameElement.setAttribute('aria-label', locale.frame.homeFeed.title);

    const placeholder = new Placeholder(locale.frame.homeFeed);
    this.placeholderElement = placeholder.element;
    this.dropUp = new DropUp({
      value: options.getViewState().homeDrawer,
      items: [
        {
          value: 'recommendations',
          label: locale.frame.home.recommendations,
          content: this.recommendationCarousel.element,
        },
        {
          value: 'shorts',
          label: locale.frame.home.shorts,
          content: this.shortsCarousel.element,
        },
      ],
      onChange: (homeDrawer) => options.onViewStateChange({ homeDrawer }),
    });

    this.nativeSlotElement = document.createElement('div');
    this.nativeSlotElement.dataset.plainiiNativeSlot = '';
    this.nativeSlotElement.hidden = true;
    this.nativeSlotElement.inert = true;
    this.nativeSlotElement.setAttribute('aria-hidden', 'true');

    this.frameElement.append(
      this.placeholderElement,
      this.dropUp.element,
      this.nativeSlotElement,
    );
    this.sourcePosition.parent.insertBefore(this.frameElement, this.sourceElement);
    this.nativeSlotElement.append(this.sourceElement);
    this.sync(part);
  }

  sync(part: ExtractedYouTubePart): void {
    this.recommendationCarousel.sync(part.groups?.recommendations ?? []);
    this.shortsCarousel.sync(part.groups?.shorts ?? []);
    this.applyViewState(this.options.getViewState());
  }

  applyViewState(view: ExtensionViewState): void {
    this.dropUp.setValue(view.homeDrawer);
  }

  destroy(): void {
    this.recommendationCarousel.restore();
    this.shortsCarousel.restore();
    this.dropUp.destroy();

    const { parent, nextSibling } = this.sourcePosition;
    if (nextSibling?.parentNode === parent) {
      parent.insertBefore(this.sourceElement, nextSibling);
    } else {
      parent.appendChild(this.sourceElement);
    }
    this.frameElement.remove();
  }
}
