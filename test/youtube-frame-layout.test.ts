import { beforeEach, describe, expect, it } from 'vitest';
import type { ExtractedYouTubePart } from '../client/extractor/types';
import type { ExtensionViewState } from '../client/store/app-store';
import { YouTubeFrameLayout } from '../client/ui/youtube-frame-layout';

function extractedPart(
  key: ExtractedYouTubePart['key'],
  element: HTMLElement,
): ExtractedYouTubePart {
  return { key, element, matchedSelector: '#fixture' };
}

function interactiveLayout(initial?: Partial<ExtensionViewState>) {
  let view: ExtensionViewState = {
    homeDrawer: null,
    watchCommentsOpen: false,
    watchRecommendationSource: 'plainii',
    ...initial,
  };
  const layout = new YouTubeFrameLayout({
    getViewState: () => view,
    onViewStateChange: (patch) => {
      view = { ...view, ...patch };
      layout.applyViewState(view);
    },
  });
  return { layout, getView: () => view };
}

describe('YouTubeFrameLayout', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('moves the original node into an extension-owned native slot', () => {
    document.body.innerHTML = `
      <main><div id="before"></div><div id="feed"></div><div id="after"></div></main>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const layout = new YouTubeFrameLayout();

    layout.reconcile({ homeFeed: extractedPart('homeFeed', feed) });

    const mounted = layout.getMountedParts()[0]!;
    expect(mounted.sourceElement).toBe(feed);
    expect(mounted.nativeSlotElement.contains(feed)).toBe(true);
    expect(mounted.nativeSlotElement.hidden).toBe(true);
    expect(document.querySelectorAll('#feed')).toHaveLength(1);
    expect(document.querySelector('main')?.children[1]).toBe(mounted.frameElement);
  });

  it('is idempotent when the same extracted node is reconciled repeatedly', () => {
    document.body.innerHTML = '<main><div id="feed"></div></main>';
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const layout = new YouTubeFrameLayout();
    const part = extractedPart('homeFeed', feed);

    layout.reconcile({ homeFeed: part });
    layout.reconcile({ homeFeed: part });

    expect(layout.getMountedParts()).toHaveLength(1);
    expect(document.querySelectorAll('[data-ycr-frame]')).toHaveLength(1);
  });

  it('restores the exact original sibling position', () => {
    document.body.innerHTML = `
      <main><div id="before"></div><div id="feed"></div><div id="after"></div></main>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const layout = new YouTubeFrameLayout();

    layout.reconcile({ homeFeed: extractedPart('homeFeed', feed) });
    layout.restoreAll();

    const childIds = [...document.querySelector('main')!.children].map((node) => node.id);
    expect(childIds).toEqual(['before', 'feed', 'after']);
    expect(document.querySelector('[data-ycr-frame]')).toBeNull();
  });

  it('replaces stale parts during a SPA page transition', () => {
    document.body.innerHTML = `
      <main><div id="feed"></div></main>
      <aside><div id="related"></div></aside>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const related = document.querySelector<HTMLElement>('#related')!;
    const layout = new YouTubeFrameLayout();

    layout.reconcile({ homeFeed: extractedPart('homeFeed', feed) });
    layout.reconcile({
      watchRecommendations: extractedPart('watchRecommendations', related),
    });

    expect(feed.parentElement?.tagName).toBe('MAIN');
    expect(layout.getMountedParts().map((part) => part.key)).toEqual([
      'watchRecommendations',
    ]);
  });

  it('moves recommendations and Shorts into separate one-row drop-up panels', () => {
    document.body.innerHTML = `
      <ytd-rich-grid-renderer id="feed">
        <div id="contents">
          <ytd-rich-item-renderer id="video-1"></ytd-rich-item-renderer>
          <ytd-rich-item-renderer id="video-2"></ytd-rich-item-renderer>
          <ytd-rich-section-renderer id="shorts"></ytd-rich-section-renderer>
        </div>
      </ytd-rich-grid-renderer>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const recommendations = [
      document.querySelector<HTMLElement>('#video-1')!,
      document.querySelector<HTMLElement>('#video-2')!,
    ];
    const shorts = [document.querySelector<HTMLElement>('#shorts')!];
    const { layout, getView } = interactiveLayout();

    layout.reconcile({
      homeFeed: {
        ...extractedPart('homeFeed', feed),
        groups: { recommendations, shorts },
      },
    });

    expect(
      document.querySelector('[data-ycr-native-row="recommendations"]')?.children,
    ).toHaveLength(2);
    expect(document.querySelector('[data-ycr-native-row="shorts"]')?.children).toHaveLength(
      1,
    );

    document
      .querySelector<HTMLButtonElement>('[data-ycr-value="recommendations"]')!
      .click();
    expect(getView().homeDrawer).toBe('recommendations');
    expect(
      document.querySelector<HTMLElement>('[data-ycr-home-panel="recommendations"]')
        ?.hidden,
    ).toBe(false);

    layout.restoreAll();
    expect([...feed.querySelector('#contents')!.children].map((node) => node.id)).toEqual([
      'video-1',
      'video-2',
      'shorts',
    ]);
  });

  it('defaults to Plainii and switches the original recommendations by node identity', () => {
    document.body.innerHTML = '<aside><div id="related"></div></aside>';
    const related = document.querySelector<HTMLElement>('#related')!;
    const { layout, getView } = interactiveLayout();

    layout.reconcile({
      watchRecommendations: extractedPart('watchRecommendations', related),
    });
    const mounted = layout.getMountedParts()[0]!;

    expect(getView().watchRecommendationSource).toBe('plainii');
    expect(mounted.nativeSlotElement.hidden).toBe(true);
    expect(mounted.placeholderElement.hidden).toBe(false);

    const switcher = document.querySelector<HTMLButtonElement>('[data-ycr-source-switch]')!;
    expect(switcher.dataset.ycrState).toBe('plainii');
    expect(switcher.getAttribute('aria-checked')).toBe('true');
    expect(switcher.textContent).toContain('Plainii');

    switcher.click();

    expect(getView().watchRecommendationSource).toBe('youtube');
    expect(mounted.nativeSlotElement.hidden).toBe(false);
    expect(mounted.nativeSlotElement.firstElementChild).toBe(related);
    expect(mounted.placeholderElement.hidden).toBe(true);
    expect(switcher.dataset.ycrState).toBe('youtube');
    expect(switcher.getAttribute('aria-checked')).toBe('false');
    expect(switcher.textContent).toContain('YouTube');
  });

  it('opens the original comments as a dropdown', () => {
    document.body.innerHTML = '<main><ytd-comments id="comments"></ytd-comments></main>';
    const comments = document.querySelector<HTMLElement>('#comments')!;
    const { layout, getView } = interactiveLayout();

    layout.reconcile({ watchComments: extractedPart('watchComments', comments) });
    const mounted = layout.getMountedParts()[0]!;
    document.querySelector<HTMLButtonElement>('[data-ycr-action="comments"]')!.click();

    expect(getView().watchCommentsOpen).toBe(true);
    expect(mounted.nativeSlotElement.hidden).toBe(false);
    expect(mounted.nativeSlotElement.firstElementChild).toBe(comments);
  });
});
