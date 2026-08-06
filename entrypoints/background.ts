import { RecommendationApi } from '../client/background/api/recommendation-api';
import type { BackgroundMessage } from '../client/background/messages';
import { appStore } from '../client/store/app-store';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener(
    (message: BackgroundMessage, _sender, sendResponse) => {
      if (message.type === 'PING') {
        sendResponse({ ok: true });
        return false;
      }

      void (async () => {
        await appStore.loadSettings();
        const api = new RecommendationApi(appStore.getState().settings.apiBaseUrl);
        const recommendations = await api.getRecommendations(message.payload);
        sendResponse({ ok: true, recommendations });
      })().catch((error: unknown) => {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });

      return true;
    },
  );
});
