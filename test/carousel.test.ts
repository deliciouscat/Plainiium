import { beforeEach, describe, expect, it } from 'vitest';
import { Carousel } from '../client/ui/elements/carousel/carousel';

describe('Carousel', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="source"><div id="first"></div><div id="second"></div></div>
    `;
  });

  it('moves original nodes into one central element without cloning', () => {
    const first = document.querySelector<HTMLElement>('#first')!;
    const second = document.querySelector<HTMLElement>('#second')!;
    const carousel = new Carousel();
    document.body.append(carousel.element);

    carousel.sync([first, second]);

    expect([...carousel.element.children]).toEqual([first, second]);
    expect(document.querySelectorAll('#first')).toHaveLength(1);
  });

  it('restores nodes to their original order', () => {
    const first = document.querySelector<HTMLElement>('#first')!;
    const second = document.querySelector<HTMLElement>('#second')!;
    const carousel = new Carousel();

    carousel.sync([first, second]);
    carousel.restore();

    expect([...document.querySelector('#source')!.children].map((node) => node.id)).toEqual([
      'first',
      'second',
    ]);
  });
});
