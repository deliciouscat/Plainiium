export function directionButton(label: string, onClick: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.plainiiElement = 'direction-button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>';
  button.onclick = onClick;
  return button;
}
