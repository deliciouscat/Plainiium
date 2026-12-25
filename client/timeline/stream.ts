import type { Section, TimelineMessage, TimelineUpdate } from '../domain/timeline';

export function streamJob(payload: TimelineMessage, signal: AbortSignal,
  preview: (sections: Section[]) => void): Promise<Section[]> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const port = browser.runtime.connect({ name: 'timeline' });
    const close = () => {
      signal.removeEventListener('abort', abort);
      port.disconnect();
    };
    const abort = () => {
      close();
      reject(signal.reason);
    };
    signal.addEventListener('abort', abort);
    port.onDisconnect.addListener(() => {
      signal.removeEventListener('abort', abort);
      reject(Error('Disconnected'));
    });
    port.onMessage.addListener((event: TimelineUpdate) => {
      if ('error' in event) reject(Error(event.error));
      else if (event.done) resolve(event.sections);
      else return preview(event.sections);
      close();
    });
    port.postMessage(payload);
  });
}
