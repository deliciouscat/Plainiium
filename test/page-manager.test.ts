import { YouTubeDomExtractor } from '../client/extractor/youtube-dom-extractor';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtractedYouTubePart } from '../client/extractor/types';
import type { ExtensionViewState } from '../client/store/app-store';
import { PageManager } from '../client/ui/pages/page-manager';

function extractedPart(
  key: ExtractedYouTubePart['key'],
  element: HTMLElement,
): ExtractedYouTubePart {
  return { key, element, matchedSelector: '#fixture' };
}

function interactiveLayout(initial?: Partial<ExtensionViewState>) {
  let view: ExtensionViewState = {
    homeDrawer: null,
    watchRecommendationSource: 'plainii',
    ...initial,
  };
  const pages = new PageManager({
    getViewState: () => view,
    onViewStateChange: (patch) => {
      view = { ...view, ...patch };
      pages.applyViewState(view);
    },
  });
  return { pages, getView: () => view };
}

describe('PageManager', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('moves the original node into an extension-owned native slot', () => {
    document.body.innerHTML = `
      <main><div id="before"></div><div id="feed"></div><div id="after"></div></main>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const pages = new PageManager({
      getViewState: () => ({
        homeDrawer: null,
        watchRecommendationSource: 'plainii',
      }),
      onViewStateChange: () => undefined,
    });

    pages.reconcile({ page: 'home', parts: { homeFeed: extractedPart('homeFeed', feed) } });

    const mounted = pages.getMountedParts()[0]!;
    expect(mounted.sourceElement).toBe(feed);
    expect(mounted.nativeSlotElement.contains(feed)).toBe(true);
    expect(mounted.nativeSlotElement.hidden).toBe(true);
    expect(document.querySelectorAll('#feed')).toHaveLength(1);
    expect(document.querySelector('main')?.children[1]).toBe(mounted.frameElement);
  });

  it('is idempotent when the same extracted node is reconciled repeatedly', () => {
    document.body.innerHTML = '<main><div id="feed"></div></main>';
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const { pages } = interactiveLayout();
    const part = extractedPart('homeFeed', feed);

    pages.reconcile({ page: 'home', parts: { homeFeed: part } });
    pages.reconcile({ page: 'home', parts: { homeFeed: part } });

    expect(pages.getMountedParts()).toHaveLength(1);
    expect(document.querySelectorAll('[data-ycr-frame]')).toHaveLength(1);
  });

  it('restores the exact original sibling position', () => {
    document.body.innerHTML = `
      <main><div id="before"></div><div id="feed"></div><div id="after"></div></main>
    `;
    const feed = document.querySelector<HTMLElement>('#feed')!;
    const { pages } = interactiveLayout();

    pages.reconcile({ page: 'home', parts: { homeFeed: extractedPart('homeFeed', feed) } });
    pages.restoreAll();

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
    const { pages } = interactiveLayout();

    pages.reconcile({ page: 'home', parts: { homeFeed: extractedPart('homeFeed', feed) } });
    pages.reconcile({
      page: 'watch',
      secondaryHost: related.parentElement!,
      parts: {
        watchRecommendations: extractedPart('watchRecommendations', related),
      },
    });

    expect(feed.parentElement?.tagName).toBe('MAIN');
    expect(pages.getMountedParts().map((part) => part.key)).toEqual([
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
    const { pages, getView } = interactiveLayout();

    pages.reconcile({
      page: 'home',
      parts: {
        homeFeed: {
          ...extractedPart('homeFeed', feed),
          groups: { recommendations, shorts },
        },
      },
    });

    expect(
      document.querySelector('[data-plainii-carousel-size="card"]')?.children,
    ).toHaveLength(2);
    expect(document.querySelector('[data-plainii-carousel-size="full"]')?.children).toHaveLength(
      1,
    );

    document
      .querySelector<HTMLButtonElement>(
        '[data-plainii-drop-up-trigger="recommendations"]',
      )!
      .click();
    expect(getView().homeDrawer).toBe('recommendations');
    expect(
      document.querySelector<HTMLElement>(
        '[data-plainii-drop-up-panel="recommendations"]',
      )
        ?.hidden,
    ).toBe(false);

    pages.restoreAll();
    expect([...feed.querySelector('#contents')!.children].map((node) => node.id)).toEqual([
      'video-1',
      'video-2',
      'shorts',
    ]);
  });

  it('defaults to Plainii and switches the original recommendations by node identity', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<aside><div id="related"></div></aside>';
    const related = document.querySelector<HTMLElement>('#related')!;
    const { pages, getView } = interactiveLayout();

    pages.reconcile({
      page: 'watch',
      secondaryHost: related.parentElement!,
      parts: {
        watchRecommendations: extractedPart('watchRecommendations', related),
      },
    });
    const mounted = pages.getMountedParts()[0]!;

    expect(getView().watchRecommendationSource).toBe('plainii');
    expect(mounted.nativeSlotElement.hidden).toBe(true);
    expect(mounted.placeholderElement.hidden).toBe(false);

    const switcher = document.querySelector<HTMLButtonElement>('[data-ycr-source-switch]')!;
    expect(switcher.dataset.ycrState).toBe('plainii');
    expect(switcher.getAttribute('aria-checked')).toBe('true');
    expect(switcher.textContent).toContain('Plainii');

    const panel = document.querySelector('[data-plainii-video-part="semanticIndexing"]')!;
    switcher.click();
    expect(panel.isConnected).toBe(true);
    vi.advanceTimersByTime(90);

    expect(getView().watchRecommendationSource).toBe('youtube');
    expect(mounted.nativeSlotElement.hidden).toBe(false);
    expect(mounted.nativeSlotElement.firstElementChild).toBe(related);
    expect(mounted.placeholderElement.hidden).toBe(true);
    expect(switcher.dataset.ycrState).toBe('youtube');
    expect(switcher.getAttribute('aria-checked')).toBe('false');
    expect(switcher.textContent).toContain('YouTube');
    vi.useRealTimers();
  });

  it('leaves extracted comments untouched on the video page', () => {
    document.body.innerHTML = `
      <aside><div id="related"></div></aside>
      <main><ytd-comments id="comments"></ytd-comments></main>
    `;
    const related = document.querySelector<HTMLElement>('#related')!;
    const comments = document.querySelector<HTMLElement>('#comments')!;
    const { pages } = interactiveLayout();

    pages.reconcile({
      page: 'watch',
      secondaryHost: related.parentElement!,
      parts: {
        watchRecommendations: extractedPart('watchRecommendations', related),
        watchComments: extractedPart('watchComments', comments),
      },
    });

    expect(pages.getMountedParts().map((part) => part.key)).toEqual([
      'watchRecommendations',
    ]);
    expect(comments.parentElement?.tagName).toBe('MAIN');
    expect(document.querySelector('[data-plainii-comments-trigger]')).toBeNull();
  });

  it('mounts both slots before recommendations arrive and restores the original layout', () => {
    document.body.innerHTML = `
      <ytd-watch-flexy>
        <div id="primary"><video></video><ytd-comments id="comments"></ytd-comments></div>
        <div id="secondary"><div id="secondary-inner"></div></div>
      </ytd-watch-flexy>`;
    const extractor = new YouTubeDomExtractor();
    const { pages } = interactiveLayout();
    const sync = () => pages.reconcile(extractor.extract(document, {
      pathname: '/watch', href: 'https://www.youtube.com/watch?v=a',
    }));
    const host = document.querySelector('#secondary-inner')!;
    const primary = document.querySelector('#primary')!;
    const original = [...primary.children];
    sync();
    const stack = host.firstElementChild!;
    expect([...stack.children].map(el => el.getAttribute('data-plainii-video-part')))
      .toEqual(['semanticIndexing', 'watchRecommendations']);
    const panel = stack.firstElementChild!;
    expect(panel.textContent).toContain('SEMANTIC INDEXING');
    const related = document.createElement('div');
    related.id = 'related';
    const other = document.createElement('div');
    host.append(related, other);
    sync();
    sync();
    expect(stack.firstElementChild).toBe(panel);
    expect(pages.getMountedParts()[0]?.sourceElement).toBe(related);
    expect([...primary.children]).toEqual(original);
    const replacement = document.createElement('div');
    replacement.id = 'secondary-inner';
    host.replaceWith(replacement);
    sync();
    expect(replacement.firstElementChild).toBe(stack);
    expect([...host.children]).toEqual([related, other]);
    expect(document.querySelectorAll('[data-plainii-video-stack]')).toHaveLength(1);
    pages.reconcile({ page: 'unsupported', parts: {} });
    expect(replacement.children).toHaveLength(0);
  });
});
