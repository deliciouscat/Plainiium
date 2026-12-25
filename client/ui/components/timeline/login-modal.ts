import { locale } from '../../assets/locales/_index';
import type { BackgroundMessage } from '../../../background/messages';

export function loginModal() {
  const dialog = document.createElement('div');
  const copy = locale.frame.semanticIndexing;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-label', copy.title);
  dialog.dataset.timelineLogin = '';
  const card = document.createElement('section');
  const title = document.createElement('strong');
  title.textContent = copy.title;
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  message.textContent = copy.auth;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = locale.popup.auth.signIn;
  button.onclick = async () => {
    button.disabled = true;
    try {
      const result = await browser.runtime.sendMessage({ type: 'OPEN_SIGN_IN' } satisfies BackgroundMessage);
      if (!result?.ok) throw Error();
    } catch {
      message.textContent = copy.loginFailed;
    } finally {
      button.disabled = false;
    }
  };
  card.append(title, message, button);
  dialog.append(card);
  return dialog;
}
