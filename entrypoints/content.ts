import { YouTubeDomExtractor } from '../client/extractor/youtube-dom-extractor';
import { YouTubeNavigationObserver } from '../client/extractor/youtube-navigation-observer';
import { appStore } from '../client/store/app-store';
import { YouTubeFrameLayout } from '../client/ui/youtube-frame-layout';
import '../client/ui/youtube-frame.css';
import '../client/ui/components/recommendation-source-toggle.css';

export default defineContentScript({
  matches: ['*://www.youtube.com/*'],
  runAt: 'document_idle',

  async main(ctx) {
    await appStore.loadSettings();

    const extractor = new YouTubeDomExtractor();
    const layout = new YouTubeFrameLayout({
      getViewState: () => appStore.getState().view,
      onViewStateChange: (patch) => appStore.updateView(patch),
    });
    const unsubscribeStore = appStore.subscribe((state) => {
      layout.applyViewState(state.view);
    });

    const reconcile = () => {
      if (!appStore.getState().settings.enabled) {
        layout.restoreAll();
        appStore.clearExtraction();
        return;
      }

      const extraction = extractor.extract();
      appStore.setExtraction(extraction);
      layout.reconcile(extraction.parts);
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
      layout.restoreAll();
      appStore.clearExtraction();
      unsubscribeStore();
    });
  },
});
