export function copyButton(labels: { copy: string; copied: string; copyFailed: string },
  getText: () => string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.plainiiElement = 'copy-button';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.append(path);
  button.append(svg);
  const icons = {
    copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
    copied: 'M4 12l5 5L20 6',
    copyFailed: 'M6 6l12 12M18 6L6 18',
  };
  function show(state: keyof typeof icons) {
    button.title = labels[state];
    button.setAttribute('aria-label', labels[state]);
    path.setAttribute('d', icons[state]);
  }
  show('copy');
  let timer: number | undefined;
  button.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(getText());
      show('copied');
    } catch {
      show('copyFailed');
    }
    timer = window.setTimeout(() => show('copy'), 1600);
  };
  return button;
}
