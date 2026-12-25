import { ClerkProvider, SignIn, useAuth } from '@clerk/chrome-extension';
import { useEffect } from 'react';
import { locale } from '../../client/ui/assets/locales/_index';
import { PopupApp } from './PopupApp';

const publishableKey = import.meta.env.WXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function SignInWindow() {
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (isSignedIn) window.close();
  }, [isSignedIn]);
  return isLoaded && !isSignedIn ? <SignIn routing="hash" /> : null;
}

export function PopupRoot() {
  if (!publishableKey) {
    return <main>{locale.popup.missingClerkConfiguration}</main>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      allowedRedirectProtocols={['chrome-extension:']}
    >
      {new URLSearchParams(location.search).has('signin') ? <SignInWindow /> : <PopupApp />}
    </ClerkProvider>
  );
}
