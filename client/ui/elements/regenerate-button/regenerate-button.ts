export function regenerateButton(label: string, onClick: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.plainiiElement = 'regenerate-button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0 0 5M20 4v6h-6"/></svg>';
  button.onclick = onClick;
  return button;
}
