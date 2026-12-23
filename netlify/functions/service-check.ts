/**
 * Scheduled every 5 minutes (netlify.toml). Netlify runs it only for the published production deploy
 * and does not expose it as a public address there.
 */
import type { Handler } from '@netlify/functions';
import { runChecks } from './_serviceChecks';

export const handler: Handler = async () => {
  try {
    await runChecks();
    return { statusCode: 200 };
  } catch (error) {
    console.error('service-check failed:', error instanceof Error ? error.message : 'unknown');
    return { statusCode: 500 };
  }
};
