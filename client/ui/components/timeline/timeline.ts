import { regenerateButton } from '../../elements/regenerate-button/regenerate-button';
import { directionButton } from '../../elements/direction-button/direction-button';
import type { BackgroundMessage } from '../../../background/messages';
import { languages, type OutputLanguage, type Section } from '../../../domain/timeline';
import { generateTimeline } from '../../../timeline/generate';
import { locale } from '../../assets/locales/_index';
import { copyButton } from '../../elements/copy-button/copy-button';
import { TimelineList, timelineText } from './timeline-list';
import { loginModal } from './login-modal';

const copy = locale.frame.semanticIndexing;

export class TimelinePanel {
  readonly element = document.createElement('div');
  private readonly select = document.createElement('select');
  private readonly body = document.createElement('div');
  private readonly results = new Map<OutputLanguage, Section[]>();
  private readonly footer = document.createElement('footer');
  private readonly regenerate = regenerateButton(copy.regenerate, () => void this.generate('regenerate'));
  private controller?: AbortController;
  private displayed: Section[] = [];
  private videoId = '';
  private request = 0;
  private readonly list: TimelineList;
  private sessionCheck = 0;
  private signedIn: boolean | null = null;

  constructor() {
    this.element.dataset.plainiiTimeline = '';
    const header = document.createElement('header');
    this.element.dataset.plainiiGlass = '';
    header.dataset.plainiiDivider = '';
    this.footer.dataset.plainiiDivider = 'top';
    const label = document.createElement('strong');
    label.textContent = copy.eyebrow;
    this.select.setAttribute('aria-label', copy.language);
    for (const code of languages) {
      const option = document.createElement('option');
      option.value = option.textContent = code;
      this.select.append(option);
    }
    this.select.value = languages.find(code => code.startsWith(navigator.language.split('-')[0]!)) ?? 'ko-KR';
    this.select.onchange = () => this.reset();
    header.append(label, this.select);
    const jump = () => this.list.scrollToCurrent();
    const up = directionButton(copy.scrollToCurrent, jump);
    const down = directionButton(copy.scrollToCurrent, jump);
    up.dataset.direction = 'up';
    down.dataset.direction = 'down';
    up.disabled = down.disabled = true;
    header.append(up);
    this.footer.append(down);
    this.list = new TimelineList(this.body, direction => {
      if (up.disabled !== (direction !== 'up')) up.disabled = direction !== 'up';
      if (down.disabled !== (direction !== 'down')) down.disabled = direction !== 'down';
    });
    this.footer.append(copyButton(copy, () => timelineText(this.displayed)), this.regenerate);
    this.element.append(header, this.body, this.footer);
    this.reset();
    window.addEventListener('focus', this.checkSession);
  }

  bind(videoId: string) {
    if (this.videoId !== videoId) {
      this.videoId = videoId;
      this.results.clear();
      this.signedIn = null;
      this.reset();
      void this.checkSession();
    }

    this.list.bind(videoId);
  }

  destroy() {
    this.controller?.abort();
    this.request++;
    this.sessionCheck++;
    window.removeEventListener('focus', this.checkSession);
    this.list.destroy();
    this.select.onchange = null;
    this.results.clear();
  }

  private readonly checkSession = async () => {
    if (!this.videoId) return;
    const check = ++this.sessionCheck;
    try {
      const response = await browser.runtime.sendMessage({ type: 'SESSION_STATUS' } satisfies BackgroundMessage);
      if (check !== this.sessionCheck) return;
      if (!response?.ok) throw Error();
      if (this.signedIn === response.signedIn) return;
      this.signedIn = response.signedIn === true;
      if (!this.signedIn) this.results.clear();
      this.reset();
    } catch {
      if (check === this.sessionCheck && this.signedIn === null) {
        this.status(copy.loginFailed, copy.retry);
      }
    }
  };

  private get language() {
    return this.select.value as OutputLanguage;
  }

  private reset() {
    this.controller?.abort();
    this.request++;
    this.element.removeAttribute('aria-busy');
    this.regenerate.disabled = false;
    this.displayed = [];
    this.footer.hidden = true;
    this.list.clear();
    this.select.disabled = !this.signedIn;
    if (this.signedIn === null) return this.status(locale.popup.loading);
    if (!this.signedIn) {
      this.body.removeAttribute('lang');
      this.body.replaceChildren(loginModal());
      return;
    }
    this.body.scrollTop = 0;
    const cached = this.results.get(this.language);
    if (cached) {
      this.display(cached);
    }
    else void this.generate('lookup');
  }

  private display(sections: Section[]) {
    this.displayed = sections;
    this.footer.hidden = false;
    this.body.lang = this.language;
    this.list.render(sections);
  }

  private status(message: string, action?: string) {
    this.body.removeAttribute('lang');
    this.footer.hidden = true;
    this.list.clear();
    const box = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = copy.title;
    const text = document.createElement('p');
    text.setAttribute('role', 'status');
    text.textContent = message;
    box.append(title, text);
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action;
      button.disabled = !this.videoId;
      button.onclick = () => void (this.signedIn ? this.generate() : this.checkSession());
      box.append(button);
    }
    this.body.replaceChildren(box);
  }

  private async generate(mode: 'lookup' | 'generate' | 'regenerate' = 'generate') {
    this.regenerate.disabled = true;
    const request = ++this.request;
    const { videoId, language } = this;
    const stale = () => this.request !== request || new URL(location.href).searchParams.get('v') !== videoId;
    this.status(mode === 'lookup' ? locale.popup.loading : copy.loading);
    try {
      this.controller = new AbortController();
      this.element.setAttribute('aria-busy', 'true');
      const sections = await generateTimeline(videoId, language, stale, this.controller.signal,
        partial => this.display(partial), mode);
      if (stale()) return;
      if (!sections.length) return this.status(copy.empty, copy.retry);
      this.results.set(language, sections);
      this.display(sections);
    } catch (error) {
      if (stale()) return;
      const reason = error instanceof Error ? error.message : '';
      if (reason === 'no-transcript') return this.status(copy.noTranscript);
      if (reason === 'miss') return this.status(copy.description, copy.generate);
      if (reason === 'auth') {
        this.signedIn = false;
        this.results.clear();
        this.reset();
        return;
      }
      this.status(reason === 'missing' ? copy.missing :
        reason === 'configuration' ? copy.configuration : copy.failed, copy.retry);
    } finally {
      if (request === this.request) {
        this.regenerate.disabled = false;
        this.element.removeAttribute('aria-busy');
      }
    }
  }
}
