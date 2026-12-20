# DS-21 — audyt spójności opisów PL / EN / ES (2026-12-20)

Zakres (tylko odczyt): `apps/store/src`, `apps/rondo/src`, `apps/auty/src`, `packages/site-kit/src`.
Bez edycji aplikacji, bez dostępu do produkcji i sekretów.

## Wynik

**Brak potwierdzonych rozbieżności** w opisach planu Free, limitów planów, okresu próbnego i zawartości Passa między PL, EN i ES.

## Sprawdzone punkty (zgodne w trzech językach)

- **Free / darmowe konto:** `apps/store/src/faq-copy.ts:27-30,133-136,239-242`; `apps/store/src/site.ts:321,343,365`; `apps/store/src/site.ts:159,169,179`; `apps/rondo/src/site.ts:94-99,276-281,458-463`; `apps/rondo/src/faq-copy.ts:17-20,143-146,269-272`; `apps/auty/src/site.ts:94-98,276-280,458-462`; `apps/auty/src/faq-copy.ts:17-20,143-146,269-272`; `packages/site-kit/src/plan-copy.ts:49,56,63`; `packages/site-kit/src/account-copy.ts:10,21,32`.
- **Limity planów (3 plany na bibliotekę; TMC Studio Free do 3 projektów):** `packages/site-kit/src/plan-copy.ts:10-11,21-22,32-33`; `packages/site-kit/src/components/TrainingPlanPage.tsx:227-228,308-309`; `apps/store/src/faq-copy.ts:29,135,241`; `apps/rondo/src/faq-copy.ts:63,189,315`; `apps/auty/src/faq-copy.ts:58,184,310`; `apps/rondo/src/site.ts:97,279,461`; `apps/auty/src/site.ts:96,278,460`; `apps/rondo/src/site.ts:610-613,650-653,690-693`; `apps/auty/src/site.ts:609-612,650-653,691-694`.
- **Okres próbny (7 dni, przypomnienie 3 dni przed pierwszą płatnością, raz na osobę i produkt):** `apps/store/src/faq-copy.ts:52-55,158-161,264-267`; `apps/store/src/site.ts:327,331,349,353,371,375`; `apps/rondo/src/site.ts:111,133,137,152-154,293,315,319,334-336,475,497,501,516-518`; `apps/auty/src/site.ts:110,132,136,151-153,292,314,318,333-335,474,496,500,515-517`; `apps/rondo/src/faq-copy.ts:81-84,207-210,333-336`; `apps/auty/src/faq-copy.ts:81-84,207-210,333-336`; `packages/site-kit/src/components/PricingPage.tsx:78-81`.
- **Zawartość Passa (obie biblioteki Premium + TMC Studio Pro):** `apps/store/src/faq-copy.ts:42-45,148-151,254-257`; `apps/store/src/site.ts:158,168,178,324,346,368`; `apps/store/src/StorePass.tsx:8,19`; `apps/rondo/src/site.ts:124-133,306-315,488-497`; `apps/rondo/src/faq-copy.ts:101-104,227-230,353-356`; `apps/auty/src/site.ts:123-132,305-314,487-496`; `apps/auty/src/faq-copy.ts:101-104,227-230,353-356`.

Nie zgłaszam różnic wyłącznie stylistycznych ani pominięć bez sprzeczności faktycznej.
