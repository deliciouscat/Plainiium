import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import type { BehaviorEvent } from '../../domain/behavior-event';

type IngestBehaviorEventsArgs = { events: BehaviorEvent[] };

const ingestBehaviorEvents = makeFunctionReference<
  'mutation',
  IngestBehaviorEventsArgs,
  { accepted: number }
>('behavior:ingestBatch');

export class BehaviorApi {
  constructor(
    private readonly convexUrl: string,
    private readonly getToken: () => Promise<string>,
  ) {}

  async ingest(events: readonly BehaviorEvent[]): Promise<number> {
    if (events.length === 0) return 0;
    const token = await this.getToken();
    const client = new ConvexHttpClient(this.convexUrl, { auth: token });
    const result = await client.mutation(ingestBehaviorEvents, { events: [...events] });
    return result.accepted;
  }
}
