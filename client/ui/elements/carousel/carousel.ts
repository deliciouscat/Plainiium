interface SourcePosition {
  parent: Node;
  nextSibling: Node | null;
}

interface TeleportedNode {
  element: HTMLElement;
  position: SourcePosition;
}

export type CarouselItemSize = 'card' | 'full';

export interface CarouselOptions {
  itemSize?: CarouselItemSize;
}

/** 원본 DOM node를 identity 보존 상태로 한 줄에 배치하는 중앙 carousel 요소. */
export class Carousel {
  readonly element: HTMLElement;
  private readonly teleports: TeleportedNode[] = [];
  private readonly items = new Set<HTMLElement>();

  constructor(options: CarouselOptions = {}) {
    this.element = document.createElement('div');
    this.element.dataset.plainiiElement = 'carousel';
    this.element.dataset.plainiiCarouselSize = options.itemSize ?? 'card';
  }

  sync(elements: readonly HTMLElement[]): void {
    for (const element of elements) {
      if (this.items.has(element) || !element.parentNode) continue;
      this.teleports.push({
        element,
        position: { parent: element.parentNode, nextSibling: element.nextSibling },
      });
      this.items.add(element);
      this.element.append(element);
    }
  }

  restore(): void {
    for (const teleport of [...this.teleports].reverse()) {
      const { parent, nextSibling } = teleport.position;
      if (nextSibling?.parentNode === parent) {
        parent.insertBefore(teleport.element, nextSibling);
      } else {
        parent.appendChild(teleport.element);
      }
    }
    this.teleports.length = 0;
    this.items.clear();
  }

  destroy(): void {
    this.restore();
    this.element.remove();
  }
}
