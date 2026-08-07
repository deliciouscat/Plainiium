import { ClerkProvider } from '@clerk/chrome-extension';
import { locale } from '../../client/ui/assets/locales/_index';
import { PopupApp } from './PopupApp';

const publishableKey = import.meta.env.WXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export function PopupRoot() {
  if (!publishableKey) {
    return <main>{locale.popup.missingClerkConfiguration}</main>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      allowedRedirectProtocols={['chrome-extension:']}
    >
      <PopupApp />
    </ClerkProvider>
  );
}
