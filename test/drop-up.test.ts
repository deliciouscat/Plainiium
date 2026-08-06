import { describe, expect, it, vi } from 'vitest';
import { DropUp } from '../client/ui/elements/dropUp/drop-up';

describe('DropUp', () => {
  it('renders controlled panels and reports the requested value', () => {
    const onChange = vi.fn();
    const content = document.createElement('div');
    const dropUp = new DropUp({
      value: null,
      items: [{ value: 'feed', label: 'Feed', content }],
      onChange,
    });

    const panel = dropUp.element.querySelector<HTMLElement>(
      '[data-plainii-drop-up-panel="feed"]',
    )!;
    const trigger = dropUp.element.querySelector<HTMLButtonElement>(
      '[data-plainii-drop-up-trigger="feed"]',
    )!;

    expect(panel.hidden).toBe(true);
    trigger.click();
    expect(onChange).toHaveBeenCalledWith('feed');

    dropUp.setValue('feed');
    expect(panel.hidden).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});
