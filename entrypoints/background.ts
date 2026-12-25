import { isPublicVideo } from '../client/extractor/transcript/visibility';
import { requestTimeline } from '../client/background/api/timeline-api';
import { readCaptions } from '../client/extractor/transcript/caption-track';
import { BehaviorApi } from '../client/background/api/behavior-api';
import { RecommendationApi } from '../client/background/api/recommendation-api';
import { getConvexToken, isSignedIn } from '../client/background/auth/clerk-session';
import type { BackgroundMessage } from '../client/background/messages';
import { appStore } from '../client/store/app-store';

export default defineBackground({
  type: 'module',
  main() {
    browser.runtime.onConnect.addListener(port => {
      if (port.name !== 'timeline') return;
      const controller = new AbortController();
      port.onDisconnect.addListener(() => controller.abort());
      port.onMessage.addListener(payload => {
        void requestTimeline(payload, controller.signal, event => port.postMessage(event))
          .catch(error => {
            if (!controller.signal.aborted) port.postMessage({ error: error.message });
          });
      });
    });

    browser.runtime.onMessage.addListener(
      (message: BackgroundMessage, sender, sendResponse) => {
        if (message.type === 'PING') {
          sendResponse({ ok: true });
          return false;
        }

        void (async () => {
          if (message.type === 'SESSION_STATUS') {
            sendResponse({ ok: true, signedIn: await isSignedIn() });
            return;
          }
          if (message.type === 'OPEN_SIGN_IN') {
            await browser.windows.create({
              type: 'popup', url: browser.runtime.getURL('/popup.html') + '?signin',
              width: 480, height: 720, focused: true,
            });
            sendResponse({ ok: true });
            return;
          }
          if (message.type === 'READ_CAPTIONS' || message.type === 'PUBLIC_VIDEO') {
            const tabId = sender.tab?.id;
            if (tabId === undefined || sender.origin !== 'https://www.youtube.com') {
              throw Error('Invalid watch tab');
            }
            if (message.type === 'PUBLIC_VIDEO') {
              const [frame] = await browser.scripting.executeScript({
                target: { tabId }, world: 'MAIN', func: isPublicVideo, args: [message.videoId],
              });
              sendResponse({ ok: true, shared: frame?.result === true });
              return;
            }
            const [frame] = await browser.scripting.executeScript({
              target: { tabId }, world: 'MAIN', func: readCaptions, args: [message.videoId],
            });
            const result = frame?.result;
            sendResponse({ ok: true, noTracks: result === 'no-tracks', segments: Array.isArray(result) ? result : [] });
            return;
          }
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
