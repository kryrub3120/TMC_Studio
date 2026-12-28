# Stan projektu: jak aktualizować

Jedna kartka A4: co jest na stronie, co Krystian potwierdził, co w naprawie, czego brak.
**Aktualny link (od 28.12.2026, 11:17):** https://claude.ai/artifact/BBGV8rpXu2UHJh9XsRdHzT (konto B, „INTEGRATOR
TMC 2”; działa na koncie, które go utworzyło, albo po udostępnieniu; bez linku otwórz `strona/index.html`
w przeglądarce).
Nieaktualizowany: https://claude.ai/artifact/KCUMu13iEsz6qmMWsA9Jy2 (konto A, stan z rana 28.12).

1. Zmień tylko `strona/dane.js`: stan punktu (ok / test / trwa / brak), `data`, `zmiana`, trzy listy na dole.
   Procent liczy się sam. `ok` tylko wtedy, gdy Krystian napisał, że działa.
2. `node docs/projekt/stan-projektu/pdf.js` robi PDF i sprawdza, czy to nadal jedna kartka (PDF-u nie commituj).
3. Wgraj sam `dane.js` pod ten sam link.

**Po każdym scaleniu i po każdym wyniku testu agent aktualizuje stronę i ZAWSZE pokazuje Krystianowi link z krótkim
podsumowaniem** (co weszło, ile procent, co testować). Zmienioną `dane.js` wrzuć też do repo (mały PR `docs:`).

Link powyżej działa tylko na koncie, które go utworzyło. Na nowym koncie opublikuj przy starcie `strona/index.html`
i `strona/dane.js` pod własnym, prywatnym linkiem, wpisz go tutaj i dalej używaj tego jednego.
