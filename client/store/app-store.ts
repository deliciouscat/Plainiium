import type {
  Recommendation,
  RecommendationSource,
  SteeringMode,
} from '../domain/recommendation';
import type { YouTubeExtraction } from '../extractor/types';

export interface ExtensionSettings {
  enabled: boolean;
  mode: SteeringMode;
  apiBaseUrl: string;
}

export type HomeDrawer = 'recommendations' | 'shorts' | null;

export interface ExtensionViewState {
  homeDrawer: HomeDrawer;
  watchCommentsOpen: boolean;
  watchRecommendationSource: RecommendationSource;
}

export interface AppState {
  extraction: YouTubeExtraction;
  recommendations: Recommendation[];
  settings: ExtensionSettings;
  view: ExtensionViewState;
}

type Listener = (state: Readonly<AppState>) => void;

const defaultSettings: ExtensionSettings = {
  enabled: true,
  mode: 'balanced',
  apiBaseUrl: import.meta.env.WXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3210',
};

const emptyExtraction: YouTubeExtraction = {
  page: 'unsupported',
  url: '',
  parts: {},
};

const defaultView: ExtensionViewState = {
  homeDrawer: null,
  watchCommentsOpen: false,
  watchRecommendationSource: 'plainii',
};

class AppStore {
  private state: AppState = {
    extraction: emptyExtraction,
    recommendations: [],
    settings: defaultSettings,
    view: defaultView,
  };

  private readonly listeners = new Set<Listener>();

  getState(): Readonly<AppState> {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  setExtraction(extraction: YouTubeExtraction): void {
    const pageChanged = extraction.page !== this.state.extraction.page;
    this.patch({
      extraction,
      ...(pageChanged
        ? {
            view: {
              ...this.state.view,
              homeDrawer: null,
              watchCommentsOpen: false,
            },
          }
        : {}),
    });
  }

  clearExtraction(): void {
    this.patch({ extraction: emptyExtraction });
  }

  setRecommendations(recommendations: Recommendation[]): void {
    this.patch({ recommendations });
  }

  updateView(patch: Partial<ExtensionViewState>): void {
    this.patch({ view: { ...this.state.view, ...patch } });
  }

  async loadSettings(): Promise<void> {
    const stored = await browser.storage.local.get('settings');
    this.patch({
      settings: { ...defaultSettings, ...(stored.settings as Partial<ExtensionSettings>) },
    });
  }

  async updateSettings(patch: Partial<ExtensionSettings>): Promise<void> {
    const settings = { ...this.state.settings, ...patch };
    await browser.storage.local.set({ settings });
    this.patch({ settings });
  }

  private patch(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener(this.state));
  }
}

export const appStore = new AppStore();
