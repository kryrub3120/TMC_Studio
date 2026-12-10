# Content sites: Rondopedia and Throwinpedia

Two separate brands with their own domain, SEO and promotion, built from this monorepo and sharing the TMC backend.

| App | Domain | Netlify base directory | Accent |
| --- | --- | --- | --- |
| `apps/rondo` (`@tmc/rondo`) | rondopedia.com | `apps/rondo` | amber `#E8930C` / dark `#F5A524` |
| `apps/auty` (`@tmc/auty`) | throwinpedia.com | `apps/auty` | blue `#2563EB` / dark `#3B82F6` |

## How it is built

- `packages/site-kit` (`@tmc/site-kit`) holds everything shared: layout, Tailwind preset on the TMC design tokens
  (`packages/ui/src/theme/tokens.css`), routing (`/` English, `/pl/`, `/es/`), hreflang, and the build-time prerender
  (`@tmc/site-kit/prerender`) that writes static HTML per language, `404.html`, `sitemap.xml` and `robots.txt`.
- Each app only provides `src/site.ts` (name, domain, copy in EN/PL/ES), an accent colour in `src/index.css`,
  `public/favicon.svg` and its `netlify.toml`.
- Site copy lives in each app's `site.ts`, not in `packages/ui/src/locales`: those locales belong to the TMC Studio editor.
- Every diagram block links to TMC Studio with `tmcStudioUrl()` (UTM `utm_source=<domain>`, `utm_campaign=drawn_in_tmc`).
- Contact address: `support@tacticsmadeclear.store` (central mailbox, no mail on the new domains).

## Commands

```bash
pnpm --filter @tmc/rondo dev      # local dev server
pnpm turbo run build --filter=@tmc/rondo
pnpm --filter @tmc/site-kit test
```

## Netlify setup (once per site)

1. Netlify → Add new site → Import from GitHub → `kryrub3120/TMC_Studio`.
2. Base directory: `apps/rondo` (or `apps/auty`). Build command and publish directory come from the app's `netlify.toml`.
3. Domain management → add `rondopedia.com` (or `throwinpedia.com`); the domains are already in this Netlify account,
   so DNS and the free SSL certificate are set up automatically. Keep `www` redirecting to the apex domain.
4. No environment variables are needed until the sites read data from Supabase.
