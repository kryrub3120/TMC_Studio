#!/usr/bin/env node
/**
 * A2 — weryfikacja znaków „Zryw + Razem”.
 *
 * 1. Zgodność kształtu z rewizją ada913e (maska alfa, 1000 px).
 * 2. Kontrast kolorów znaku na obu tłach (próg grafiki 3:1).
 * 3. Czytelność przy 16, 24, 32 i 48 px na jasnym i ciemnym tle.
 * 4. Favicony 16 i 32 px (sam znak, bez kafelka).
 * 5. Zrzuty PNG i arkusz porównawczy w test-results/design/zryw/.
 *
 * Uruchomienie: node brand/zryw/check.mjs
 * Wymaga Playwright z repo (devDependency). Nie jest częścią builda aplikacji.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const outDir = join(root, 'test-results', 'design', 'zryw');
const SOURCE_REV = 'ada913e33b9d9436c13a8126b72a9469d3860382';

const INK = '#101d26';
const PAPER = '#fcfcf9';

const products = [
  { slug: 'tmc-studio', name: 'TMC Studio' },
  { slug: 'rondopedia', name: 'Rondopedia' },
  { slug: 'throwinpedia', name: 'Throwinpedia' },
];
const sizes = [16, 24, 32, 48];
const backgrounds = [
  { key: 'dark', hex: INK },
  { key: 'light', hex: PAPER },
];

const read = (p) => readFileSync(join(here, p), 'utf8');
const marks = products.map((p) => ({
  ...p,
  dark: read(`marks/${p.slug}-on-dark.svg`),
  light: read(`marks/${p.slug}-on-light.svg`),
  canonical: read(`marks/${p.slug}.svg`),
  favicon: read(`favicons/${p.slug}.svg`),
}));

// ── Kontrast ──────────────────────────────────────────────────────────────────
const srgb = (h) => h.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const [r, g, b] = srgb(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** Kolory użyte w pliku — czytane z atrybutów, nie z kopii listy. */
const colorsIn = (svg) => [...new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)].map((m) => m[1]))];

/** Wzorzec z ada913e — liczony z tej samej funkcji, nie z plików w repo. */
function referenceSymbols() {
  mkdirSync(outDir, { recursive: true });
  for (const file of ['identity.mjs', 'gest.mjs', 'marks.mjs']) {
    const src = execFileSync('git', ['show', `${SOURCE_REV}:scripts/design/brands/${file}`], {
      cwd: root,
      encoding: 'utf8',
    });
    writeFileSync(join(outDir, file), src);
  }
  const dump = join(outDir, 'reference.mjs');
  writeFileSync(
    dump,
    "import { symbol } from './identity.mjs';\nprocess.stdout.write(JSON.stringify([0,1,2].map((i) => symbol(i))));\n",
  );
  return JSON.parse(execFileSync(process.execPath, [dump], { cwd: outDir, encoding: 'utf8' }));
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
await page.setContent('<!doctype html><html><body></body></html>');

/**
 * Renderuje SVG w zadanym rozmiarze na zadanym tle i zwraca metryki.
 * `ignore` to kolor tła kafelka, który nie jest liczony jako treść znaku.
 */
async function analyse(svg, size, bg, ignore) {
  return page.evaluate(
    async ({ svg, size, bg, ignore }) => {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      const rgb = (h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16));
      const bgRgb = rgb(bg);
      const ignoreRgb = ignore ? rgb(ignore) : null;
      const near = (p, c, tol) =>
        Math.abs(data[p * 4] - c[0]) + Math.abs(data[p * 4 + 1] - c[1]) + Math.abs(data[p * 4 + 2] - c[2]) <= tol;

      const ink = new Uint8Array(size * size);
      let inkCount = 0;
      for (let p = 0; p < size * size; p++) {
        if (near(p, bgRgb, 24)) continue;
        if (ignoreRgb && near(p, ignoreRgb, 24)) continue;
        ink[p] = 1;
        inkCount++;
      }

      // Składowe spójne (4-sąsiedztwo).
      const seen = new Uint8Array(size * size);
      const areas = [];
      for (let p = 0; p < size * size; p++) {
        if (!ink[p] || seen[p]) continue;
        let area = 0;
        const stack = [p];
        seen[p] = 1;
        while (stack.length) {
          const q = stack.pop();
          area++;
          const x = q % size;
          const y = (q - x) / size;
          const nb = [
            x > 0 ? q - 1 : -1,
            x < size - 1 ? q + 1 : -1,
            y > 0 ? q - size : -1,
            y < size - 1 ? q + size : -1,
          ];
          for (const n of nb) {
            if (n >= 0 && ink[n] && !seen[n]) {
              seen[n] = 1;
              stack.push(n);
            }
          }
        }
        areas.push(area);
      }
      areas.sort((a, b) => b - a);

      // Najcieńsza kreska: minimalna szerokość przebiegu atramentu w wierszu
      // i w kolumnie.
      let thinnest = Infinity;
      const scan = (get) => {
        for (let a = 0; a < size; a++) {
          let run = 0;
          for (let b = 0; b < size; b++) {
            if (get(a, b)) run++;
            else {
              if (run > 0 && run < thinnest) thinnest = run;
              run = 0;
            }
          }
          if (run > 0 && run < thinnest) thinnest = run;
        }
      };
      scan((y, x) => ink[y * size + x]);
      scan((x, y) => ink[y * size + x]);

      return {
        coverage: +((inkCount / (size * size)) * 100).toFixed(1),
        components: areas.length,
        smallest: areas[areas.length - 1] ?? 0,
        thinnest: thinnest === Infinity ? 0 : thinnest,
        png: canvas.toDataURL('image/png'),
      };
    },
    { svg, size, bg, ignore },
  );
}

/** Maska alfa w 1000 px — do porównania kształtu z wzorcem. */
async function alphaMask(svg, n = 1000) {
  return page.evaluate(
    async ({ svg, n }) => {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = n;
      canvas.height = n;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, n, n);
      const data = ctx.getImageData(0, 0, n, n).data;
      const mask = new Uint8Array(n * n);
      for (let p = 0; p < n * n; p++) mask[p] = data[p * 4 + 3] > 32 ? 1 : 0;
      return Array.from(mask);
    },
    { svg, n },
  );
}

const lines = [];
const log = (s = '') => {
  lines.push(s);
  console.log(s);
};

mkdirSync(outDir, { recursive: true });

// ── 1. Zgodność kształtu z ada913e ────────────────────────────────────────────
log('## 1. Kształt względem rewizji ada913e');
log('');
log('Plik kanoniczny `marks/<produkt>.svg` to wynik `symbol(i)` z tej rewizji.');
log('');
const reference = referenceSymbols();
for (const [i, mark] of marks.entries()) {
  const a = await alphaMask(reference[i]);
  const b = await alphaMask(mark.canonical);
  let diff = 0;
  for (let p = 0; p < a.length; p++) if (a[p] !== b[p]) diff++;
  const bytes = mark.canonical === reference[i] ? 'bajtowo identyczny' : 'RÓŻNI SIĘ BAJTOWO';
  log(
    `- ${mark.name}: różnica maski alfa ${diff} px z 1 000 000 (${((diff / a.length) * 100).toFixed(3)}%), ${bytes}`,
  );
}
log('');

// ── 2. Kontrast ───────────────────────────────────────────────────────────────
log('## 2. Kontrast kolorów znaku (próg grafiki 3:1)');
log('');
log('| Znak | Tło | Kolory w pliku | Najniższy kontrast |');
log('| --- | --- | --- | --- |');
for (const mark of marks) {
  for (const bg of backgrounds) {
    const svg = bg.key === 'dark' ? mark.dark : mark.light;
    const colors = colorsIn(svg);
    const worst = Math.min(...colors.map((c) => contrast(c, bg.hex)));
    log(`| ${mark.name} | ${bg.key} | ${colors.join(' ')} | ${worst.toFixed(2)}:1 |`);
  }
}
log('');

// ── 3. Czytelność 16/24/32/48 px ──────────────────────────────────────────────
log('## 3. Czytelność przy 16, 24, 32 i 48 px');
log('');
log('| Znak | Tło | px | pokrycie | składowe | najmniejsza | najcieńsza kreska |');
log('| --- | --- | --- | --- | --- | --- | --- |');
const shots = [];
for (const mark of marks) {
  for (const bg of backgrounds) {
    const svg = bg.key === 'dark' ? mark.dark : mark.light;
    for (const size of sizes) {
      const r = await analyse(svg, size, bg.hex);
      log(
        `| ${mark.name} | ${bg.key} | ${size} | ${r.coverage}% | ${r.components} | ${r.smallest} px | ${r.thinnest} px |`,
      );
      shots.push({ mark: mark.name, bg: bg.key, size, png: r.png, kind: 'mark' });
    }
  }
}
log('');

// ── 4. Favicony ───────────────────────────────────────────────────────────────
log('## 4. Favicony 16 i 32 px (sam znak, bez kafelka)');
log('');
log('| Znak | px | pokrycie | składowe | najmniejsza | najcieńsza kreska |');
log('| --- | --- | --- | --- | --- | --- |');
for (const mark of marks) {
  for (const size of [16, 32]) {
    const r = await analyse(mark.favicon, size, INK, INK);
    log(`| ${mark.name} | ${size} | ${r.coverage}% | ${r.components} | ${r.smallest} px | ${r.thinnest} px |`);
    shots.push({ mark: mark.name, bg: 'favicon', size, png: r.png, kind: 'favicon' });
  }
}
log('');

// ── 5. Zrzuty i arkusz ────────────────────────────────────────────────────────
for (const shot of shots) {
  const name = `${shot.kind}-${shot.mark.toLowerCase().replace(/\s+/g, '-')}-${shot.bg}-${shot.size}.png`;
  writeFileSync(join(outDir, name), Buffer.from(shot.png.split(',')[1], 'base64'));
}

const uri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const section = (mark) => {
  const row = (label, src, bg, list, zoom) => `
    <div class="row">
      <div class="label">${label}</div>
      <div class="strip" style="background:${bg}">
        ${list.map((s) => `<figure><img src="${src}" width="${s}" height="${s}"><figcaption>${s}</figcaption></figure>`).join('')}
      </div>
      <div class="strip" style="background:${bg}">
        <figure><img src="${src}" width="${zoom}" height="${zoom}" style="image-rendering:pixelated"><figcaption>16 px ×${zoom / 16}</figcaption></figure>
      </div>
    </div>`;
  return `<section>
    <h2>${mark.name}</h2>
    ${row('na ciemnym #101D26', uri(mark.dark), INK, sizes, 192)}
    ${row('na jasnym #FCFCF9', uri(mark.light), PAPER, sizes, 192)}
    ${row('favicona', uri(mark.favicon), '#ffffff', [16, 32], 192)}
  </section>`;
};

const sheet = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Zryw + Razem — znaki A2</title><style>
*{box-sizing:border-box}
body{font:13px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;margin:0;padding:24px;background:#fff;color:#101d26}
h1{font-size:18px;margin:0 0 4px}
p.note{margin:0 0 24px;color:#5a6672;font-size:12px}
section{margin-bottom:28px;border-top:1px solid #e3e6e8;padding-top:16px}
h2{font-size:14px;margin:0 0 12px;letter-spacing:.02em;text-transform:uppercase}
.row{display:flex;align-items:center;gap:16px;margin-bottom:10px}
.label{width:150px;flex:none;color:#5a6672;font-size:12px}
.strip{display:flex;align-items:flex-end;gap:14px;padding:10px 14px;border-radius:8px;border:1px solid #e3e6e8}
figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px}
figcaption{font-size:10px;color:#8a949c}
</style></head><body>
<h1>Zryw + Razem — znaki A2</h1>
<p class="note">Kolumny 16, 24, 32, 48 px w skali 1:1. Ostatnia kolumna to powiększenie 16 px bez wygładzania.</p>
${marks.map(section).join('')}
</body></html>`;
writeFileSync(join(outDir, 'arkusz.html'), sheet);

const sheetPage = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 900 } });
await sheetPage.goto('file://' + join(outDir, 'arkusz.html'));
await sheetPage.screenshot({ path: join(outDir, 'arkusz.png'), fullPage: true });

log(`Zrzuty i arkusz: ${outDir}`);
writeFileSync(join(outDir, 'raport.md'), lines.join('\n') + '\n');
await browser.close();
