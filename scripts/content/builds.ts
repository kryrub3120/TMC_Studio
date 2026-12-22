import type { Library } from '@tmc/content';

export const BUILD_HOOKS = {
  rondo: 'NETLIFY_BUILD_HOOK_RONDO',
  throwin: 'NETLIFY_BUILD_HOOK_AUTY',
  defence: 'NETLIFY_BUILD_HOOK_DEFENSO',
} as const satisfies Record<Library, string>;

/** Rebuilds one content site. Returns false when its hook is not configured, throws when Netlify refuses. */
export async function triggerBuild(name: (typeof BUILD_HOOKS)[Library]): Promise<boolean> {
  const hook = process.env[name];
  if (!hook) return false;
  const url = new URL(hook);
  if (url.origin !== 'https://api.netlify.com' || !url.pathname.startsWith('/build_hooks/')) {
    throw new Error(`${name}: niepoprawny adres.`);
  }
  const response = await fetch(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}.`);
  return true;
}
