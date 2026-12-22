#!/usr/bin/env node
/**
 * Lighthouse gate for the four content home pages (SEO and accessibility).
 *
 * Builds nothing: it serves the already built `dist/` of each app, runs
 * Lighthouse against the home page in every language and fails when a score
 * drops below the threshold. Run `pnpm build` first.
 *
 * Usage:
 *   node scripts/check-lighthouse.mjs                 # all four sites, en/pl/es
 *   node scripts/check-lighthouse.mjs --only=rondo    # one site
 *   node scripts/check-lighthouse.mjs --threshold=95  # override the gate
 *   node scripts/check-lighthouse.mjs --base-url=https://rondopedia.com,https://throwinpedia.com,https://defensopedia.com,https://tacticsmadeclear.store
 *
 * With `--base-url` the gate audits deployed sites instead of the local
 * `dist/`, so the same thresholds run against production. Pass one origin to
 * audit every selected site on it, or one origin per site in `SITES` order.
 *
 * Lighthouse and `serve` are fetched with `npx` on first use, so the repo does
 * not carry them as dependencies. Chrome must be installed.
 */
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));

export const SITES = [
  { id: 'rondo', app: 'apps/rondo', domain: 'rondopedia.com' },
  { id: 'auty', app: 'apps/auty', domain: 'throwinpedia.com' },
  { id: 'defenso', app: 'apps/defenso', domain: 'defensopedia.com' },
  { id: 'store', app: 'apps/store', domain: 'tacticsmadeclear.store' },
];

export const LANGUAGES = ['en', 'pl', 'es'];
export const CATEGORIES = ['seo', 'accessibility'];

/** Home page path of one language: English lives at the root. */
export function homePath(language) {
  return language === 'en' ? '/' : `/${language}/`;
}

/**
 * Turns one Lighthouse report into the scores the gate cares about. A missing
 * category counts as 0, so a broken run can never pass silently.
 */
export function scoresOf(report) {
  return Object.fromEntries(CATEGORIES.map((category) => [
    category, Math.round((report.categories?.[category]?.score ?? 0) * 100),
  ]));
}

/** Categories that fell below the threshold, in the order of `CATEGORIES`. */
export function belowThreshold(scores, threshold) {
  return CATEGORIES.filter((category) => scores[category] < threshold);
}

/** One line per checked page, plus the list of failures for the exit code. */
export function summarize(results, threshold) {
  const lines = results.map(({ domain, path, scores }) => {
    const below = belowThreshold(scores, threshold);
    const line = `${domain}${path}`.padEnd(34) + CATEGORIES.map((category) => `${category}=${scores[category]}`).join(' ');
    return { line, below, failed: below.length > 0 };
  });
  return {
    lines,
    failures: lines.filter((line) => line.failed)
      .map((line) => `${line.line}  (below ${threshold}: ${line.below.join(', ')})`),
  };
}

function argument(name, fallback, argv = process.argv) {
  const prefix = `--${name}=`;
  const found = argv.find((value) => value.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

/**
 * Origins from `--base-url`: one origin for every selected site, or one per
 * site in `SITES` order. Trailing slashes are dropped so paths join cleanly.
 */
export function baseUrls(value, sites) {
  if (value === undefined) return null;
  const origins = value.split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean);
  if (origins.length === 0) throw new Error('--base-url needs at least one origin.');
  if (origins.length === 1) return sites.map(() => origins[0]);
  if (origins.length !== sites.length) {
    throw new Error(`--base-url expects 1 or ${sites.length} origins, got ${origins.length}.`);
  }
  return origins;
}

/** Asks the OS for a free port so parallel runs do not collide. */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', ...options });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`))));
  });
}

async function waitForServer(url, attempts = 60) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Server at ${url} did not answer.`);
}

async function lighthouse(url, outputPath) {
  await run('npx', [
    '--yes', 'lighthouse@12', url,
    `--only-categories=${CATEGORIES.join(',')}`,
    '--chrome-flags=--headless=new --no-sandbox',
    '--output=json',
    `--output-path=${outputPath}`,
    '--quiet',
  ], { cwd: repo });
  return JSON.parse(await readFile(outputPath, 'utf8'));
}

/** Runs the gate and returns the process exit code. */
export async function main(argv = process.argv.slice(2)) {
  const threshold = Number(argument('threshold', '95', argv));
  const only = argument('only', undefined, argv);
  const sites = only ? SITES.filter((site) => site.id === only) : SITES;
  if (sites.length === 0) {
    console.error(`Unknown site "${only}". Use one of: ${SITES.map((site) => site.id).join(', ')}.`);
    return 2;
  }

  let origins;
  try {
    origins = baseUrls(argument('base-url', undefined, argv), sites);
  } catch (error) {
    console.error(error.message);
    return 2;
  }

  const work = await mkdtemp(join(tmpdir(), 'tmc-lighthouse-'));
  const results = [];
  const servers = [];

  try {
    for (const [index, site] of sites.entries()) {
      let origin = origins?.[index];
      if (!origin) {
        const port = await freePort();
        const server = spawn('npx', ['--yes', 'serve', join(repo, site.app, 'dist'), '-l', String(port), '--no-clipboard'], {
          cwd: repo, stdio: 'ignore',
        });
        servers.push(server);
        origin = `http://127.0.0.1:${port}`;
        await waitForServer(`${origin}/`);
      }

      for (const language of LANGUAGES) {
        const path = homePath(language);
        const report = await lighthouse(`${origin}${path}`, join(work, `${site.id}-${language}.json`));
        results.push({ domain: site.domain, path, scores: scoresOf(report) });
      }
    }
  } finally {
    for (const server of servers) server.kill('SIGTERM');
    await rm(work, { recursive: true, force: true });
  }

  const { lines, failures } = summarize(results, threshold);
  for (const line of lines) console.log(`${line.failed ? 'FAIL' : 'ok  '} ${line.line}`);

  if (failures.length > 0) {
    console.error(`\nLighthouse gate failed (threshold ${threshold}):\n${failures.map((line) => `  ${line}`).join('\n')}`);
    return 1;
  }
  console.log(`\nLighthouse gate passed: ${CATEGORIES.join(' and ')} >= ${threshold} on every home page.`);
  return 0;
}

// Only run when executed directly, so the unit tests can import the helpers.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(await main());
}
