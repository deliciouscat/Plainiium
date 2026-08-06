import { YouTubeDomExtractor } from '../client/extractor/youtube-dom-extractor';
import { YouTubeNavigationObserver } from '../client/extractor/youtube-navigation-observer';
import { appStore } from '../client/store/app-store';
import { PageManager } from '../client/ui/pages/page-manager';
import '../client/ui/elements/carousel/carousel.css';
import '../client/ui/elements/dropUp/drop-up.css';
import '../client/ui/elements/placeholder/placeholder.css';
import '../client/ui/elements/toggle/recommendation-source-toggle.css';
import '../client/ui/pages/main-page/main-page.css';
import '../client/ui/pages/video-page/video-page.css';

export default defineContentScript({
  matches: ['*://www.youtube.com/*'],
  runAt: 'document_idle',

  async main(ctx) {
    await appStore.loadSettings();

    const extractor = new YouTubeDomExtractor();
    const pages = new PageManager({
      getViewState: () => appStore.getState().view,
      onViewStateChange: (patch) => appStore.updateView(patch),
    });
    const unsubscribeStore = appStore.subscribe((state) => {
      pages.applyViewState(state.view);
    });

    const reconcile = () => {
      if (!appStore.getState().settings.enabled) {
        pages.restoreAll();
        appStore.clearExtraction();
        return;
      }

      const extraction = extractor.extract();
      appStore.setExtraction(extraction);
      pages.reconcile(extraction.parts);
    };

    const observer = new YouTubeNavigationObserver(reconcile);

    const syncSettings = (
      changes: Record<string, Browser.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local' || !changes.settings) return;
      void appStore.loadSettings().then(() => observer.refresh());
    };

    browser.storage.onChanged.addListener(syncSettings);
    observer.start();

    ctx.onInvalidated(() => {
      browser.storage.onChanged.removeListener(syncSettings);
      observer.stop();
      pages.restoreAll();
      appStore.clearExtraction();
      unsubscribeStore();
    });
  },
});
