export interface DropUpItem<Value extends string> {
  value: Value;
  label: string;
  content: HTMLElement;
}

export interface DropUpOptions<Value extends string> {
  items: readonly DropUpItem<Value>[];
  value: Value | null;
  onChange: (value: Value | null) => void;
}

const PANEL_CLOSE_MS = 220;

/** 아래 trigger에서 위쪽 panel을 여는 controlled drop-up 요소. */
export class DropUp<Value extends string> {
  readonly element: HTMLElement;
  private readonly panels = new Map<Value, HTMLElement>();
  private readonly buttons = new Map<Value, HTMLButtonElement>();
  private readonly closeTimers = new Map<Value, number>();
  private value: Value | null;

  constructor(private readonly options: DropUpOptions<Value>) {
    this.value = options.value;
    this.element = this.createElement();
    this.element.addEventListener('click', this.handleClick);
    this.render();
  }

  setValue(value: Value | null): void {
    if (this.value === value) return;
    this.value = value;
    this.render();
  }

  destroy(): void {
    this.closeTimers.forEach((timer) => window.clearTimeout(timer));
    this.closeTimers.clear();
    this.element.removeEventListener('click', this.handleClick);
    this.element.remove();
  }

  private createElement(): HTMLElement {
    const root = document.createElement('div');
    root.dataset.plainiiElement = 'drop-up';

    const panels = document.createElement('div');
    panels.dataset.plainiiDropUpPanels = '';
    const controls = document.createElement('div');
    controls.dataset.plainiiDropUpControls = '';

    for (const item of this.options.items) {
      const panel = document.createElement('section');
      panel.dataset.plainiiDropUpPanel = item.value;
      panel.setAttribute('aria-label', item.label);
      panel.hidden = true;

      const heading = document.createElement('strong');
      heading.textContent = item.label;
      panel.append(heading, item.content);
      panels.append(panel);
      this.panels.set(item.value, panel);

      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.plainiiDropUpTrigger = item.value;
      button.textContent = item.label;
      controls.append(button);
      this.buttons.set(item.value, button);
    }

    root.append(panels, controls);
    return root;
  }

  private render(): void {
    this.panels.forEach((panel, value) => {
      const shouldOpen = value === this.value;
      if (shouldOpen) {
        this.openPanel(value, panel);
        return;
      }
      this.closePanel(value, panel);
    });

    this.buttons.forEach((button, value) => {
      const selected = value === this.value;
      button.setAttribute('aria-expanded', String(selected));
      button.dataset.plainiiSelected = String(selected);
    });
  }

  private openPanel(value: Value, panel: HTMLElement): void {
    const pendingClose = this.closeTimers.get(value);
    if (pendingClose !== undefined) {
      window.clearTimeout(pendingClose);
      this.closeTimers.delete(value);
    }

    if (!panel.hidden && panel.dataset.plainiiOpen === 'true') return;

    panel.hidden = false;
    panel.dataset.plainiiOpen = 'false';
    // 닫힌 상태를 한 프레임 고정한 뒤 open으로 올려 enter transition을 건다.
    panel.getBoundingClientRect();
    panel.dataset.plainiiOpen = 'true';
  }

  private closePanel(value: Value, panel: HTMLElement): void {
    if (panel.hidden && panel.dataset.plainiiOpen !== 'true') return;
    if (this.closeTimers.has(value)) return;

    panel.dataset.plainiiOpen = 'false';
    const closeMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : PANEL_CLOSE_MS;
    this.closeTimers.set(
      value,
      window.setTimeout(() => {
        panel.hidden = true;
        this.closeTimers.delete(value);
      }, closeMs),
    );
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      'button[data-plainii-drop-up-trigger]',
    );
    if (!button || !this.element.contains(button)) return;
    const requested = button.dataset.plainiiDropUpTrigger as Value;
    this.options.onChange(this.value === requested ? null : requested);
  };
}
