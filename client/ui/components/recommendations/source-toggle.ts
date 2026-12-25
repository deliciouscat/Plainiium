import { Toggle } from '../../elements/toggle/toggle';
import { locale } from '../../assets/locales/_index';
import type { RecommendationSource } from '../../../domain/recommendation';

export class RecommendationSourceToggle {
  private readonly toggle: Toggle;
  readonly element: HTMLButtonElement;

  constructor(options: { value?: RecommendationSource; onChange: (source: RecommendationSource) => void }) {
    const labels = locale.recommendationSource;
    this.toggle = new Toggle({
      value: options.value !== 'youtube',
      labels: { on: labels.plainii, off: labels.youtube },
      ariaLabel: labels.ariaLabel,
      onChange: enabled => options.onChange(enabled ? 'plainii' : 'youtube'),
    });
    this.element = this.toggle.element;
    this.element.dataset.ycrSourceSwitch = '';
    this.setValue(options.value ?? 'plainii');
  }

  setValue(source: RecommendationSource) {
    this.element.dataset.ycrState = source;
    this.toggle.setValue(source === 'plainii');
  }

  destroy() { this.toggle.destroy(); }
}
