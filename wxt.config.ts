import { defineConfig } from 'wxt';
import { locale } from './client/ui/assets/locales/_index';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: locale.extension.name,
    description: locale.extension.description,
    permissions: ['storage'],
    host_permissions: [
      'http://localhost/*',
      'https://*.convex.cloud/*',
      'https://*.convex.site/*',
    ],
  },
});
