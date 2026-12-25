import type { RecommendationSource } from '../../../domain/recommendation';
import type { ExtensionViewState } from '../../../store/app-store';
import { locale } from '../../assets/locales/_index';
import { Placeholder } from '../../elements/placeholder/placeholder';
import { RecommendationSourceToggle } from './source-toggle';
import type { MountedYouTubePart } from '../types';

export interface RecommendationOptions {
  getViewState: () => ExtensionViewState;
  onViewStateChange: (patch: Partial<ExtensionViewState>) => void;
}

export class Recommendations {
  readonly frameElement = document.createElement('section');
  private readonly nativeSlotElement = document.createElement('div');
  private readonly placeholderElement = new Placeholder(locale.frame.watchRecommendations).element;
  private readonly sourceToggle: RecommendationSourceToggle;
  private mounted: MountedYouTubePart | null = null;
  private anchor: Comment | null = null;

  constructor(options: RecommendationOptions) {
    this.frameElement.dataset.plainiiGlass = '';
    this.frameElement.dataset.plainiiVideoPart = 'watchRecommendations';
    this.frameElement.dataset.ycrFrame = '';
    this.frameElement.dataset.ycrPart = 'watchRecommendations';
    this.frameElement.setAttribute('aria-label', locale.frame.watchRecommendations.title);

    const toolbar = document.createElement('div');
    toolbar.dataset.plainiiDivider = '';
    toolbar.dataset.plainiiVideoToolbar = '';
    this.sourceToggle = new RecommendationSourceToggle({
      value: options.getViewState().watchRecommendationSource,
      onChange: (watchRecommendationSource) =>
        options.onViewStateChange({ watchRecommendationSource }),
    });
    toolbar.append(this.sourceToggle.element);
    this.nativeSlotElement.dataset.plainiiNativeSlot = '';
    this.frameElement.append(toolbar, this.placeholderElement, this.nativeSlotElement);
    this.applyViewState(options.getViewState());
  }

  reconcile(host?: HTMLElement, source?: HTMLElement) {
    const next = source && host?.contains(source) ? source : null;
    if (this.mounted && (this.mounted.sourceElement !== next ||
        next?.parentNode !== this.nativeSlotElement)) {
      this.restoreSource();
    }

    if (next && !this.mounted) {
      // 원래 위치에 표식을 남겨 주변 노드가 바뀌어도 정확히 복원한다.
      this.anchor = document.createComment('plainii:watchRecommendations');
      next.before(this.anchor);
      this.nativeSlotElement.append(next);
      this.mounted = {
        key: 'watchRecommendations',
        sourceElement: next,
        frameElement: this.frameElement,
        nativeSlotElement: this.nativeSlotElement,
        placeholderElement: this.placeholderElement,
      };
    }
  }

  private restoreSource(): void {
    const source = this.mounted?.sourceElement;
    if (source && source.parentNode === this.nativeSlotElement) {
      if (this.anchor?.parentNode) this.anchor.replaceWith(source);
      else this.frameElement.after(source);
    }
    this.anchor?.remove();
    this.anchor = null;
    this.mounted = null;
  }

  getMountedParts(): readonly MountedYouTubePart[] {
    return this.mounted ? [this.mounted] : [];
  }

  destroy(): void {
    this.sourceToggle.destroy();
    this.restoreSource();
    this.frameElement.remove();
  }

  applyViewState(view: ExtensionViewState): void {
    this.applyRecommendationSource(view.watchRecommendationSource);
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
