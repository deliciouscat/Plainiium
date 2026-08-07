import type { BehaviorEvent } from '../domain/behavior-event';
import type { BehaviorBatchSender } from './types';

export interface BehaviorEventBufferOptions {
  send: BehaviorBatchSender;
  batchSize?: number;
  flushIntervalMs?: number;
  maxQueueSize?: number;
  onError?: (error: unknown) => void;
}

/** 이벤트를 메모리에서 batching하고, 성공한 batch만 queue에서 제거합니다. */
export class BehaviorEventBuffer {
  private readonly queue: BehaviorEvent[] = [];
  private readonly batchSize: number;
  private readonly flushIntervalMs: number;
  private readonly maxQueueSize: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private flushPromise: Promise<void> | null = null;

  constructor(private readonly options: BehaviorEventBufferOptions) {
    this.batchSize = Math.max(1, options.batchSize ?? 20);
    this.flushIntervalMs = Math.max(250, options.flushIntervalMs ?? 5_000);
    this.maxQueueSize = Math.max(this.batchSize, options.maxQueueSize ?? 500);
  }

  get size(): number {
    return this.queue.length;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.flushInBackground(), this.flushIntervalMs);
  }

  enqueue(event: BehaviorEvent): void {
    if (this.queue.length >= this.maxQueueSize) this.queue.shift();
    this.queue.push(event);
    if (this.queue.length >= this.batchSize) this.flushInBackground();
  }

  flush(): Promise<void> {
    if (!this.flushPromise) {
      this.flushPromise = this.drain().finally(() => {
        this.flushPromise = null;
      });
    }
    return this.flushPromise;
  }

  async stop(flush = true): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (flush) await this.flush();
  }

  private async drain(): Promise<void> {
    while (this.queue.length > 0) {
      const batch = this.queue.slice(0, this.batchSize);
      await this.options.send(batch);
      this.queue.splice(0, batch.length);
    }
  }

  private flushInBackground(): void {
    void this.flush().catch((error: unknown) => this.options.onError?.(error));
  }
}
