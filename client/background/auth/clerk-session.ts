import { createClerkClient } from '@clerk/chrome-extension/client';

const publishableKey = import.meta.env.WXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

async function getClerk() {
  if (!publishableKey) {
    throw new Error('Missing WXT_PUBLIC_CLERK_PUBLISHABLE_KEY. Copy .env.example to .env.');
  }

  const clerk = await createClerkClient({ publishableKey, background: true });
  await clerk.load();
  return clerk;
}

export async function isSignedIn() {
  return Boolean((await getClerk()).session);
}

/** Returns the Clerk JWT template configured by Clerk's Convex integration. */
export async function getConvexToken(): Promise<string> {
  const clerk = await getClerk();

  const token = await clerk.session?.getToken({ template: 'convex' });
  if (!token) {
    throw new Error('Sign in to Plainii before requesting recommendations.');
  }

  return token;
}
