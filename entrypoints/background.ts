import { BehaviorApi } from '../client/background/api/behavior-api';
import { RecommendationApi } from '../client/background/api/recommendation-api';
import { getConvexToken } from '../client/background/auth/clerk-session';
import type { BackgroundMessage } from '../client/background/messages';
import { appStore } from '../client/store/app-store';

export default defineBackground({
  type: 'module',
  main() {
    browser.runtime.onMessage.addListener(
      (message: BackgroundMessage, _sender, sendResponse) => {
        if (message.type === 'PING') {
          sendResponse({ ok: true });
          return false;
        }

        void (async () => {
          await appStore.loadSettings();
          const convexUrl = appStore.getState().settings.apiBaseUrl;

          if (message.type === 'FETCH_RECOMMENDATIONS') {
            const api = new RecommendationApi(convexUrl, getConvexToken);
            const recommendations = await api.getRecommendations(message.payload);
            sendResponse({ ok: true, recommendations });
            return;
          }

          const api = new BehaviorApi(convexUrl, getConvexToken);
          const accepted = await api.ingest(message.payload.events);
          sendResponse({ ok: true, accepted });
        })().catch((error: unknown) => {
          sendResponse({
            ok: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        });

        return true;
      },
    );
  },
});
