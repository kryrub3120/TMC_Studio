# Stan projektu: jak aktualizować

Jedna kartka A4: co jest na stronie, co Krystian potwierdził, co w naprawie, czego brak.
Stały link: https://claude.ai/artifact/BBGV8rpXu2UHJh9XsRdHzT (działa na koncie, które go utworzyło, albo po udostępnieniu;
bez linku otwórz `strona/index.html` w przeglądarce).

1. Zmień tylko `strona/dane.js`: stan punktu (ok / test / trwa / brak), `data`, `zmiana`, trzy listy na dole.
   Procent liczy się sam. `ok` tylko wtedy, gdy Krystian napisał, że działa.
2. `node docs/projekt/stan-projektu/pdf.js` robi PDF i sprawdza, czy to nadal jedna kartka (PDF-u nie commituj).
3. Wgraj sam `dane.js` pod ten sam link.

Aktualizuje koordynator po każdym scaleniu i po każdym teście. W PR-ach i przy „Scalono, zweryfikuj to” podawaj link.
