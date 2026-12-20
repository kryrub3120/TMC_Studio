# Nazwy marek Zryw + Razem (A3)

Nazwy produktów jako krzywe SVG. Na stronie nie trzeba ładować fontu, a napis wygląda tak samo
na każdym systemie. Decyzja: `docs/IDENTITY_A0.md` §5 (wariant A, Krystian, 18.12.2026).

| Plik | Użycie |
| --- | --- |
| `<produkt>.svg` | `fill="currentColor"`, do wstawienia inline w JSX (kolor z CSS) |
| `<produkt>-on-dark.svg` | `#F8FAF8`, na tle `#101D26` (Studio) |
| `<produkt>-on-light.svg` | `#101D26`, na jasnym tle (Rondopedia, Throwinpedia) |

Produkty: `tactics-made-clear`, `tmc-studio`, `rondopedia`, `throwinpedia`. Wersaliki i odstęp liter −0,012 em, jak we wzorcu `ada913e`.
Wysokość nominalna 24 px, proporcje z `viewBox`.

## Krój i licencja

Barlow Condensed Black Italic (900), © 2017 The Barlow Project Authors, SIL Open Font License 1.1
(`@fontsource/barlow-condensed` 5.3.1). Zamiana liter na krzywe jest dozwolona przez OFL. Krój nie jest
dołączany do aplikacji jako plik fontu.

## Dostępność

Każdy plik ma `<title>`. Gdy nazwa stoi obok znaku w linku, link ma tekstową nazwę marki
(`aria-label` albo `<span class="sr-only">`), a obrazki znaku i nazwy dostają `alt=""`.

## Odtworzenie

```sh
pip install fonttools brotli
npm pack @fontsource/barlow-condensed@5.3.1 && tar xzf fontsource-barlow-condensed-5.3.1.tgz
python3 brand/zryw-wordmarks/build.py package/files/barlow-condensed-latin-900-italic.woff2 brand/zryw-wordmarks
```

Znaki (symbole) są w A2 (`brand/zryw/`, VS Code). Ten katalog zawiera tylko nazwy.
