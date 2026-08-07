import type { BehaviorSignal } from '../domain/behavior-event';
import type { YouTubeExtraction } from '../extractor/types';

export interface BehaviorCollectorContext {
  document: Document;
  getExtraction: () => Readonly<YouTubeExtraction> | null;
  getLocation: () => Pick<Location, 'href' | 'pathname' | 'search'>;
  emit: (signal: BehaviorSignal) => void;
}

/** 각 collector가 구현해야 하는 lifecycle 계약입니다. */
export interface BehaviorCollector {
  readonly id: string;
  start(context: BehaviorCollectorContext): void | (() => void);
  reconcile?(extraction: Readonly<YouTubeExtraction>): void;
}

export type BehaviorBatchSender = (events: readonly import('../domain/behavior-event').BehaviorEvent[]) => Promise<void>;
