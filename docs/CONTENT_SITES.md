# Content sites: Rondopedia, Throwinpedia and Defensopedia

Three separate brands with their own domain, SEO and promotion, built from this monorepo and sharing the TMC backend.

| App | Domain | Netlify base directory | Accent |
| --- | --- | --- | --- |
| `apps/rondo` (`@tmc/rondo`) | rondopedia.com | `apps/rondo` | orange `#FF6B2C`, text `#C2410C`, dark `#FF8A57` |
| `apps/auty` (`@tmc/auty`) | throwinpedia.com | `apps/auty` | cobalt `#2B5BFF`, dark `#8FA8FF` |
| `apps/defenso` (`@tmc/defenso`) | defensopedia.com | `apps/defenso` | violet `#7A3FF2`, text `#5A22C7`, dark `#B99AFF` |

## Library registry

`packages/site-kit/src/libraries.ts` lists the libraries. `published: false` keeps a library out of the family links on
the live sites. Its own site still works, so it can be built and checked before launch.

### Launching Defensopedia

1. Merge the pull request: the migration `20261222090000_add_defence_library.sql` is applied by `Deploy DB migrations`.
   Run the Supabase security advisor afterwards.
2. Run `Content import` for `content/samples/defensopedia-przyklady.csv`, first as a report, then with `apply`.
3. Create the Netlify site with base directory `apps/defenso` and the same `VITE_SUPABASE_*` variables as the other
   sites, then add the domain `defensopedia.com`.
4. Add `https://defensopedia.com/auth/callback` to the Supabase redirect URLs.
5. Add the build hook as the GitHub secret `NETLIFY_BUILD_HOOK_DEFENSO`.
6. Verify `published: true` in `libraries.ts` and check the production smoke, Premium guard and Lighthouse results.

### Standalone Defensopedia Premium

Keep the Pass active. Standalone access covers only defence drills and collections.
Stripe Sandbox product `prod_VqyKVhI9qsuARv` mirrors the other libraries at PLN 19/190,
EUR 4.99/49 and USD 4.99/49 (monthly/yearly).

The sale is closed by one switch, `DEFENCE_SALE_OPEN` in `packages/site-kit/src/defenceSale.ts`. While it is `false`,
the buttons say "Coming soon" and `create-checkout` refuses a live purchase. The database part
(`20261222100000_defence_premium.sql`) and the webhook are already in place.

To open the sale, all with the owner's approval:

1. Publish Premium defence drills.
2. In Stripe, copy the Sandbox product to Live ("Copy to live mode").
3. In one pull request: register both Live price IDs in `CONTENT_PRICE_DETAILS_LIVE`
   (`netlify/functions/_contentStripeConfig.ts`) and set `DEFENCE_SALE_OPEN = true`. Merging redeploys the Studio
   functions, the store and the three libraries.
4. Setting the switch back to `false` hides new purchases without revoking existing access.
5. Check the three languages, the starter collection and the dedicated book confirmation link.
   The book page collects interest only.

## How it is built

- `packages/site-kit` (`@tmc/site-kit`) holds everything shared: layout, Tailwind preset on the TMC design tokens
  (`packages/ui/src/theme/tokens.css`), routing (`/` English, `/pl/`, `/es/`), hreflang, and the build-time prerender
  (`@tmc/site-kit/prerender`) that writes static HTML per language, `404.html`, `sitemap.xml` and `robots.txt`.
- Each app only provides `src/site.ts` (name, wordmark split, domain, copy in EN/PL/ES), the `--color-accent*`
  variables in `src/index.css`, `public/favicon.svg` + `public/logo-mark.svg` (brand v2, see `brand/README.md`) and its
  `netlify.toml`.
- Site copy lives in each app's `site.ts`, not in `packages/ui/src/locales`: those locales belong to the TMC Studio editor.
- Every diagram block links to TMC Studio with `tmcStudioUrl()` (UTM `utm_source=<domain>`, `utm_campaign=drawn_in_tmc`).
- Contact address: `support@tacticsmadeclear.store` (central mailbox, no mail on the new domains).

## Publishing pages and redirects

In an app's `src/entry-server.tsx`, export `pageTranslations` as a list of `PageTranslations`. Each
item represents one page and contains only its published translations, with each language's route,
title, description, rendered content and optional `lastModified` from the source record. The
prerenderer uses these records for the HTML, canonical URL, hreflang and sitemap. The home pages
are built automatically. Routes in the shared map become discoverable once an app registers content
for them. Technical pages get `noindex` and stay out of the sitemap.

For published drill pages, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the build
environment to generate localized 301 redirects from `drill_slug_aliases`. A redirect is generated
only when the target translation is present in the build. With both variables absent the local
build works without Supabase.

## Commands

```bash
pnpm --filter @tmc/rondo dev      # local dev server
pnpm turbo run build --filter=@tmc/rondo
pnpm --filter @tmc/site-kit test
```

## Component preview

Build the kit with `pnpm --filter @tmc/site-kit build`, start the site with
`pnpm --filter @tmc/rondo dev` or `pnpm --filter @tmc/auty dev`, and open `/_kit`, `/pl/_kit`
or `/es/_kit`. The preview uses local sample data. The account checkbox switches the header
between guest and signed-in states. The saved cards and filters are interactive without a backend.
The preview is available only in the Vite development server.

## Netlify setup (once per site)

1. Netlify → Add new site → Import from GitHub → `kryrub3120/TMC_Studio`.
2. Base directory: `apps/rondo` (or `apps/auty`); leave Package directory and Build command empty. Build command and
   publish directory come from the app's `netlify.toml`. The import wizard sets Package directory instead of Base
   directory, which breaks the `cd ../..` in the build command: fix it in Build settings after the project is created.
   Live projects (2026-12-10): `rondopedia` and `throwinpedia` in Netlify.
3. Domain management → add `rondopedia.com` (or `throwinpedia.com`); the domains are already in this Netlify account,
   so DNS and the free SSL certificate are set up automatically. Keep `www` redirecting to the apex domain.
4. No environment variables are needed until the sites read data from Supabase.
