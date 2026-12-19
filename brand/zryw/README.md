# Zryw + Razem — znaki A2

Zatwierdzone symbole z rewizji [`ada913e`](https://github.com/kryrub3120/TMC_Studio/tree/ada913e33b9d9436c13a8126b72a9469d3860382/scripts/design)
(PR #124, wariant `brand=6`), przygotowane jako pliki źródłowe. **Nic nie jest
podłączone do aplikacji.** To zadanie A2 z [`docs/IDENTITY_ROLLOUT.md`](../../docs/IDENTITY_ROLLOUT.md);
podłączenie do nagłówków, stopek i favicon należy do R1, T1 i S1.

## Pliki

| Plik | Zawartość |
| --- | --- |
| `marks/<produkt>.svg` | Plik kanoniczny — dosłowny wynik `symbol(i)` z `ada913e`, bajtowo |
| `marks/<produkt>-on-dark.svg` | Ten sam kształt na tło `#101D26`, z `<title>` |
| `marks/<produkt>-on-light.svg` | Ten sam kształt na tło `#FCFCF9`, z `<title>` |
| `favicons/<produkt>.svg` | Znak na kwadracie `#101D26`, 32×32, `rx=6` |
| `build.mjs` | Generator plików (bez zależności) |
| `check.mjs` | Weryfikacja kształtu, kontrastu i czytelności (wymaga Playwright) |

Produkty: `tmc-studio`, `rondopedia`, `throwinpedia`.

```sh
node brand/zryw/build.mjs   # zapisuje 9 znaków i 3 favicony
node brand/zryw/check.mjs   # raport + zrzuty w test-results/design/zryw/
```

`check.mjs` pobiera wzorzec bezpośrednio z `ada913e` przez `git show`, więc
porównanie nie zależy od plików w repo. Katalog `test-results/` jest ignorowany
przez git.

## Geometria

Kształty są przeniesione 1:1: ten sam `viewBox="0 0 100 100"`, te same ścieżki,
grubości kreski i zaokrąglenia. Zmieniają się wyłącznie kolory wariantu oraz
metadane dostępności: plik kanoniczny zachowuje `aria-label` z `symbol(i)`,
a warianty `-on-dark` / `-on-light` mają `<title>` (decyzja 3).

Weryfikacja: różnica maski alfa względem `symbol(i)` z `ada913e` wynosi **0 px
na 1 000 000** dla wszystkich trzech znaków, a plik kanoniczny jest **bajtowo
identyczny** z wynikiem `symbol(i)`.

## Decyzje

Decyzje Claude'a z 18.12.2026, na podstawie raportu A2
([`thoughts/2026-12-18/1449_vscode_identity-a2-marks.md`](../../thoughts/2026-12-18/1449_vscode_identity-a2-marks.md)).

### 1. Studio na jasnym tle — przyjęte `#3F7B0A` i `#1F7A72`

Przyjmujemy wyprowadzone `#3F7B0A` (korpus) i `#1F7A72` (noga), oznaczone jako
**„wyprowadzone, A2, 18.12”**. Używać **tylko tam, gdzie znak Studio stoi na
jasnym tle**. Strony Studio są ciemne, więc domyślny jest wariant na `#101D26`
(`marks/tmc-studio-on-dark.svg`).

Kontrast: `#3F7B0A` 5,05:1 i `#1F7A72` 5,00:1 na papierze `#FCFCF9`.

### 2. Zamiana ink ↔ papier w wariancie na przeciwnym tle — przyjęta

Geometria bez zmian. Warianty `-on-dark` i `-on-light` różnią się od pliku
kanonicznego wyłącznie rolą `neutral` (atrament ↔ papier) i przyciemnieniem
akcentu tam, gdzie nie przechodzi progu 3:1. Plik kanoniczny
`marks/<produkt>.svg` zostaje **bajtowo zgodny z `symbol(i)` z `ada913e`** —
nie jest plikiem do osadzania, tylko zamrożonym wzorcem do porównań.

### 3. `<title>` zamiast `aria-label` — przyjęte

Warianty do osadzania mają `<title>` zamiast `aria-label`, bo `aria-label` na
`<svg>` ginie przy osadzeniu przez `<img>`. Gdy znak stoi obok tekstowej nazwy
marki, aplikacja osadza go z `alt=""` (dekoracja), żeby czytnik nie czytał
nazwy dwa razy.

## Kolory

Role w znaku: `accent` (element główny), `second` (element drugorzędny),
`neutral` (części rysowane atramentem w Rondopedii i Throwinpedii).

| Znak | Na ciemnym `#101D26` | Na jasnym `#FCFCF9` |
| --- | --- | --- |
| TMC Studio | `#ACFA68` + `#62D5CB` | `#3F7B0A` + `#1F7A72` |
| Rondopedia | `#FF572C` + papier `#FCFCF9` | `#AC3212` + atrament `#101D26` |
| Throwinpedia | `#235BEA` + papier `#FCFCF9` | `#1748BF` + atrament `#101D26` |

Pochodzenie:

- `#ACFA68`, `#62D5CB`, `#FF572C`, `#235BEA` oraz `#AC3212` i `#1748BF` —
  wartości zatwierdzone w [`docs/IDENTITY_A0.md`](../../docs/IDENTITY_A0.md) §1.
- `#3F7B0A` i `#1F7A72` — **wyprowadzone, A2, 18.12**. A0 ich nie podawał, bo
  w `ada913e` Studio występowało wyłącznie na atramencie. Zachowują odcień
  oryginału (h92 i h175) i są przyciemnione do kontrastu ≥ 4,5:1 na papierze.
  Przyjęte decyzją 1 (sekcja „Decyzje”).
- Rola `neutral` w wariantach `on-dark` to papier, a w `on-light` atrament.
  W `ada913e` Rondopedia i Throwinpedia były rysowane atramentem na papierze;
  na ciemnym tle ten atrament by zniknął, więc ta rola jest odwracana.

Kontrast najsłabszego koloru w pliku (próg grafiki 3:1):

| Znak | Na ciemnym | Na jasnym |
| --- | --- | --- |
| TMC Studio | 9,71:1 | 5,00:1 |
| Rondopedia | 5,43:1 | 6,35:1 |
| Throwinpedia | 3,06:1 | 7,52:1 |

## Czytelność

Sprawdzone przy 16, 24, 32 i 48 px na obu tłach oraz w faviconie przy 16 i 32 px.
Pełne metryki (pokrycie, liczba składowych, najmniejsza składowa, najcieńsza
kreska) są w `test-results/design/zryw/raport.md` (katalog ignorowany przez git).
Podgląd: [`docs/content-sites/design/Zryw-A2-znaki.png`](../../docs/content-sites/design/Zryw-A2-znaki.png).

Wynik: każdy znak zostaje jedną spójną bryłą przy 16 px na obu tłach. Najcieńsza
kreska spada do 1 px przy 16 px, co jest oczekiwane dla tej geometrii i nie
rozpada znaku. Favicona przy 16 px ma pokrycie 30–32% i jedną składową.

## Favicona

Znak na kwadracie `#101D26` z `rx=6`, wyśrodkowany po zmierzonym obrysie
(bbox z renderu 2000 px, próg alfa 32/255). Bok kwadratu ze znakiem: 23 z 32 px.

Kafelek jest ciemny, bo jasny akcent Studio `#ACFA68` ma 1,26:1 na białym
(`docs/IDENTITY_A0.md` §5.4) — na jasnym pasku kart znak by zniknął.

Favicona jest **jedna dla całej domeny**. Nie podmieniać jej w czasie działania:
landing i `/board` to jedna aplikacja, więc przejście klientowe zostawiłoby
nieaktualną ikonę.

## Czego tu nie ma

- Brak zmian w `apps/*`, `packages/*`, `netlify/`, `supabase/` i konfiguracji.
- Brak `?brand`, serwera podglądu, danych demonstracyjnych i fontów.
- Brak wordmarku. Nazwy marek jako krzywe SVG są w
  [`brand/zryw-wordmarks/`](../zryw-wordmarks/README.md) (A3).
- Brak wariantów monochromatycznych i na kolor marki — nie były wymagane.

## Dla R1, T1 i S1

- Używać `marks/<produkt>-on-dark.svg` i `-on-light.svg` zależnie od tła
  kontenera, nie `currentColor` — pliki mają kolory stałe.
- `marks/<produkt>.svg` to zamrożony wzorzec z `ada913e` (zachowuje
  `aria-label`). Do osadzania służą warianty `-on-dark` / `-on-light` z `<title>`.
- Gdy znak stoi obok tekstowej nazwy marki, osadzać go z `alt=""` (dekoracja),
  żeby czytnik nie czytał nazwy dwa razy. Gdy znak jest sam w linku, nazwę
  marki przenosi `<title>` albo `aria-label` linku.
- Faviconę wgrywać jako `apps/*/public/favicon.svg` dopiero w zadaniu
  aplikacyjnym, po odbiorze A2.
