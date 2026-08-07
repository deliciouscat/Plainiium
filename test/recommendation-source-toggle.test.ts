import { describe, expect, it, vi } from 'vitest';
import { RecommendationSourceToggle } from '../client/ui/elements/toggle/recommendation-source-toggle';

describe('RecommendationSourceToggle', () => {
  it('defaults to Plainii and exposes switch semantics', () => {
    const toggle = new RecommendationSourceToggle({ onChange: vi.fn() });

    expect(toggle.element.dataset.ycrState).toBe('plainii');
    expect(toggle.element.getAttribute('role')).toBe('switch');
    expect(toggle.element.getAttribute('aria-checked')).toBe('true');
    expect(toggle.element.textContent).toContain('Plainii');
  });

  it('requests the opposite source without owning application state', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const toggle = new RecommendationSourceToggle({ value: 'plainii', onChange });

    toggle.element.click();
    expect(onChange).toHaveBeenCalledWith('youtube');

    toggle.setValue('youtube');
    vi.advanceTimersByTime(90);
    expect(toggle.element.dataset.ycrState).toBe('youtube');
    expect(toggle.element.getAttribute('aria-checked')).toBe('false');
    expect(toggle.element.textContent).toContain('YouTube');
    vi.useRealTimers();
  });
});
