const YOUTUBE_NAVIGATION_EVENTS = [
  'yt-navigate-finish',
  'yt-page-data-updated',
] as const;

/** YouTube SPA 전환과 lazy-render된 DOM 파트의 재등장을 하나의 신호로 정규화합니다. */
export class YouTubeNavigationObserver {
  private mutationObserver: MutationObserver | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly onPageReady: () => void,
    private readonly debounceMs = 150,
  ) {}

  start(): void {
    YOUTUBE_NAVIGATION_EVENTS.forEach((eventName) =>
      window.addEventListener(eventName, this.schedule),
    );
    window.addEventListener('popstate', this.schedule);

    this.mutationObserver = new MutationObserver(this.schedule);
    this.mutationObserver.observe(document.querySelector('ytd-app') ?? document.body, {
      childList: true,
      subtree: true,
    });
    this.schedule();
  }

  stop(): void {
    YOUTUBE_NAVIGATION_EVENTS.forEach((eventName) =>
      window.removeEventListener(eventName, this.schedule),
    );
    window.removeEventListener('popstate', this.schedule);
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** 설정 변경처럼 DOM 외부에서 재조정이 필요할 때 사용합니다. */
  refresh(): void {
    this.schedule();
  }

  private readonly schedule = (): void => {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.onPageReady();
    }, this.debounceMs);
  };
}
