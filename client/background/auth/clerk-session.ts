import { createClerkClient } from '@clerk/chrome-extension/client';

const publishableKey = import.meta.env.WXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

async function getClerk() {
  if (!publishableKey) {
    throw new Error('Missing WXT_PUBLIC_CLERK_PUBLISHABLE_KEY. Copy .env.example to .env.');
  }

  return await createClerkClient({ publishableKey, background: true });
}

/** Returns the Clerk JWT template configured by Clerk's Convex integration. */
export async function getConvexToken(): Promise<string> {
  const clerk = await getClerk();
  await clerk.load();

  const token = await clerk.session?.getToken({ template: 'convex' });
  if (!token) {
    throw new Error('Sign in to Plainii before requesting recommendations.');
  }

  return token;
}
