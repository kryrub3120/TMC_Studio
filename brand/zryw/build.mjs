#!/usr/bin/env node
/**
 * A2 — znaki „Zryw + Razem” dla czterech produktów.
 *
 * Źródło geometrii: rewizja ada913e33b9d9436c13a8126b72a9469d3860382,
 * plik scripts/design/brands/identity.mjs, funkcja symbol(i), wariant brand=6.
 * Kształty są przeniesione 1:1: ten sam viewBox, te same ścieżki, grubości
 * i zaokrąglenia. Zmieniają się wyłącznie kolory wariantu oraz metadane
 * dostępności (aria-label -> <title>).
 *
 * Uruchomienie: node brand/zryw/build.mjs
 * Skrypt nie ma zależności i nie jest częścią builda aplikacji.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const INK = '#101d26';
const PAPER = '#fcfcf9';

/**
 * Role kolorów w znaku:
 * - `accent`  — element główny (korpus, ramię, piłka),
 * - `second`  — element drugorzędny (noga w Studio, korpus w Throwinpedia),
 * - `neutral` — części rysowane atramentem w Rondopedii i Throwinpedii.
 *
 * Trzy palety:
 * - `approved` — dosłowny wynik symbol(i) z ada913e. To plik kanoniczny.
 * - `dark`     — ten sam kształt na tło #101D26.
 * - `light`    — ten sam kształt na tło #FCFCF9.
 *
 * Warianty `dark` i `light` różnią się od `approved` tylko rolą `neutral`
 * (atrament <-> papier) oraz przyciemnieniem akcentu tam, gdzie nie przechodzi
 * progu kontrastu 3:1. Geometria pozostaje nietknięta.
 *
 * Pochodzenie kolorów:
 * - Studio #ACFA68 / #62D5CB, Rondopedia #FF572C, Throwinpedia #235BEA
 *   oraz odpowiedniki na jasnym tle #AC3212 i #1748BF: docs/IDENTITY_A0.md §1.
 * - #3F7B0A i #1F7A72 (Studio na papierze) są wyprowadzone: A0 ich nie
 *   podawał, bo w ada913e Studio występowało wyłącznie na atramencie.
 *   Ten sam odcień (h92 i h175), przyciemniony do kontrastu >= 4,5:1.
 */
const palettes = {
  approved: {
    tmcStudio: { accent: '#acfa68', second: '#62d5cb', neutral: PAPER },
    rondopedia: { accent: '#ff572c', second: '#ff572c', neutral: INK },
    throwinpedia: { accent: '#235bea', second: '#235bea', neutral: INK },
    defensopedia: { accent: '#7a3ff2', second: '#7a3ff2', neutral: INK },
  },
  dark: {
    tmcStudio: { accent: '#acfa68', second: '#62d5cb', neutral: PAPER },
    rondopedia: { accent: '#ff572c', second: '#ff572c', neutral: PAPER },
    throwinpedia: { accent: '#235bea', second: '#235bea', neutral: PAPER },
    defensopedia: { accent: '#9a6bff', second: '#9a6bff', neutral: PAPER },
  },
  light: {
    tmcStudio: { accent: '#3f7b0a', second: '#1f7a72', neutral: INK },
    rondopedia: { accent: '#ac3212', second: '#ac3212', neutral: INK },
    throwinpedia: { accent: '#1748bf', second: '#1748bf', neutral: INK },
    defensopedia: { accent: '#5a22c7', second: '#5a22c7', neutral: INK },
  },
};

const products = [
  { slug: 'tmc-studio', key: 'tmcStudio', name: 'TMC Studio' },
  { slug: 'rondopedia', key: 'rondopedia', name: 'Rondopedia' },
  { slug: 'throwinpedia', key: 'throwinpedia', name: 'Throwinpedia' },
  { slug: 'defensopedia', key: 'defensopedia', name: 'Defensopedia' },
];

const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const stroke = (d, w, c) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

/** Wnętrze znaku — dokładnie jak symbol(i) z ada913e, z rolami zamiast stałych. */
function art(i, v) {
  const parts = [
    // TMC Studio — postać w ruchu.
    circle(63, 15, 10.5, v.accent) +
      stroke('M14 39Q50 36 85 28M48 38L25 84', 16, v.accent) +
      stroke('M56 57Q68 64 74 78', 14, v.second) +
      stroke('M8 59L23 57', 6, v.second),
    // Rondopedia — krąg graczy.
    [0, 120, 240]
      .map((deg, j) => {
        const color = j === 1 ? v.accent : v.neutral;
        return `<g transform="rotate(${deg} 50 50)">${circle(32, 16, 9, color)}${stroke('M14 43Q38 25 61 33', 13, color)}</g>`;
      })
      .join('') + circle(50, 50, 5.5, v.accent),
    // Throwinpedia — wyrzut piłki.
    circle(65, 13, 10, v.accent) +
      circle(48, 46, 10, v.neutral) +
      stroke('M39 17L20 31Q25 47 39 64L28 87', 14, v.neutral) +
      stroke('M85 28Q79 47 60 64L61 86', 15, v.accent),
    // Defensopedia — obrońca w niskiej pozycji, ręce szeroko (nowy znak, 2026-12-21; nie pochodzi z ada913e).
    circle(50, 15, 10.5, v.accent) +
      stroke('M12 51Q24 35 50 36Q76 35 88 51', 14, v.accent) +
      stroke('M27 88L30 67L50 56L70 67L73 88', 14, v.neutral),
  ];
  return parts[i];
}

/**
 * Plik kanoniczny: dosłowny wynik `symbol(i)` z ada913e — jeden wiersz,
 * `aria-label`, bez końcowego znaku nowej linii. Zamrożony wzorzec do
 * porównań, nie plik do osadzania (decyzja 2 i 3 w README).
 */
function canonicalFile(i) {
  const v = palettes.approved[products[i].key];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" role="img" aria-label="${products[i].name}">${art(i, v)}</svg>`;
}

/** Warianty do osadzania: ten sam kształt, `<title>` zamiast `aria-label`. */
function symbolFile(i, v) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" role="img">
  <title>${products[i].name}</title>
  ${art(i, v)}
</svg>
`;
}

/**
 * Obrysy zmierzone przez render znaku w 2000 px i odczyt kanału alfa
 * (próg 32/255). Wartości w układzie 100×100. Służą tylko do wyśrodkowania
 * znaku w kafelku favicony — nie zmieniają kształtu.
 */
const bounds = [
  { x: 5, y: 4.5, w: 88, h: 87.5 },
  { x: 7.5, y: 7, w: 89.95, h: 84.6 },
  { x: 13, y: 3, w: 79.5, h: 91 },
  { x: 5, y: 4.5, w: 90, h: 90.5 },
];

/**
 * Favicona: znak na kwadracie atramentu, wyśrodkowany po obrysie.
 * `box` to bok kwadratu, w którym mieści się znak (32 - 2 * margines).
 * Kafelek jest ciemny, bo jasny akcent Studio ma 1,26:1 na białym
 * (#FFFFFF; na papierze #FCFCF9 1,23:1) — docs/IDENTITY_A0.md §5.4.
 * Wartość 23 dobrana na podglądzie 16/32 px.
 */
function faviconFile(i, box) {
  const b = bounds[i];
  const scale = box / Math.max(b.w, b.h);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const transform = `translate(16 16) scale(${scale.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img">
  <title>${products[i].name}</title>
  <rect width="32" height="32" rx="6" fill="${INK}"/>
  <g transform="${transform}">${art(i, palettes.dark[products[i].key])}</g>
</svg>
`;
}

mkdirSync(join(here, 'marks'), { recursive: true });
mkdirSync(join(here, 'favicons'), { recursive: true });

for (const [i, product] of products.entries()) {
  // Plik kanoniczny: dosłowny wynik symbol(i) z ada913e, bajtowo.
  writeFileSync(join(here, 'marks', `${product.slug}.svg`), canonicalFile(i));
  // Warianty na oba tła.
  for (const tone of ['dark', 'light']) {
    writeFileSync(
      join(here, 'marks', `${product.slug}-on-${tone}.svg`),
      symbolFile(i, palettes[tone][product.key]),
    );
  }
  writeFileSync(join(here, 'favicons', `${product.slug}.svg`), faviconFile(i, 23));
}

console.log('Zapisano 12 znaków i 4 favicony w brand/zryw/.');
