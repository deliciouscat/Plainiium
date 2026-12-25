import { expect, it } from 'vitest';
import { routeTimeline } from '../backend/model-router';
import { modelConfig } from '../backend/model.config';
import { languages } from '../client/domain/timeline';

const examples = [
  ['en', 'Hello, how are you?', ['ko-KR', 'en-US']],
  ['ko', '오늘은 인공지능 기술이 사회에 미치는 영향을 살펴보겠습니다.', ['ko-KR']],
  ['en', 'Today we are going to talk about how this technology changes the way we live.', ['ko-KR', 'en-US']],
  ['ja', '今日は人工知能が社会に与える影響についてお話しします。', ['ja-JP']],
  ['other', '今天我们讨论人工智能对社会的影响。', []],
  ['other', 'Hoy vamos a hablar de cómo la tecnología cambia nuestra vida cotidiana.', []],
  ['other', '[Music] 1234', []],
] as const;

for (const [source, text, targets] of examples) {
  it('routes all outputs for ' + text, () => {
    for (const language of languages) {
      const route = routeTimeline({ segments: [{ id: 0, startMs: 0, text }], language });
      expect(route.source).toBe(source);
      const solar = targets.some(target => target === language);
      expect(route.settings.model).toBe(modelConfig.semanticIndexing.models[solar ? 'solar' : 'gemma']);
    }
  });
}
