// Never forward arbitrary provider messages, JSON parser excerpts or input text.
const reasons = new Set(['stop', 'length', 'content_filter', 'tool_calls', 'error', 'cancelled']);
const known = new Set([
  'Missing provider', 'Invalid request', 'Invalid transcript', 'Empty stream', 'Incomplete stream',
  'Incomplete timeline', 'Invalid sections', 'Invalid section', 'Invalid evidence', 'Empty timeline',
  'OpenRouter stream failed', 'Invalid stream JSON', 'Invalid model JSON',
]);

export class ProviderError extends Error {
  constructor(message: 'OpenRouter HTTP' | 'OpenRouter stream failed', readonly code?: number) {
    super(message);
  }
}

export function diagnostics(error: unknown, finishReason: unknown) {
  const message = error instanceof Error ? error.message : '';
  return {
    reason: error instanceof ProviderError || known.has(message) ? message : 'Unexpected failure',
    providerCode: error instanceof ProviderError && Number.isInteger(error.code) ? error.code : null,
    finishReason: finishReason == null ? null :
      typeof finishReason === 'string' && reasons.has(finishReason) ? finishReason : 'other',
  };
}
