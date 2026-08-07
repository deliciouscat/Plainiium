import { spawnSync } from 'node:child_process';

const requiredKeys = [
  'CLERK_JWT_ISSUER_DOMAIN',
  'RECOMMENDATION_PROVIDER_URL',
  'RECOMMENDATION_PROVIDER_API_KEY',
];

for (const key of requiredKeys) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing ${key} in .env.`);
  }

  const result = spawnSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'convex', 'env', 'set', key, value],
    { stdio: 'inherit', env: process.env },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
