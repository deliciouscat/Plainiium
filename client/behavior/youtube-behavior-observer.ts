import type { YouTubeExtraction } from '../extractor/types';
import { BehaviorEventBuffer } from './behavior-event-buffer';
import { BehaviorSession } from './behavior-session';
import type { BehaviorCollector, BehaviorCollectorContext } from './types';

export interface YouTubeBehaviorObserverOptions {
  collectors: readonly BehaviorCollector[];
  session: BehaviorSession;
  buffer: BehaviorEventBuffer;
  document: Document;
  getLocation: () => Pick<Location, 'href' | 'pathname' | 'search'>;
  isEnabled?: () => boolean;
}

/** Collector lifecycle과 extraction 갱신을 연결하는 behavior 모듈의 진입점입니다. */
export class YouTubeBehaviorObserver {
  private extraction: Readonly<YouTubeExtraction> | null = null;
  private teardowns: Array<() => void> = [];
  private started = false;

  constructor(private readonly options: YouTubeBehaviorObserverOptions) {}

  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.buffer.start();

    const context: BehaviorCollectorContext = {
      document: this.options.document,
      getExtraction: () => this.extraction,
      getLocation: this.options.getLocation,
      emit: (signal) => {
        if (this.options.isEnabled && !this.options.isEnabled()) return;
        this.options.buffer.enqueue(this.options.session.capture(signal));
      },
    };

    try {
      this.teardowns = this.options.collectors.flatMap((collector) => {
        const teardown = collector.start(context);
        return teardown ? [teardown] : [];
      });
    } catch (error) {
      this.teardowns.reverse().forEach((teardown) => teardown());
      this.teardowns = [];
      this.started = false;
      void this.options.buffer.stop(false);
      throw error;
    }
  }

  reconcile(extraction: Readonly<YouTubeExtraction>): void {
    this.extraction = extraction;
    if (!this.started) return;
    this.options.collectors.forEach((collector) => collector.reconcile?.(extraction));
  }

  async stop(): Promise<void> {
    if (!this.started) return;
    this.started = false;
    this.teardowns.reverse().forEach((teardown) => teardown());
    this.teardowns = [];
    this.extraction = null;
    await this.options.buffer.stop(true);
  }
}
