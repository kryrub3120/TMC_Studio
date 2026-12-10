# @tmc/content

Shared types for the content libraries (Rondopedia, Throwinpedia). Sheet parsers and Supabase
queries land here in C3-1 (`docs/content-sites/TASKS.md`).

## Regenerating `src/db.types.ts`

After every migration in `supabase/migrations`, once it is on production:

```bash
npx supabase@latest gen types typescript --project-id pgacjczecyfnwsaadyvj --schema public > packages/content/src/db.types.ts
```

(or the Supabase MCP tool `generate_typescript_types`), then put the three-line header back and
run `pnpm --filter @tmc/content test` — it fails if a table or a CHECK list is out of step with
the migration.
