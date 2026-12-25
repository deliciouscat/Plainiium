import '../client/ui/elements/glass-frame/glass-frame.css';
import '../client/ui/components/recommendations/recommendations.css';
import { BehaviorEventBuffer } from '../client/behavior/behavior-event-buffer';
import { BehaviorSession } from '../client/behavior/behavior-session';
import { YouTubeBehaviorObserver } from '../client/behavior/youtube-behavior-observer';
import type {
  BackgroundMessage,
  BackgroundResponse,
} from '../client/background/messages';
import { YouTubeDomExtractor } from '../client/extractor/youtube-dom-extractor';
import { YouTubeNavigationObserver } from '../client/extractor/youtube-navigation-observer';
import { appStore } from '../client/store/app-store';
import { PageManager } from '../client/ui/pages/page-manager';
import '../client/ui/components/timeline/timeline.css';
import '../client/ui/elements/carousel/carousel.css';
import '../client/ui/elements/dropUp/drop-up.css';
import '../client/ui/elements/placeholder/placeholder.css';
import '../client/ui/elements/toggle/toggle.css';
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
    const behaviorObserver = new YouTubeBehaviorObserver({
      // Collector 구현이 준비되면 이 배열에 주입합니다.
      collectors: [],
      session: new BehaviorSession(),
      buffer: new BehaviorEventBuffer({
        send: async (events) => {
          const message = {
            type: 'INGEST_BEHAVIOR_EVENTS',
            payload: { events: [...events] },
          } satisfies BackgroundMessage;
          const response = (await browser.runtime.sendMessage(message)) as BackgroundResponse;
          if (!response.ok) throw new Error(response.error);
        },
        onError: (error) => console.warn('[Plainii behavior]', error),
      }),
      document,
      getLocation: () => location,
      isEnabled: () => appStore.getState().settings.enabled,
    });

    const reconcile = () => {
      if (!appStore.getState().settings.enabled) {
        pages.restoreAll();
        appStore.clearExtraction();
        return;
      }

      const extraction = extractor.extract();
      appStore.setExtraction(extraction);
      pages.reconcile(extraction);
      behaviorObserver.reconcile(extraction);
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
    behaviorObserver.start();
    observer.start();

    ctx.onInvalidated(() => {
      browser.storage.onChanged.removeListener(syncSettings);
      observer.stop();
      pages.restoreAll();
      appStore.clearExtraction();
      unsubscribeStore();
      void behaviorObserver.stop().catch((error: unknown) => {
        console.warn('[Plainii behavior]', error);
      });
    });
  },
});
