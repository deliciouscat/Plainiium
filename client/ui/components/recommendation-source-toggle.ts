import type { RecommendationSource } from '../../domain/recommendation';
import { locale } from '../assets/locales/_index';

export interface RecommendationSourceToggleOptions {
  value?: RecommendationSource;
  onChange: (value: RecommendationSource) => void;
}

/** YouTube 원본 추천과 Plainii 추천을 전환하는 독립 UI 모듈입니다. */
export class RecommendationSourceToggle {
  readonly element: HTMLButtonElement;
  private value: RecommendationSource;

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
    this.element.removeEventListener('click', this.handleClick);
  }

  private createElement(): HTMLButtonElement {
    const switcher = document.createElement('button');
    switcher.type = 'button';
    switcher.dataset.ycrSourceSwitch = '';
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
    this.element.dataset.ycrState = this.value;
    this.element.setAttribute('aria-checked', String(customEnabled));
    this.element.setAttribute(
      'aria-label',
      locale.recommendationSource.ariaLabel(label),
    );
    this.element.querySelector<HTMLElement>('[data-ycr-switch-label]')!.textContent = label;
  }

  private readonly handleClick = (): void => {
    const next = this.value === 'plainii' ? 'youtube' : 'plainii';
    this.options.onChange(next);
  };
}
