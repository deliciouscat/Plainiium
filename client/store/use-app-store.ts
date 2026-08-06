import { useSyncExternalStore } from 'react';
import { appStore, type AppState } from './app-store';

export function useAppStore<T>(selector: (state: Readonly<AppState>) => T): T {
  return useSyncExternalStore(
    (listener) => appStore.subscribe(listener),
    () => selector(appStore.getState()),
  );
}
