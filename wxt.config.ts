import { defineConfig } from 'wxt';
import { locale } from './client/ui/assets/locales/_index';

const clerkFrontendApi = process.env.WXT_PUBLIC_CLERK_FRONTEND_API?.replace(/\/$/, '');

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: locale.extension.name,
    description: locale.extension.description,
    permissions: ['cookies', 'storage', 'scripting'],
    host_permissions: [
      'https://www.youtube.com/*',
      'http://localhost/*',
      'https://*.convex.cloud/*',
      'https://*.convex.site/*',
      'https://*.clerk.accounts.dev/*',
      ...(clerkFrontendApi ? [`${clerkFrontendApi}/*`] : []),
    ],
  },
});
