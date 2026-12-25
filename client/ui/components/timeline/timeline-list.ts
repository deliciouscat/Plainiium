import type { Section } from '../../../domain/timeline';
import { currentPlayer, seek } from '../../../player/youtube-player';

export function formatTime(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return parts.map(n => String(n).padStart(2, '0')).join(':');
}


export function timelineText(sections: Section[]) {
  return sections.map(section => [
    formatTime(section.startMs) + ' ' + section.title,
    ...section.items.map(item => '  ' + formatTime(item.startMs) + ' ' + item.text),
  ].join('\n')).join('\n\n');
}

export class TimelineList {
  private rows: HTMLButtonElement[] = [];
  private player: HTMLVideoElement | null = null;
  private videoId = '';

  private current: HTMLButtonElement[] = [];
  private readonly resize = new ResizeObserver(() => this.checkPosition());

  constructor(private readonly body: HTMLElement,
    private readonly indicate: (direction: 'up' | 'down' | null) => void) {
    body.addEventListener('scroll', this.checkPosition, { passive: true });
    this.resize.observe(body);
  }

  private readonly checkPosition = () => {
    const first = this.current[0];
    if (!first) return this.indicate(null);
    const viewport = this.body.getBoundingClientRect();
    const last = this.current[this.current.length - 1]!;
    if (viewport.height > 0 && last.getBoundingClientRect().bottom <= viewport.top) this.indicate('up');
    else if (viewport.height > 0 && first.getBoundingClientRect().top >= viewport.bottom) this.indicate('down');
    else this.indicate(null);
  };

  scrollToCurrent() {
    const row = this.current[0];
    if (!row) return;
    const viewport = this.body.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    this.body.scrollTo({
      top: this.body.scrollTop + rect.top - viewport.top - Math.max(0, (viewport.height - rect.height) / 2),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  bind(videoId: string) {
    this.videoId = videoId;
    const player = currentPlayer(videoId);
    if (player !== this.player) {
      this.player?.removeEventListener('timeupdate', this.highlight);
      this.player = player;
      player?.addEventListener('timeupdate', this.highlight);
      this.highlight();
    }
  }


  clear() {
    this.current = [];
    this.indicate(null);
    this.rows = [];
    this.body.replaceChildren();
  }

  destroy() {
    this.resize.disconnect();
    this.body.removeEventListener('scroll', this.checkPosition);
    this.player?.removeEventListener('timeupdate', this.highlight);
    this.clear();
  }

  render(sections: Section[]) {
    const scroll = this.body.scrollTop;
    this.clear();
    for (const section of sections) {
      this.addRow(section.startMs, section.title, true);
      for (const item of section.items) this.addRow(item.startMs, item.text, false);
    }
    this.body.scrollTop = scroll;
    this.highlight();
  }

  private addRow(ms: number, text: string, heading: boolean) {
    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.ms = String(ms);
    const time = document.createElement('span');
    time.textContent = formatTime(ms);
    const content = document.createElement(heading ? 'strong' : 'span');
    content.textContent = text;
    row.append(time, content);
    row.onclick = () => seek(this.videoId, ms);
    if (!heading) this.rows.push(row);
    this.body.append(row);
  }

  private readonly highlight = () => {
    const ms = this.player ? this.player.currentTime * 1000 : -1;
    let active = -1;
    for (const row of this.rows) {
      if (Number(row.dataset.ms) > ms) break;
      active = Number(row.dataset.ms);
    }
    if (Number(this.current[0]?.dataset.ms ?? -1) === active) return;
    for (const row of this.current) row.removeAttribute('data-active');
    this.current = this.rows.filter(row => Number(row.dataset.ms) === active);
    for (const row of this.current) row.setAttribute('data-active', '');
    this.checkPosition();
  };
}
