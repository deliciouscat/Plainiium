import { spawnSync } from 'node:child_process';

const keys = ['CLERK_JWT_ISSUER_DOMAIN'];
if (process.env.OPENROUTER_API_KEY) keys.push('OPENROUTER_API_KEY');
if (process.env.RECOMMENDATION_PROVIDER_URL || process.env.RECOMMENDATION_PROVIDER_API_KEY) {
  keys.push('RECOMMENDATION_PROVIDER_URL', 'RECOMMENDATION_PROVIDER_API_KEY');
}

for (const key of keys) {
  if (!process.env[key]?.trim()) {
    throw new Error(`Missing ${key} in .env.`);
  }
}

for (const key of keys) {
  const value = process.env[key];
  const result = spawnSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'convex', 'env', 'set', key, value],
    { stdio: 'inherit', env: process.env },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
