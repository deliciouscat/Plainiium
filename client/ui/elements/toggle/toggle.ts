export interface ToggleOptions {
  value: boolean;
  labels: { on: string; off: string };
  ariaLabel: (label: string) => string;
  onChange: (value: boolean) => void;
}

export class Toggle {
  readonly element: HTMLButtonElement;
  private value: boolean;
  private hasRendered = false;
  private labelFadeTimer: number | null = null;

  constructor(private readonly options: ToggleOptions) {
    this.value = options.value;
    this.element = this.createElement();
    this.element.addEventListener('click', this.handleClick);
    this.render();
  }

  setValue(value: boolean): void {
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
    switcher.dataset.plainiiElement = 'toggle';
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
    const label = this.value ? this.options.labels.on : this.options.labels.off;
    const labelEl = this.element.querySelector<HTMLElement>('[data-ycr-switch-label]')!;
    const shouldFadeLabel = this.hasRendered && labelEl.textContent !== label;

    this.element.setAttribute('aria-checked', String(this.value));
    this.element.setAttribute(
      'aria-label',
      this.options.ariaLabel(label),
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
    this.options.onChange(!this.value);
  };
}
