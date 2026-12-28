# TMC Studio - Documentation Index

Ten katalog zawiera aktywne dokumenty potrzebne do prowadzenia prac nad produktem. Historyczne PR-y, stare plany, checklisty, audyty i snapshoty sa w `docs/archive/` oraz `tasks/archive/`.

---

## Source of Truth

Czytaj w tej kolejnosci:

0. `docs/HANDOFF.md` - biezacy stan, decyzje i otwarte sprawy (jedyne aktualne zrodlo stanu).
1. `docs/CURRENT_SPRINT_PLAN.md` - krotki wskaznik aktualnego sprintu i ostatnie decyzje.
2. `tasks/NEXT_TASK.md` - najblizsze zadanie wykonawcze.
3. `docs/FEATURE_SPEC.md` - aktualne zachowanie funkcji, w tym presety boiska.
4. `docs/AUTH_FLOW.md` - mechanizm logowania Google OAuth (same-tab redirect + PKCE).
5. `docs/WEB_LAUNCH_CHECKLIST.md` - checklista web launchu (routing, env, pre-launch verification).
6. `docs/SYSTEM_ARCHITECTURE.md` - architektura i granice warstw.
7. `docs/ENTITLEMENTS.md` - plany, limity, gating.
8. `docs/SITE_ARCHITECTURE.md`, `docs/WEBSITE_LAUNCH_PLAN.md`, `docs/STRIPE_TAX_SETUP.md`, `docs/BILLING_SYNC_RUNBOOK.md` - marketing, legal, billing.
9. `docs/ERROR_MONITORING.md` - konfiguracja raportowania bledow produkcyjnych.
10. `docs/AUDYT_KOMPLEKSOWY_2026-06-18.md` - historyczny snapshot audytu; aktualne decyzje sa w dokumentach powyzej.

Jesli dokument w archiwum mowi cos sprzecznego z powyzszymi plikami, wygrywa aktualny source of truth.

---

## Active Planning

| Dokument | Rola |
|---|---|
| `AUDYT_KOMPLEKSOWY_2026-06-18.md` | Historyczny snapshot audytu i pierwotnego planu launchu |
| `CURRENT_SPRINT_PLAN.md` | Aktualny sprint i kolejnosc prac |
| `tasks/NEXT_TASK.md` | Najblizsze zadanie operacyjne |
| `AUTH_FLOW.md` | Mechanizm logowania Google OAuth (same-tab redirect + PKCE) |
| `WEB_LAUNCH_CHECKLIST.md` | Checklista web launchu: routing, env, pre-launch verification |
| `FEATURE_SPEC.md` | Kanoniczna specyfikacja zachowania produktu; aktywne boiska: full / half / penalty-area |
| `ANALYTICS_AND_QA_GATE.md` | Pomocniczy gate analityki i QA |

---

## Strony treści

Rondopedia, Throwinpedia i sklep Tactics Made Clear: trzy witryny w tym monorepo, wspólny backend TMC.

| Dokument | Rola |
|---|---|
| [CONTENT_SITES.md](./CONTENT_SITES.md) | Dwie witryny treści: domeny, marki, wspólny `packages/site-kit`, publikowanie stron, konfiguracja Netlify |
| [content-sites/WORKFLOWS.md](./content-sites/WORKFLOWS.md) | **Jak działa całość**: konto i logowanie, biblioteka, plany, „Otwórz w TMC Studio”, płatności Stripe, e-maile, konto, konfiguracja produkcji |
| [content-sites/IMPLEMENTATION_PLAN.md](./content-sites/IMPLEMENTATION_PLAN.md) | Plan wdrożenia Rondopedii, Throwinpedii i tacticsmadeclear.store (baza, RLS, import, adresy, płatności) |
| [content-sites/TASKS.md](./content-sites/TASKS.md) | Kolejność zadań C0–C10 z właścicielami i kryteriami odbioru |
| [content-sites/C8-2-QA.md](./content-sites/C8-2-QA.md) | Kontrola jakości przed startem stron |
| [content-sites/README-auth.md](./content-sites/README-auth.md) | Logowanie i konfiguracja konta |
| [content-sites/emails/SEQUENCES.md](./content-sites/emails/SEQUENCES.md) | Plan sekwencji e-mailowych |
| [content-sites/emails/README.md](./content-sites/emails/README.md) | Szablony e-maili 2–6, zmienne, wysyłka przez Postmark |
| [EMAIL_DELIVERY_AND_TEMPLATES.md](./EMAIL_DELIVERY_AND_TEMPLATES.md) | Dostarczanie e-maili: Supabase Auth, Postmark, szablony w repo, funkcje wysyłające |

Uruchomienie, build i miejsce na teksty każdej witryny:
[apps/rondo/README.md](../apps/rondo/README.md), [apps/auty/README.md](../apps/auty/README.md),
[apps/store/README.md](../apps/store/README.md).

---

## Agent System

| Dokument | Rola |
|---|---|
| `../AGENTS.md` | **Start**: wartości produktu, flow zmian i PR, podział pracy |
| `agents/LESSONS.md` | Błędy, których nie powtarzamy |
| `agents/CI.md` | Jak działa CI: wymagane checki, joby, PR z samymi dokumentami, cache, koszty po zmianie na prywatne repo |
| `EDITOR_RULES.md` | Uzgodnione decyzje o edytorze i widokach |
| `agents/COORDINATOR.md` | Rola koordynatora projektu (Claude, Codex lub inny model): zasady, agenci, pułapki |
| `HANDOFF.md` | **Bieżący stan** i zasady pracy na zmianę (konta Claude, Codex) |
| `agents/STATE.md`, `../TASKS.md` | Fakty o usługach i zaległości |
| `agents/HANDOFF_PROMPT.md` | Teksty do wklejenia przy zmianie konta lub modelu |
| `agents/REMOTE_DISPATCH.md` | Odpalanie Codexa i DeepSeeka (Mac, GitHub Actions) |
| `AGENT_ORCHESTRATION.md` | Jak uzywac `Delivery` i `MasterAutopilot` |
| `.github/copilot-instructions.md` | Zasady techniczne i workflow |
| `.github/agents/` | Definicje agentow |
| `.github/skills/` | Skille uzywane przez MasterAutopilot |
| `.github/skills/tmc-growth/` | Kontrolowany workflow SEO, contentu i analityki wzrostu |
| `docs/GROWTH_ENGINE.md` | Aktualny klaster growth, lejek, eksperyment i bramka publikacji |

---

## Product And Architecture

| Dokument | Rola |
|---|---|
| `PRODUCT_PHILOSOPHY.md` | Filozofia produktu |
| `FEATURE_SPEC.md` | Spec funkcjonalna |
| `ARCHITECTURE_OVERVIEW.md` | Ogolny obraz architektury |
| `SYSTEM_ARCHITECTURE.md` | Infrastruktura, backend, deployment |
| `DATA_MODEL.md` | Model danych |
| `VERSIONING.md` | Polityka wersjonowania |
| `ENTITLEMENTS.md` | Uprawnienia, plany, gating |

---

## Website, Legal, Billing

| Dokument | Rola |
|---|---|
| `SITE_ARCHITECTURE.md` | Mapa stron i zgodnosc UE |
| `WEBSITE_LAUNCH_PLAN.md` | Pozycjonowanie i blueprint strony |
| `STRIPE_TAX_SETUP.md` | Stripe Tax / VAT |
| `BILLING_SYNC_RUNBOOK.md` | Diagnoza i bezpieczna naprawa rozjazdow Stripe Live -> Supabase entitlements |
| `ERROR_MONITORING.md` | Sentry error monitoring i zmienne produkcyjne |
| `EU_COMPLIANCE_CHECKLIST.md` | Checklist compliance |
| `SEO_PERFORMANCE_NOTES.md` | Notatki SEO/performance |

---

## Engineering Rules

| Dokument | Rola |
|---|---|
| `IMPLEMENTATION_CONTRACTS.md` | Kontrakty implementacyjne |
| `DB_CONVENTIONS.md` | Reguly DB/Supabase |
| `DESIGN_SYSTEM.md` | Reguly UI i design systemu |
| `BRAND_ASSETS.md` | Logo, favicon, OG, social |
| `COMMANDS_MAP.md` | Mapa komend |
| `DRAG_DROP_PATTERN.md` | Wzorce drag/drop canvasu |
| `UX_PATTERNS.md` | Wzorce UX |

---

## Archive

Archiwum jest zachowane jako evidence i historia, ale nie jest aktywnym planem pracy.

| Folder | Zawartosc |
|---|---|
| `archive/planning/` | Stare plany, checklisty, beta docs |
| `archive/pr/` | Historyczne dokumenty PR |
| `archive/audits/` | Audyty i analizy |
| `archive/status/` | Statusy zakonczonych prac |
| `archive/features/` | Stare dokumenty funkcji |
| `archive/modules/` | Plany i statusy modulow |
| `archive/strategy/` | Roadmapy i strategie historyczne |
| `archive/inventory/` | Snapshoty inwentaryzacji |
| `tasks/archive/` | Historyczne taski |
