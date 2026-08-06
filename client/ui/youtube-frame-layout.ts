import type {
  ExtractedYouTubePart,
  ExtractedYouTubeParts,
  YouTubePartKey,
} from '../extractor/types';
import type { RecommendationSource } from '../domain/recommendation';
import type { ExtensionViewState, HomeDrawer } from '../store/app-store';
import { locale } from './assets/locales/_index';
import { RecommendationSourceToggle } from './components/recommendation-source-toggle';

interface PartCopy {
  eyebrow: string;
  title: string;
  description: string;
}

const PART_COPY: Record<YouTubePartKey, PartCopy> = {
  homeFeed: locale.frame.homeFeed,
  watchRecommendations: locale.frame.watchRecommendations,
  watchComments: locale.frame.watchComments,
};

const DEFAULT_VIEW: ExtensionViewState = {
  homeDrawer: null,
  watchCommentsOpen: false,
  watchRecommendationSource: 'plainii',
};

export interface MountedYouTubePart {
  key: YouTubePartKey;
  sourceElement: HTMLElement;
  frameElement: HTMLElement;
  nativeSlotElement: HTMLElement;
  placeholderElement: HTMLElement;
}

export interface YouTubeFrameLayoutOptions {
  getViewState?: () => ExtensionViewState;
  onViewStateChange?: (patch: Partial<ExtensionViewState>) => void;
}

interface SourcePosition {
  parent: Node;
  nextSibling: Node | null;
}

interface TeleportedNode {
  element: HTMLElement;
  position: SourcePosition;
}

class PartFrame implements MountedYouTubePart {
  readonly frameElement: HTMLElement;
  readonly nativeSlotElement: HTMLElement;
  readonly placeholderElement: HTMLElement;
  private readonly sourcePosition: SourcePosition;
  private readonly homeTeleports: TeleportedNode[] = [];
  private readonly teleportedElements = new Set<HTMLElement>();
  private recommendationSourceToggle: RecommendationSourceToggle | null = null;
  private part: ExtractedYouTubePart;

  constructor(
    extractedPart: ExtractedYouTubePart,
    private readonly options: YouTubeFrameLayoutOptions,
  ) {
    const parent = extractedPart.element.parentNode;
    if (!parent) throw new Error(`Cannot frame detached YouTube part: ${extractedPart.key}`);

    this.part = extractedPart;
    this.sourcePosition = {
      parent,
      nextSibling: extractedPart.element.nextSibling,
    };

    this.frameElement = this.createFrame(extractedPart.key);
    this.placeholderElement = this.frameElement.querySelector<HTMLElement>(
      '[data-ycr-placeholder]',
    )!;
    this.nativeSlotElement = this.frameElement.querySelector<HTMLElement>(
      '[data-ycr-native-slot]',
    )!;

    parent.insertBefore(this.frameElement, extractedPart.element);
    this.nativeSlotElement.append(extractedPart.element);
    this.sync(extractedPart);
    this.frameElement.addEventListener('click', this.handleClick);
  }

  get key(): YouTubePartKey {
    return this.part.key;
  }

  get sourceElement(): HTMLElement {
    return this.part.element;
  }

  sync(part: ExtractedYouTubePart): void {
    this.part = part;
    if (part.key === 'homeFeed') this.syncHomeGroups(part);
    this.applyViewState(this.options.getViewState?.() ?? DEFAULT_VIEW);
  }

  applyViewState(view: ExtensionViewState): void {
    if (this.key === 'homeFeed') this.applyHomeDrawer(view.homeDrawer);
    if (this.key === 'watchComments') {
      this.applyCommentsOpen(view.watchCommentsOpen);
    }
    if (this.key === 'watchRecommendations') {
      this.applyRecommendationSource(view.watchRecommendationSource);
    }
  }

  restore(): void {
    this.frameElement.removeEventListener('click', this.handleClick);
    this.recommendationSourceToggle?.destroy();
    this.restoreHomeGroups();

    const { parent, nextSibling } = this.sourcePosition;
    if (nextSibling?.parentNode === parent) {
      parent.insertBefore(this.sourceElement, nextSibling);
    } else {
      parent.appendChild(this.sourceElement);
    }
    this.frameElement.remove();
  }

  private createFrame(key: YouTubePartKey): HTMLElement {
    const frame = document.createElement('section');
    frame.dataset.ycrFrame = '';
    frame.dataset.ycrPart = key;
    frame.setAttribute('aria-label', PART_COPY[key].title);

    if (key === 'watchRecommendations') {
      frame.append(this.createRecommendationSwitch());
    }

    const placeholder = this.createPlaceholder(key);
    frame.append(placeholder);

    if (key === 'homeFeed') frame.append(this.createHomeDropups());
    if (key === 'watchComments') frame.append(this.createCommentsToggle());

    const nativeSlot = document.createElement('div');
    nativeSlot.dataset.ycrNativeSlot = '';
    nativeSlot.hidden = true;
    nativeSlot.inert = true;
    nativeSlot.setAttribute('aria-hidden', 'true');
    frame.append(nativeSlot);

    return frame;
  }

  private createPlaceholder(key: YouTubePartKey): HTMLElement {
    const copy = PART_COPY[key];
    const placeholder = document.createElement('div');
    placeholder.dataset.ycrPlaceholder = '';

    const eyebrow = document.createElement('span');
    eyebrow.dataset.ycrEyebrow = '';
    eyebrow.textContent = copy.eyebrow;

    const title = document.createElement('strong');
    title.textContent = copy.title;

    const description = document.createElement('span');
    description.textContent = copy.description;

    placeholder.append(eyebrow, title, description);
    return placeholder;
  }

  private createRecommendationSwitch(): HTMLElement {
    const toolbar = document.createElement('div');
    toolbar.dataset.ycrFrameToolbar = '';
    this.recommendationSourceToggle = new RecommendationSourceToggle({
      value:
        this.options.getViewState?.().watchRecommendationSource ??
        DEFAULT_VIEW.watchRecommendationSource,
      onChange: (watchRecommendationSource) => {
        this.options.onViewStateChange?.({ watchRecommendationSource });
      },
    });
    toolbar.append(this.recommendationSourceToggle.element);
    return toolbar;
  }

  private createCommentsToggle(): HTMLElement {
    const controls = document.createElement('div');
    controls.dataset.ycrCommentsControls = '';
    const button = this.createButton(locale.frame.comments.open, 'comments');
    button.setAttribute('aria-expanded', 'false');
    controls.append(button);
    return controls;
  }

  private createHomeDropups(): HTMLElement {
    const dropups = document.createElement('div');
    dropups.dataset.ycrHomeDropups = '';

    const panels = document.createElement('div');
    panels.dataset.ycrHomePanels = '';
    panels.append(
      this.createHomePanel('recommendations', locale.frame.home.recommendations),
      this.createHomePanel('shorts', locale.frame.home.shorts),
    );

    const controls = document.createElement('div');
    controls.dataset.ycrHomeControls = '';
    controls.append(
      this.createButton(
        locale.frame.home.recommendations,
        'home-drawer',
        'recommendations',
      ),
      this.createButton(locale.frame.home.shorts, 'home-drawer', 'shorts'),
    );

    dropups.append(panels, controls);
    return dropups;
  }

  private createHomePanel(drawer: Exclude<HomeDrawer, null>, label: string): HTMLElement {
    const panel = document.createElement('section');
    panel.dataset.ycrHomePanel = drawer;
    panel.setAttribute('aria-label', label);
    panel.hidden = true;

    const heading = document.createElement('strong');
    heading.textContent = label;

    const row = document.createElement('div');
    row.dataset.ycrNativeRow = drawer;
    panel.append(heading, row);
    return panel;
  }

  private createButton(label: string, action: string, value?: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.ycrAction = action;
    if (value) button.dataset.ycrValue = value;
    button.textContent = label;
    return button;
  }

  private syncHomeGroups(part: ExtractedYouTubePart): void {
    this.teleportGroup(
      part.groups?.recommendations ?? [],
      this.frameElement.querySelector<HTMLElement>(
        '[data-ycr-native-row="recommendations"]',
      ),
    );
    this.teleportGroup(
      part.groups?.shorts ?? [],
      this.frameElement.querySelector<HTMLElement>('[data-ycr-native-row="shorts"]'),
    );
  }

  private teleportGroup(elements: HTMLElement[], target: HTMLElement | null): void {
    if (!target) return;

    for (const element of elements) {
      if (this.teleportedElements.has(element) || !element.parentNode) continue;
      this.homeTeleports.push({
        element,
        position: { parent: element.parentNode, nextSibling: element.nextSibling },
      });
      this.teleportedElements.add(element);
      target.append(element);
    }
  }

  private restoreHomeGroups(): void {
    for (const teleport of [...this.homeTeleports].reverse()) {
      const { parent, nextSibling } = teleport.position;
      if (nextSibling?.parentNode === parent) {
        parent.insertBefore(teleport.element, nextSibling);
      } else {
        parent.appendChild(teleport.element);
      }
    }
    this.homeTeleports.length = 0;
    this.teleportedElements.clear();
  }

  private applyHomeDrawer(drawer: HomeDrawer): void {
    this.frameElement
      .querySelectorAll<HTMLElement>('[data-ycr-home-panel]')
      .forEach((panel) => {
        panel.hidden = panel.dataset.ycrHomePanel !== drawer;
      });
    this.frameElement
      .querySelectorAll<HTMLButtonElement>('[data-ycr-action="home-drawer"]')
      .forEach((button) => {
        const selected = button.dataset.ycrValue === drawer;
        button.setAttribute('aria-expanded', String(selected));
        button.dataset.ycrSelected = String(selected);
      });
  }

  private applyCommentsOpen(open: boolean): void {
    this.setNativeSlotVisible(open);
    this.placeholderElement.hidden = open;
    const button = this.frameElement.querySelector<HTMLButtonElement>(
      '[data-ycr-action="comments"]',
    );
    if (button) {
      button.textContent = open
        ? locale.frame.comments.close
        : locale.frame.comments.open;
      button.setAttribute('aria-expanded', String(open));
    }
  }

  private applyRecommendationSource(source: RecommendationSource): void {
    const showYouTube = source === 'youtube';
    this.setNativeSlotVisible(showYouTube);
    this.placeholderElement.hidden = showYouTube;
    this.frameElement.dataset.ycrRecommendationSource = source;

    this.recommendationSourceToggle?.setValue(source);
  }

  private setNativeSlotVisible(visible: boolean): void {
    this.nativeSlotElement.hidden = !visible;
    this.nativeSlotElement.inert = !visible;
    this.nativeSlotElement.setAttribute('aria-hidden', String(!visible));
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      'button[data-ycr-action]',
    );
    if (!button || !this.frameElement.contains(button)) return;

    const view = this.options.getViewState?.() ?? DEFAULT_VIEW;
    const action = button.dataset.ycrAction;

    if (action === 'home-drawer') {
      const requested = button.dataset.ycrValue as Exclude<HomeDrawer, null>;
      this.options.onViewStateChange?.({
        homeDrawer: view.homeDrawer === requested ? null : requested,
      });
    }
    if (action === 'comments') {
      this.options.onViewStateChange?.({ watchCommentsOpen: !view.watchCommentsOpen });
    }
  };
}

/** 원본 YouTube 노드를 extension frame으로 이동하고 해제 시 기존 위치로 복원합니다. */
export class YouTubeFrameLayout {
  private readonly mounted = new Map<YouTubePartKey, PartFrame>();

  constructor(private readonly options: YouTubeFrameLayoutOptions = {}) {}

  reconcile(parts: ExtractedYouTubeParts): void {
    for (const [key, mountedPart] of this.mounted) {
      const nextPart = parts[key];
      if (!nextPart || nextPart.element !== mountedPart.sourceElement) {
        mountedPart.restore();
        this.mounted.delete(key);
      }
    }

    for (const key of Object.keys(parts) as YouTubePartKey[]) {
      const part = parts[key];
      if (!part) continue;

      const mountedPart = this.mounted.get(key);
      if (mountedPart) {
        mountedPart.sync(part);
      } else if (part.element.isConnected) {
        this.mounted.set(key, new PartFrame(part, this.options));
      }
    }
  }

  applyViewState(view: ExtensionViewState): void {
    this.mounted.forEach((part) => part.applyViewState(view));
  }

  getMountedParts(): readonly MountedYouTubePart[] {
    return [...this.mounted.values()];
  }

  restoreAll(): void {
    this.mounted.forEach((part) => part.restore());
    this.mounted.clear();
  }
}
