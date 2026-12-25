// @vitest-environment node
import { diagnostics, ProviderError } from '../convex/timelineDiagnostics';
import { expect, it } from 'vitest';
import { streamTimeline } from '../convex/timelineStream';

const segments = [0, 1000].map((startMs, id) => ({ id, startMs, text: 'A' }));
const encode = (content: string, stop = false) => new TextEncoder().encode(
  'data: ' + JSON.stringify({ choices: [{ delta: { content }, finish_reason: stop ? 'stop' : null }] }) + '\r\n\r\n',
);

it('streams complete items before EOF, handles split UTF-8 and sorts later evidence', async () => {
  let writer!: ReadableStreamDefaultController<Uint8Array>;
  const source = new ReadableStream<Uint8Array>({ start(c) { writer = c; } });
  const reader = streamTimeline(source, segments).getReader();
  const first = encode('{"sections":[{"title":"제목","items":[{"text":"둘","sourceIds":[1]},');
  for (const byte of first) writer.enqueue(Uint8Array.of(byte));
  const preview = JSON.parse(new TextDecoder().decode((await reader.read()).value));
  expect(preview.done).toBe(false);
  expect(preview.sections[0].items[0].text).toBe('둘');
  writer.enqueue(encode('{"text":"하나","sourceIds":[0]}]}]}', true));
  writer.close();
  let last;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    last = JSON.parse(new TextDecoder().decode(chunk.value));
  }
  expect(last.done).toBe(true);
  expect(last.sections[0].items.map((item: { startMs: number }) => item.startMs)).toEqual([0, 1000]);
});

it('rejects a truncated response without a completion event', async () => {
  const source = new ReadableStream<Uint8Array>({ start(c) {
    c.enqueue(encode('{"sections":['));
    c.close();
  } });
  await expect(new Response(streamTimeline(source, segments)).text()).rejects.toThrow('Incomplete timeline');
});

it('records the finish reason without logging raw model errors', async () => {
  let reason: unknown;
  const source = new ReadableStream<Uint8Array>({ start(c) {
    c.enqueue(new TextEncoder().encode('data: {"choices":[{"finish_reason":"length"}]}\n'));
    c.close();
  } });
  await expect(new Response(streamTimeline(source, segments, r => { reason = r; })).text())
    .rejects.toThrow('Incomplete timeline');
  expect(diagnostics(new Error('private response'), reason)).toEqual({
    reason: 'Unexpected failure', finishReason: 'length', providerCode: null,
  });
  expect(diagnostics(new ProviderError('OpenRouter HTTP', 429), null).providerCode).toBe(429);
});
