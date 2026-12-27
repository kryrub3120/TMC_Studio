# Teksty do wklejenia przy zmianie konta lub modelu

Stan i zasady są w [`../HANDOFF.md`](../HANDOFF.md). Tu są tylko krótkie teksty, które wkleja Krystian.

## Claude, drugie konto — instrukcja projektu (wkleić raz, w ustawieniach projektu)

```text
Projekt Tactics Made Clear, repo kryrub3120/tmc_studio. Pracuję na zmianę na dwóch kontach Claude i w Codexie,
więc wspólna pamięć to GitHub, nie ten czat.
Na start każdej pracy: pobierz main, przeczytaj docs/HANDOFF.md i otwarte PR-y. Trzymaj się zasad z §2
(zajmij temat szkicem PR, wypychaj często, nie dubluj cudzej pracy).
Gdy napiszę „przejmij koordynację”, prowadzisz projekt: odpisz po polsku, krótko, co jest do scalenia,
co w toku, co robisz dalej i czego potrzebujesz ode mnie.
Nie masz moich wcześniejszych czatów, pamięci projektu ani dokumentów z claude.ai z drugiego konta: stan, makiety
i kolejka są w repo. Sprawy, których nie ma w publicznym repo, wkleję Ci z osobnego pliku.
Przed końcem pracy zapisz stan na GitHubie.
```

Potem przy każdym przełączeniu wystarczy napisać: **przejmij koordynację**.

## Nowy agent albo nowy wątek w tym samym projekcie

```text
Przejmij koordynację TMC Studio. Zacznij od git fetch, otwartych PR-ów i docs/HANDOFF.md z main, potem przeczytaj
pliki z /mnt/project-files/przekazanie/ (najpierw START.md). Odpisz mi po polsku, krótko: co do scalenia,
co w toku, co robisz teraz i czego potrzebujesz ode mnie.
```

## Codex (CLI, aplikacja albo chatgpt.com/codex na tym repo)

```text
Przejmij koordynację: zrób to, co każe docs/HANDOFF.md (najpierw git fetch i otwarte PR-y).
```

Pojedyncze zadanie zamiast koordynacji: `Weź z docs/HANDOFF.md temat „…”, trzymaj się zasad z §2.`
Codex na Macu nie commituje z sandboxa (`REMOTE_DISPATCH.md`), więc po pracy trzeba wypchnąć ją przez
`scripts/agents/dispatch.sh push`.

## Przed zmianą konta (gdy zostało jeszcze trochę limitu)

```text
Kończy mi się limit. Wypchnij wszystko, także niedokończone, i zaktualizuj stan według docs/HANDOFF.md §2.
```
