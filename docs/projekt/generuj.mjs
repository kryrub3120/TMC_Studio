// Lista ekranów z danych strony: node docs/projekt/generuj.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const here = new URL('.', import.meta.url);
const window = {};
for (const f of ['dane.js', 'wymiary.js']) {
  runInNewContext(readFileSync(new URL(`strona/${f}`, here), 'utf8'), { window });
}
const { PROJEKT: p, WYMIARY: sizes } = window;

// Kontrola: każdy obraz istnieje i ma rozmiar, a uwagi wskazują istniejące ekrany.
const screens = p.grupy.flatMap((g) => g.ekrany);
const used = new Set(screens.flatMap((e) => [...(e.dzis ?? []), ...(e.cel ?? [])]));
const errors = [];
for (const i of used) {
  if (!existsSync(new URL(`strona/img/${i}.webp`, here))) errors.push(`brak obrazu ${i}`);
  if (!sizes[i]) errors.push(`brak rozmiaru ${i}: uruchom strona/wymiary.py`);
}
for (const f of readdirSync(new URL('strona/img/', here))) {
  if (!used.has(f.replace('.webp', ''))) errors.push(`nieużywany obraz ${f}`);
}
for (const e of screens) {
  if (!['strona', 'robota', 'propozycja'].includes(e.stan)) errors.push(`zły stan: ${e.id}`);
}
for (const u of p.uwagi) {
  if (!screens.some((e) => e.id === u.gdzie)) errors.push(`uwaga ${u.nr}: nie ma ekranu ${u.gdzie}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const state = { strona: 'na stronie', robota: 'w robocie', propozycja: 'propozycja' };
const out = [
  '# Ekrany, uwagi i decyzje',
  '',
  '> Plik robi `node docs/projekt/generuj.mjs` z `strona/dane.js`. Nie zmieniaj go ręcznie.',
  '',
  `Stan na ${p.stanNa}.`,
];
for (const g of p.grupy) {
  out.push('', `## ${g.nazwa}`, '', '| Ekran | Stan | PR | Ustalenie |', '| --- | --- | --- | --- |');
  for (const e of g.ekrany) {
    const prs = (e.pr ?? []).map((n) => `#${n}`).join(', ');
    out.push(`| ${e.nazwa} | ${state[e.stan]} | ${prs || '–'} | ${[e.opis, e.brak].filter(Boolean).join(' ')} |`);
  }
}
const k = p.klikniecia;
const clickState = { strona: 'na stronie', robota: 'przyjęte, w robocie', propozycja: 'propozycja, czeka na Krystiana' };
out.push('', '## Zasady kliknięć', '', `Strona z przykładami: https://claude.ai/artifact/${k.strona}. Miejsca w kodzie: [opis](opisy/klikniecia.md).`, '', k.przyjete, '');
k.zasady.forEach(([rule, s], i) => out.push(`${i + 1}. ${rule} (${clickState[s]})`));
out.push('', '| Miejsce | Dziś | Ma być | Przeszkadza | Kto naprawia |', '| --- | --- | --- | --- | --- |');
for (const row of k.miejsca) out.push(`| ${row.join(' | ')} |`);
out.push('', '## Uwagi Krystiana', '', `Następny numer: ${p.nastepnyNr}.`, '', '| Nr | Uwaga | Stan | Co dalej |', '| --- | --- | --- | --- |');
for (const u of p.uwagi) out.push(`| ${u.nr} | ${u.tekst} | ${u.stan} | ${u.co} |`);
out.push('', '## Czeka na decyzję Krystiana', '');
const decision = (d) => `- **${d.nr}. ${d.pytanie}** ${d.dlaczego} ${d.przyjal ? 'Przyjęte' : 'Rekomendacja'}: ${d.polecam}`;
const open = p.decyzje.filter((d) => !d.przyjal).map(decision);
out.push(...(open.length ? open : ['Teraz nic.']));
out.push('', '## Przyjęte przez koordynatora, łatwo zmienić', '', 'To wybór koordynatora (26.12), nie odpowiedź Krystiana.', '');
out.push(...p.decyzje.filter((d) => d.przyjal).map(decision));
out.push('', '## Gdzie ustalenia się różniły', '', '| Temat | Wcześniej | Obowiązuje |', '| --- | --- | --- |');
for (const row of p.sprzecznosci) out.push(`| ${row.join(' | ')} |`);
writeFileSync(new URL('ekrany.md', here), `${out.join('\n')}\n`);
console.log(`ekrany.md: ${screens.length} ekranów`);
