import { TimelinePanel } from '../../components/timeline/timeline';
import { Recommendations, type RecommendationOptions } from '../../components/recommendations/recommendations';
import { locale } from '../../assets/locales/_index';
import type { ExtensionViewState } from '../../../store/app-store';

export class VideoPage {
  private readonly timeline = new TimelinePanel();
  private readonly stack = document.createElement('div');
  private readonly recommendations: Recommendations;

  constructor(options: RecommendationOptions) {
    this.recommendations = new Recommendations(options);
    this.recommendations.frameElement.dataset.plainiiPage = 'video';
    this.stack.dataset.plainiiVideoStack = '';
    const indexing = document.createElement('section');
    indexing.dataset.plainiiPage = 'video';
    indexing.dataset.plainiiVideoPart = 'semanticIndexing';
    indexing.setAttribute('aria-label', locale.frame.semanticIndexing.title);
    indexing.append(this.timeline.element);
    this.stack.append(indexing, this.recommendations.frameElement);
  }

  reconcile(host?: HTMLElement, source?: HTMLElement, videoId = '') {
    this.timeline.bind(videoId);
    this.recommendations.reconcile(host?.isConnected ? host : undefined, source);
    if (!host?.isConnected) this.stack.remove();
    else if (host.firstElementChild !== this.stack) host.prepend(this.stack);
  }

  getMountedParts() { return this.recommendations.getMountedParts(); }
  applyViewState(view: ExtensionViewState) { this.recommendations.applyViewState(view); }

  destroy() {
    this.timeline.destroy();
    this.recommendations.destroy();
    this.stack.remove();
  }
}
