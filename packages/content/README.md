# @tmc/content

Shared types and spreadsheet parsers for Rondopedia and Throwinpedia.

## Parsing sheet rows

Create a lookup with `createDictionaryLookup(terms)` using the `dictionary_terms` rows.
Call `parseDrillRow(cellsByHeader, library, lookup, rowNumber)` for each CSV data row.
Use the original Polish headers and the 1-based source row number, including the header row.
The result is `parsed`, `skipped` for invalid IDs, or `error` for invalid fields.
Each result includes the source row number and any warnings. Unknown optional goal labels
become tags, and comma-separated prose lists produce a warning.

The parsed data contains slug candidates, localized text, library details, and the diagram
reference. Keep existing published slugs and resolve diagram references in the importer.

## Regenerating `src/db.types.ts`

After every migration in `supabase/migrations`, once it is on production:

```bash
npx supabase@latest gen types typescript --project-id pgacjczecyfnwsaadyvj --schema public > packages/content/src/db.types.ts
```

(or the Supabase MCP tool `generate_typescript_types`), then put the three-line header back and
run `pnpm --filter @tmc/content test` — it fails if a table or a CHECK list is out of step with
the migration.
