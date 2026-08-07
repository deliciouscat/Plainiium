import type { BehaviorEvent, BehaviorSignal } from '../domain/behavior-event';

export interface BehaviorSessionOptions {
  now?: () => number;
  createId?: () => string;
}

let fallbackId = 0;

function createDefaultId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  fallbackId += 1;
  return `${Date.now().toString(36)}-${fallbackId.toString(36)}`;
}

/** 한 content-script 생명주기 안에서 행동 이벤트에 공통 session metadata를 부여합니다. */
export class BehaviorSession {
  readonly sessionId: string;
  private readonly now: () => number;
  private readonly createId: () => string;

  constructor(options: BehaviorSessionOptions = {}) {
    this.now = options.now ?? Date.now;
    this.createId = options.createId ?? createDefaultId;
    this.sessionId = this.createId();
  }

  capture(signal: BehaviorSignal): BehaviorEvent {
    const { occurredAt, ...data } = signal;
    return {
      ...data,
      eventId: this.createId(),
      sessionId: this.sessionId,
      occurredAt: occurredAt ?? this.now(),
    } as BehaviorEvent;
  }
}
