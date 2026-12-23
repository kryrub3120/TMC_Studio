## Summary

<!-- What changes and why. Link the launch checklist item if there is one. -->

## Checklist

- [ ] Bug fix comes with a test that fails without the fix
- [ ] Green: `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm lint`, `pnpm build`
- [ ] E2E (`pnpm e2e`) run for changes in the editor, saving, auth or billing
- [ ] Migration: file in `supabase/migrations`, `pnpm test:db` green, applied with `supabase db push` (never by hand)
- [ ] New texts in `packages/ui/src/locales/{en,pl,es}.ts`
- [ ] UI changes: screenshots from computer, phone, iPad (portrait and landscape) and print mode (`W`)
- [ ] UI changes: pitch stays fully visible, touch targets ≥ 44 px, keyboard shortcuts still work, no lost features
- [ ] Interaction changes: mouse, trackpad, touch, stylus and phone considered; table in `docs/EDITOR_RULES.md` updated
- [ ] Checked against `docs/EDITOR_RULES.md` and `docs/agents/LESSONS.md`; new mistake added to LESSONS
- [ ] What was NOT verified (e.g. physical iPad) is written in the summary
- [ ] Impact on existing user data described (none / migration / cleanup)
- [ ] `CHANGELOG.md` updated when this goes into a release
