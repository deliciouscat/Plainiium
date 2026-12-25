import { ProviderError } from './timelineDiagnostics';
import { parse, Allow } from 'partial-json';
import type { Segment } from '../client/domain/timeline';
import { resolveTimeline } from './videoAnalysis';

export function streamTimeline(source: ReadableStream<Uint8Array>, segments: Segment[],
  onFinish?: (reason: unknown) => void) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = '';
  let content = '';
  let finished = false;
  let lastCount = 0;

  // OpenRouter sends one JSON delta per SSE data line. Network chunks may split UTF-8.
  return source.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(bytes, controller) {
      buffer += decoder.decode(bytes, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        let event;
        try { event = JSON.parse(data); } catch { throw Error('Invalid stream JSON'); }
        const choice = event?.choices?.[0];
        if (choice?.finish_reason != null) onFinish?.(choice.finish_reason);
        const failure = event?.error ?? choice?.error;
        if (failure) throw new ProviderError('OpenRouter stream failed', failure.code);
        if (choice?.finish_reason === 'stop') finished = true;
        const delta = choice?.delta?.content;
        if (!delta) continue;
        content += delta;
        if (!delta.includes('}')) continue;

        // Parse only through a closed object so a partial ID cannot become a timestamp.
        let preview;
        try {
          const partial = parse(content.slice(0, content.lastIndexOf('}') + 1), Allow.COLLECTION);
          const sections = partial.sections.filter((s: { title?: string; items?: unknown[] }) =>
            s.title && s.items?.length);
          preview = resolveTimeline(JSON.stringify({ sections }), segments);
        } catch {
          continue; // The final document is always validated strictly below.
        }
        const count = preview.reduce((n, section) => n + section.items.length, 0);
        if (count <= lastCount) continue;
        lastCount = count;
        controller.enqueue(encoder.encode(JSON.stringify({ sections: preview, done: false }) + '\n'));
      }
    },
    flush(controller) {
      if (!finished) throw Error('Incomplete timeline');
      const sections = resolveTimeline(content, segments);
      controller.enqueue(encoder.encode(JSON.stringify({ sections, done: true }) + '\n'));
    },
  }));
}
