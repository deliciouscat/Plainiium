import { ProviderError } from './timelineDiagnostics';
import { cleanReference } from '../client/domain/timeline';
import { routeTimeline } from '../backend/model-router';
import { v } from 'convex/values';
import { reference } from './timelineContract';
import { action } from './_generated/server';
import prompts from '../backend/prompts/timeline.generated.json';
import type { Section, Segment, TimelineItem, TimelineRequest } from '../client/domain/timeline';

function object(properties: Record<string, unknown>) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
}
const schema = object({
  sections: { type: 'array', items: object({
    title: { type: 'string' },
    items: { type: 'array', items: object({
      text: { type: 'string' },
      sourceIds: { type: 'array', items: { type: 'integer' } },
    }) },
  }) },
});

export function resolveTimeline(content: string, segments: Segment[]): Section[] {
  const times = new Map(segments.map(s => [s.id, s.startMs]));
  let parsed;
  try { parsed = JSON.parse(content); } catch { throw Error('Invalid model JSON'); }
  const sections = parsed?.sections;
  if (!Array.isArray(sections)) throw Error('Invalid sections');
  const entries: { sectionIndex: number; item: TimelineItem }[] = [];
  for (const [sectionIndex, section] of sections.entries()) {
    if (typeof section?.title !== 'string' || !section.title.trim() ||
        !Array.isArray(section.items) || !section.items.length) throw Error('Invalid section');
    for (const item of section.items) {
      const { text, sourceIds } = item ?? {};
      if (typeof text !== 'string' || !text.trim() || !Array.isArray(sourceIds) ||
          !sourceIds.length || sourceIds.some((id, i) => !times.has(id) ||
            (i > 0 && id <= sourceIds[i - 1]))) throw Error('Invalid evidence');
      const startMs = times.get(sourceIds[0])!;
      entries.push({ sectionIndex, item: { text, sourceIds, startMs } });
    }
  }

  // 같은 시각은 모델의 원래 순서를 유지한다. 주제가 다시 등장하면 같은 제목으로 새 구간을 연다.
  entries.sort((a, b) => a.item.startMs - b.item.startMs);
  const result: Section[] = [];
  let previousSection = -1;
  for (const { sectionIndex, item } of entries) {
    if (sectionIndex !== previousSection) {
      result.push({ title: sections[sectionIndex].title, startMs: item.startMs, items: [] });
      previousSection = sectionIndex;
    }
    result[result.length - 1]!.items.push(item);
  }
  return result;
}

export function promptReference(input?: TimelineRequest['reference']) {
  const { title, description, aiSummary } = cleanReference(input);
  const combined = [description, aiSummary].filter(Boolean).join('\n\n');
  return { ...(title && { title }), ...(combined && { description: combined }) };
}

export async function openRouter({ language, segments, reference }: TimelineRequest, key: string, stream: boolean,
  settings?: ReturnType<typeof routeTimeline>['settings']) {
  if (!Object.hasOwn(prompts, language) || !Array.isArray(segments) ||
      segments.some(s => typeof s.text !== 'string')) throw Error('Invalid request');
  if (!segments.length || segments.length > 400 ||
      segments.reduce((n, s) => n + s.text.length, 0) > 12000 ||
      segments.some((s, i) => !Number.isSafeInteger(s.id) || !Number.isSafeInteger(s.startMs) ||
        s.startMs < 0 || (i && (s.id <= segments[i - 1]!.id || s.startMs < segments[i - 1]!.startMs)))) {
    throw Error('Invalid transcript');
  }
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(settings ?? routeTimeline({ language, segments }).settings),
      messages: [
        { role: 'system', content: prompts[language] },
        { role: 'user', content: JSON.stringify({
          reference: promptReference(reference), segments: segments.map(({ id, text }) => ({ id, text })),
        }) },
      ],
      stream,
      response_format: { type: 'json_schema', json_schema: { name: 'timeline', strict: true, schema } },
    }),
  });
  if (!response.ok) throw new ProviderError('OpenRouter HTTP', response.status);
  return response;
}

export async function generateTimeline(request: TimelineRequest, key: string) {
  const response = await openRouter(request, key, false);
  const { choices } = await response.json();
  if (choices?.[0]?.finish_reason !== 'stop') throw Error('Incomplete timeline');
  return resolveTimeline(choices[0].message.content, request.segments);
}

export const timeline = action({
  args: {
    reference,
    language: v.union(v.literal('ko-KR'), v.literal('en-US'), v.literal('ja-JP'), v.literal('zh-CN')),
    segments: v.array(v.object({ id: v.number(), startMs: v.number(), text: v.string() })),
  },
  handler: async (ctx, args) => {
    if (!await ctx.auth.getUserIdentity()) throw Error('Authentication required');
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw Error('Missing OPENROUTER_API_KEY');
    return generateTimeline(args, key);
  },
});
