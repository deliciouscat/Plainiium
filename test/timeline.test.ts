import { readVideoReference } from '../client/extractor/transcript/video-reference';
import { modelConfig } from '../backend/model.config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateTimeline, promptReference, resolveTimeline } from '../convex/videoAnalysis';
import { chunkTranscript } from '../client/domain/timeline';
import { readCaptions } from '../client/extractor/transcript/caption-track';
import { readTranscriptPanel } from '../client/extractor/transcript/read-panel';
import { loadTranscript } from '../client/extractor/transcript';
import { TimelinePanel } from '../client/ui/components/timeline/timeline';
import { formatTime } from '../client/ui/components/timeline/timeline-list';

const segments = [{ id: 42, text: 'Hello', startMs: 127000 }];
const outline = JSON.stringify({ sections: [{ title: 'Intro', items: [{ text: 'Greeting', sourceIds: [42] }] }] });
const sections = resolveTimeline(outline, segments);

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('Semantic Indexing', () => {
  it('sorts interleaved sections by caption time without losing items or changing ties', () => {
    const input = [8000, 24000, 24000, 32000, 48000].map((startMs, id) => ({
      id, startMs, text: String(id),
    }));
    const item = (id: number) => ({ text: String(id), sourceIds: [id] });
    const content = JSON.stringify({ sections: [
      { title: 'B', items: [item(4), item(2), item(1)] },
      { title: 'A', items: [item(3), item(0)] },
    ] });
    const result = resolveTimeline(content, input);
    expect(result.map(s => [s.title, s.startMs])).toEqual([
      ['A', 8000], ['B', 24000], ['A', 32000], ['B', 48000],
    ]);
    expect(result.flatMap(s => s.items)).toEqual(
      [0, 2, 1, 3, 4].map(id => ({ ...item(id), startMs: input[id]!.startMs })),
    );
  });

  it('keeps already ordered sections separate even when their titles match', () => {
    const section = { title: 'A', items: [{ text: 'a', sourceIds: [42] }] };
    const result = resolveTimeline(JSON.stringify({ sections: [section, section] }), segments);
    expect(result).toHaveLength(2);
    expect(resolveTimeline('{"sections":[]}', segments)).toEqual([]);
  });

  it('gates generation until returning from the login window', async () => {
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({ ok: true, signedIn: false })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: true, signedIn: true });
    vi.stubGlobal('browser', { runtime: { sendMessage } });
    const panel = new TimelinePanel();
    panel.bind('a');
    await Promise.resolve();
    panel.element.querySelector<HTMLButtonElement>('[role="dialog"] button')!.click();
    window.dispatchEvent(new Event('focus'));
    await Promise.resolve();
    expect(panel.element.querySelector('[role="dialog"]')).toBeNull();
    expect(panel.element.querySelector('select')!.disabled).toBe(false);
    panel.destroy();
    window.dispatchEvent(new Event('focus'));
    expect(sendMessage.mock.calls.map(([msg]) => msg.type)).toEqual([
      'SESSION_STATUS', 'OPEN_SIGN_IN', 'SESSION_STATUS', 'PUBLIC_VIDEO',
    ]);
  });

  it('opens the transcript once after a failed caption request and reuses it', async () => {
    document.body.innerHTML = `<ytd-watch-flexy video-id="a">
      <ytd-video-description-transcript-section-renderer><button></button></ytd-video-description-transcript-section-renderer>
    </ytd-watch-flexy>`;
    const sendMessage = vi.fn().mockResolvedValue({ segments: [] });
    vi.stubGlobal('browser', { runtime: { sendMessage } });
    const open = vi.fn(() => {
      document.querySelector('ytd-watch-flexy')!.insertAdjacentHTML('beforeend',
        '<transcript-segment-view-model><span class="segment-timestamp">0:01</span><span class="segment-text">A</span></transcript-segment-view-model>');
    });
    document.querySelector('button')!.onclick = open;
    expect(await loadTranscript('a', () => true)).toEqual([]);
    expect(open).not.toHaveBeenCalled();
    const rows = await loadTranscript('a', () => false);
    expect(rows[0]?.startMs).toBe(1000);
    expect(await loadTranscript('a', () => false)).toEqual(rows);
    expect(open).toHaveBeenCalledOnce();
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it('reads the watch transcript without including the accessible timestamp label', () => {
    document.body.innerHTML = `
      <ytd-watch-flexy video-id="a">
        <transcript-segment-view-model>
          <div class="ytwTranscriptSegmentViewModelTimestamp">0:07</div>
          <span class="ytwTranscriptSegmentViewModelTimestampA11yLabel">7초</span>
          <span class="ytAttributedStringHost">Opening</span>
        </transcript-segment-view-model>
      </ytd-watch-flexy>`;
    expect(readTranscriptPanel('a')).toEqual([{ id: 0, startMs: 7000, text: 'Opening' }]);
    expect(readTranscriptPanel('b')).toEqual([]);
  });
  it('extracts only current video references and limits description by code point', () => {
    document.body.innerHTML = '<ytd-watch-flexy video-id="a"><ytd-watch-metadata><h1>Solar</h1></ytd-watch-metadata>' +
      '<div id="description-inline-expander"><yt-attributed-string>' + '🌞'.repeat(257) +
      '</yt-attributed-string></div><div id="video-summary">Summary</div></ytd-watch-flexy>';
    expect(readVideoReference('b')).toEqual({});
    expect(readVideoReference('a')).toEqual({ title: 'Solar', description: '🌞'.repeat(256), aiSummary: 'Summary' });
  });

  it('omits empty reference parts without adding blank lines', () => {
    expect(promptReference({ aiSummary: 'Summary' })).toEqual({ description: 'Summary' });
    expect(promptReference({ description: 'Text', aiSummary: ' ' })).toEqual({ description: 'Text' });
    expect(promptReference()).toEqual({});
  });

  it('uses the selected Jinja prompt, configured model and original caption times', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({
      choices: [{ finish_reason: 'stop', message: { content: outline } }],
    }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await generateTimeline({ language: 'ja-JP', segments,
      reference: { title: 'Hello', description: 'x'.repeat(300), aiSummary: 'Greeting' } }, 'mock-key');
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(body.model).toBe(modelConfig.semanticIndexing.models.gemma);
    expect(body.messages[0].content.match(/ja-JP\(日本語\)/g)).toHaveLength(2);
    expect(JSON.parse(body.messages[1].content)).toEqual({
      reference: { title: 'Hello', description: 'x'.repeat(256) + '\n\nGreeting' },
      segments: [{ id: 42, text: 'Hello' }],
    });
    expect(body.messages[1].content).not.toContain('startMs');
    expect(result[0]!.startMs).toBe(127000);
    expect(formatTime(127000)).toBe('02:07');
    expect(formatTime(3723000)).toBe('01:02:03');
  });

  it('rejects fabricated segment references and preserves chunk order', () => {
    expect(() => resolveTimeline(outline, [])).toThrow('Invalid evidence');
    const long = Array.from({ length: 401 }, (_, id) => ({ id, text: 'test', startMs: id }));
    expect(chunkTranscript(long).map(chunk => chunk.length)).toEqual([400, 1]);
    expect(chunkTranscript(long).flat()).toEqual(long);
  });

  it('distinguishes a playable video without tracks from caption fetch errors', async () => {
    vi.stubGlobal('location', new URL('https://www.youtube.com/watch?v=a'));
    document.body.innerHTML = '<ytd-watch-flexy video-id="a"><div id="movie_player"></div></ytd-watch-flexy>';
    Object.assign(document.querySelector('#movie_player')!, {
      getPlayerResponse: () => ({ videoDetails: { videoId: 'a' }, playabilityStatus: { status: 'OK' } }),
    });
    expect(await readCaptions('a')).toBe('no-tracks');
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, noTracks: true, segments: [] });
    vi.stubGlobal('browser', { runtime: { sendMessage } });
    await expect(loadTranscript('a', () => false)).rejects.toThrow('no-transcript');
  });

  it('reads timed captions only for the current video', async () => {
    vi.stubGlobal('location', new URL('https://www.youtube.com/watch?v=a'));
    document.body.innerHTML = '<div id="movie_player"></div>';
    Object.assign(document.querySelector('#movie_player')!, {
      getPlayerResponse: () => ({
        videoDetails: { videoId: 'a' },
        captions: { playerCaptionsTracklistRenderer: { captionTracks: [
          { baseUrl: 'https://www.youtube.com/api/timedtext?v=a' },
        ] } },
      }),
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      events: [{ tStartMs: 500, segs: [{ utf8: 'A' }, { utf8: ' B' }] }],
    })));
    expect(await readCaptions('b')).toEqual([]);
    expect(await readCaptions('a')).toEqual([{ id: 0, startMs: 500, text: 'A B' }]);
  });

  it('seeks from the timeline, reuses language results and ignores stale responses', async () => {
    vi.stubGlobal('location', new URL('https://www.youtube.com/watch?v=a'));
    document.body.innerHTML = '<ytd-watch-flexy video-id="a"><div id="movie_player"><video class="html5-main-video"></video></div></ytd-watch-flexy>';
    const player = document.querySelector('video')!;
    Object.defineProperty(player, 'seekable', { value: { length: 1, start: () => 0, end: () => 180 } });
    const sendMessage = vi.fn().mockResolvedValueOnce({ ok: true, signedIn: true })
      .mockResolvedValue({ segments });
    let receive!: (event: unknown) => void;
    const disconnect = vi.fn();
    const connect = vi.fn(() => ({
      onMessage: { addListener: (fn: typeof receive) => { receive = fn; } },
      onDisconnect: { addListener: vi.fn() },
      postMessage: vi.fn(), disconnect,
    }));
    vi.stubGlobal('browser', { runtime: { sendMessage, connect } });
    const panel = new TimelinePanel();
    panel.bind('a');
    await Promise.resolve();
    const select = panel.element.querySelector('select')!;
    const change = (code: string) => {
      select.value = code;
      select.dispatchEvent(new Event('change'));
    };
    await vi.waitFor(() => expect(connect).toHaveBeenCalledOnce());
    change('ko-KR');
    await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(2));
    receive({ error: 'miss' });
    await vi.waitFor(() => expect(panel.element.hasAttribute('aria-busy')).toBe(false));
    panel.element.querySelector<HTMLButtonElement>(':scope > div button')!.click();
    await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(3));
    receive({ sections, done: false });
    expect(panel.element.textContent).toContain('Greeting');
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    panel.element.querySelector<HTMLButtonElement>('[data-plainii-element="copy-button"]')!.click();
    expect(writeText).toHaveBeenCalledWith('02:07 Intro\n  02:07 Greeting');
    receive({ sections, done: true });
    await vi.waitFor(() => expect(panel.element.hasAttribute('aria-busy')).toBe(false));
    panel.element.querySelector<HTMLButtonElement>('[data-ms]')!.click();
    expect(player.currentTime).toBe(127);
    change('en-US');
    change('ko-KR');
    expect(panel.element.textContent).toContain('Greeting');
    change('en-US');
    await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(4));
    expect(connect.mock.results[3]!.value.postMessage).toHaveBeenCalledWith({
      videoId: 'a', language: 'en-US', shared: false,
    });
    receive({ sections, done: true });
    await vi.waitFor(() => expect(panel.element.textContent).toContain('Greeting'));
    expect(sendMessage.mock.calls.filter(([msg]) => msg.type === 'READ_CAPTIONS')).toHaveLength(1);
    const regenerate = panel.element.querySelector<HTMLButtonElement>('[data-plainii-element="regenerate-button"]')!;
    regenerate.click();
    expect(regenerate.disabled).toBe(true);
    await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(5));
    expect(connect.mock.results[4]!.value.postMessage).toHaveBeenCalledWith(expect.objectContaining({
      regenerate: true, language: 'en-US', segments,
    }));
    receive({ sections, done: true });
    await vi.waitFor(() => expect(regenerate.disabled).toBe(false));
    change('ja-JP');
    await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(6));
    panel.bind('b');
    expect(disconnect).toHaveBeenCalledTimes(6);
    await Promise.resolve();
    expect(panel.element.textContent).not.toContain('Greeting');
    panel.destroy();
  });
});
