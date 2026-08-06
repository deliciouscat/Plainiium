import type { RecommendationSource } from '../../../domain/recommendation';
import { locale } from '../../assets/locales/_index';

export interface RecommendationSourceToggleOptions {
  value?: RecommendationSource;
  onChange: (value: RecommendationSource) => void;
}

/** YouTube 원본 추천과 Plainii 추천을 전환하는 중앙 toggle 요소. */
export class RecommendationSourceToggle {
  readonly element: HTMLButtonElement;
  private value: RecommendationSource;
  private hasRendered = false;
  private labelFadeTimer: number | null = null;

  constructor(private readonly options: RecommendationSourceToggleOptions) {
    this.value = options.value ?? 'plainii';
    this.element = this.createElement();
    this.element.addEventListener('click', this.handleClick);
    this.render();
  }

  setValue(value: RecommendationSource): void {
    if (this.value === value) return;
    this.value = value;
    this.render();
  }

  destroy(): void {
    this.clearLabelFadeTimer();
    this.element.removeEventListener('click', this.handleClick);
  }

  private createElement(): HTMLButtonElement {
    const switcher = document.createElement('button');
    switcher.type = 'button';
    switcher.dataset.ycrSourceSwitch = '';
    switcher.dataset.plainiiElement = 'recommendation-source-toggle';
    switcher.setAttribute('role', 'switch');

    const thumb = document.createElement('span');
    thumb.dataset.ycrSwitchThumb = '';
    thumb.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.dataset.ycrSwitchLabel = '';
    switcher.append(thumb, label);
    return switcher;
  }

  private render(): void {
    const customEnabled = this.value === 'plainii';
    const label = customEnabled
      ? locale.recommendationSource.plainii
      : locale.recommendationSource.youtube;
    const labelEl = this.element.querySelector<HTMLElement>('[data-ycr-switch-label]')!;
    const shouldFadeLabel = this.hasRendered && labelEl.textContent !== label;

    this.element.dataset.ycrState = this.value;
    this.element.setAttribute('aria-checked', String(customEnabled));
    this.element.setAttribute(
      'aria-label',
      locale.recommendationSource.ariaLabel(label),
    );

    if (!shouldFadeLabel) {
      this.clearLabelFadeTimer();
      labelEl.style.opacity = '1';
      labelEl.textContent = label;
      this.hasRendered = true;
      return;
    }

    this.clearLabelFadeTimer();
    labelEl.style.opacity = '0';
    this.labelFadeTimer = window.setTimeout(() => {
      labelEl.textContent = label;
      labelEl.style.opacity = '1';
      this.labelFadeTimer = null;
    }, 90);
    this.hasRendered = true;
  }

  private clearLabelFadeTimer(): void {
    if (this.labelFadeTimer === null) return;
    window.clearTimeout(this.labelFadeTimer);
    this.labelFadeTimer = null;
  }

  private readonly handleClick = (): void => {
    const next = this.value === 'plainii' ? 'youtube' : 'plainii';
    this.options.onChange(next);
  };
}
