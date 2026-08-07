import { describe, expect, it, vi } from 'vitest';
import { BehaviorEventBuffer } from '../client/behavior/behavior-event-buffer';
import type { BehaviorEvent } from '../client/domain/behavior-event';

function event(eventId: string): BehaviorEvent {
  return {
    type: 'video_transition',
    eventId,
    sessionId: 'session-1',
    occurredAt: 1,
    pageUrl: 'https://www.youtube.com/watch?v=next',
    videoId: 'next',
    payload: { toVideoId: 'next', source: 'unknown' },
  };
}

describe('BehaviorEventBuffer', () => {
  it('removes events only after a successful send', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const buffer = new BehaviorEventBuffer({ send, batchSize: 10 });
    buffer.enqueue(event('event-1'));

    await expect(buffer.flush()).rejects.toThrow('offline');
    expect(buffer.size).toBe(1);

    await buffer.flush();
    expect(buffer.size).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('drains a queue in bounded batches', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const buffer = new BehaviorEventBuffer({ send, batchSize: 2 });
    buffer.enqueue(event('event-1'));
    buffer.enqueue(event('event-2'));
    buffer.enqueue(event('event-3'));

    await buffer.flush();

    expect(
      send.mock.calls.map((call) =>
        (call[0] as BehaviorEvent[]).map(({ eventId }) => eventId),
      ),
    ).toEqual([
      ['event-1', 'event-2'],
      ['event-3'],
    ]);
    expect(buffer.size).toBe(0);
  });
});
