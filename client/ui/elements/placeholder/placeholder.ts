export interface PlaceholderCopy {
  eyebrow: string;
  title: string;
  description: string;
}

export class Placeholder {
  readonly element: HTMLElement;

  constructor(copy: PlaceholderCopy) {
    this.element = document.createElement('div');
    this.element.dataset.plainiiElement = 'placeholder';

    const eyebrow = document.createElement('span');
    eyebrow.dataset.plainiiPlaceholderEyebrow = '';
    eyebrow.textContent = copy.eyebrow;

    const title = document.createElement('strong');
    title.textContent = copy.title;

    const description = document.createElement('span');
    description.textContent = copy.description;
    this.element.append(eyebrow, title, description);
  }
}
