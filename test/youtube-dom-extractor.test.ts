import { beforeEach, describe, expect, it } from 'vitest';
import { YouTubeDomExtractor } from '../client/extractor/youtube-dom-extractor';

const locationOf = (pathname: string) => ({
  pathname,
  href: `https://www.youtube.com${pathname}`,
});

describe('YouTubeDomExtractor', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('extracts only the home feed and leaves masthead/guide outside the boundary', () => {
    document.body.innerHTML = `
      <ytd-masthead id="masthead"></ytd-masthead>
      <ytd-guide-renderer id="guide"></ytd-guide-renderer>
      <ytd-browse page-subtype="home">
        <ytd-rich-grid-renderer id="home-feed"></ytd-rich-grid-renderer>
      </ytd-browse>
    `;

    const extraction = new YouTubeDomExtractor().extract(document, locationOf('/'));

    expect(extraction.page).toBe('home');
    expect(extraction.parts.homeFeed?.element.id).toBe('home-feed');
    expect(Object.keys(extraction.parts)).toEqual(['homeFeed']);
  });

  it('partitions regular recommendations and Shorts without cloning them', () => {
    document.body.innerHTML = `
      <ytd-browse page-subtype="home">
        <ytd-rich-grid-renderer id="home-feed">
          <div id="contents">
            <ytd-rich-item-renderer id="video-1"></ytd-rich-item-renderer>
            <ytd-rich-item-renderer id="video-2"></ytd-rich-item-renderer>
            <ytd-rich-section-renderer id="shorts">
              <ytd-reel-shelf-renderer></ytd-reel-shelf-renderer>
            </ytd-rich-section-renderer>
            <ytd-rich-section-renderer id="other-section"></ytd-rich-section-renderer>
          </div>
        </ytd-rich-grid-renderer>
      </ytd-browse>
    `;

    const extraction = new YouTubeDomExtractor().extract(document, locationOf('/'));
    const groups = extraction.parts.homeFeed?.groups;

    expect(groups?.recommendations?.map((element) => element.id)).toEqual([
      'video-1',
      'video-2',
    ]);
    expect(groups?.shorts?.map((element) => element.id)).toEqual(['shorts']);
    expect(groups?.recommendations?.[0]).toBe(document.querySelector('#video-1'));
  });

  it('extracts recommendations and comments but not the watch video', () => {
    document.body.innerHTML = `
      <ytd-watch-flexy>
        <div id="primary">
          <div id="movie_player"></div>
          <div id="below"><ytd-comments id="comments"></ytd-comments></div>
        </div>
        <div id="secondary"><div id="related"></div></div>
      </ytd-watch-flexy>
    `;

    const extraction = new YouTubeDomExtractor().extract(
      document,
      locationOf('/watch'),
    );

    expect(extraction.page).toBe('watch');
    expect(extraction.parts.watchRecommendations?.element.id).toBe('related');
    expect(extraction.parts.watchComments?.element.id).toBe('comments');
    expect(Object.keys(extraction.parts)).not.toContain('video');
  });

  it('returns no parts for unsupported YouTube pages', () => {
    document.body.innerHTML = '<ytd-rich-grid-renderer></ytd-rich-grid-renderer>';

    const extraction = new YouTubeDomExtractor().extract(
      document,
      locationOf('/results'),
    );

    expect(extraction.page).toBe('unsupported');
    expect(extraction.parts).toEqual({});
  });
});
