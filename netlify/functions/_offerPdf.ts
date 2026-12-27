/**
 * The two A4 pages of an offer. Coordinates are those of the accepted mockup (794 × 1123 px);
 * one pixel is 0.75 pt, which is exactly A4. The preview in the panel is this same file.
 */
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { ASSETS } from './_offerAssets';
import { LOC, TEMPLATES, TXT, type OfferLang, type OfferTemplate } from './_offerTexts';

export interface Offer {
  template: OfferTemplate;
  lang: OfferLang;
  club: string;
  contact: string;
  email: string;
  price: number;
  currency: 'PLN' | 'EUR' | 'USD';
  vat: 'br' | 'ne';
  from: string;
  until: string;
  intro: string;
  /** Which of the four points are included. */
  points: boolean[];
  teams: number;
  coaches: number;
}

export interface Signature {
  names: Record<OfferLang, string>;
  line: string;
  phone: string;
  email: string;
}

export const SELLER = 'SPORTPREDICTOR sp. z o.o., ul. Marii Curie-Skłodowskiej 12, 50-381 Wrocław, NIP 8982272393';

export const dateText = (value: string, lang: OfferLang) =>
  new Date(`${value}T12:00:00Z`).toLocaleDateString(LOC[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const fileName = (offer: Pick<Offer, 'lang' | 'club'>) =>
  `${TXT[offer.lang].plik}-TMC-${offer.club.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^A-Za-z0-9]+/g, '-')}.pdf`;

const PX = 0.75;
const HEIGHT = 1123;
const hex = (value: string) => rgb(...([1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255) as [number, number, number]));
const INK = '#101d26';
const MUTED = '#5b6872';
const SOFT = '#33424d';
const LIME = '#acfa68';
const PAPER = '#f8faf8';

interface Style { font: PDFFont; size: number; color?: string }

/** Characters the embedded fonts do not have would break the file, so they are left out. */
function printable(font: PDFFont, value: string): string {
  const known = new Set(font.getCharacterSet());
  return [...value.replace(/\s+/g, ' ')].filter((c) => known.has(c.codePointAt(0)!)).join('');
}

function wrap(value: string, { font, size }: Style, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of printable(font, value).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function pen(page: PDFPage) {
  /** `y` is the top of the line, as in the page's CSS. */
  const line = (value: string, x: number, y: number, style: Style) =>
    page.drawText(printable(style.font, value), {
      x: x * PX, y: (HEIGHT - y - style.size * 0.8) * PX, size: style.size * PX, font: style.font, color: hex(style.color ?? INK),
    });
  return {
    line,
    right: (value: string, x: number, y: number, style: Style) =>
      line(value, x - style.font.widthOfTextAtSize(printable(style.font, value), style.size), y, style),
    /** Returns the y under the last line. */
    block(value: string, x: number, y: number, width: number, style: Style, leading = 1.5): number {
      for (const text of wrap(value, style, width)) {
        line(text, x, y, style);
        y += style.size * leading;
      }
      return y;
    },
    box: (x: number, y: number, width: number, height: number, color: string) =>
      page.drawRectangle({ x: x * PX, y: (HEIGHT - y - height) * PX, width: width * PX, height: height * PX, color: hex(color) }),
    /** Height given, width follows the picture. Returns the width. */
    image(image: PDFImage, x: number, y: number, height: number): number {
      const width = (image.width / image.height) * height;
      page.drawImage(image, { x: x * PX, y: (HEIGHT - y - height) * PX, width: width * PX, height: height * PX });
      return width;
    },
  };
}

export async function offerPdf(offer: Offer, signature: Signature): Promise<Uint8Array> {
  const t = TXT[offer.lang];
  const template = TEMPLATES[offer.template];
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${t.of} TMC ${t.dla} ${offer.club}`);
  const bytes = (name: keyof typeof ASSETS) => Buffer.from(ASSETS[name], 'base64');
  const anton = await doc.embedFont(bytes('anton'));
  const inter = await doc.embedFont(bytes('inter'));
  const bold = await doc.embedFont(bytes('interBold'));
  const png = (name: keyof typeof ASSETS) => doc.embedPng(bytes(name));
  const photo = await doc.embedJpg(bytes(`${template.img}-${offer.lang}` as keyof typeof ASSETS));

  const signed = (draw: ReturnType<typeof pen>, x: number, y: number) => {
    draw.line(signature.names[offer.lang], x, y, { font: bold, size: 18 });
    [signature.line, signature.phone, signature.email].forEach((text, i) => draw.line(text, x, y + 28 + i * 24, { font: inter, size: 16 }));
    return y + 100;
  };
  const footer = (draw: ReturnType<typeof pen>, n: number) => {
    draw.line(SELLER, 64, HEIGHT - 45, { font: inter, size: 11, color: MUTED });
    draw.right(`${t.str} ${n}/2`, 730, HEIGHT - 45, { font: inter, size: 11, color: MUTED });
  };

  // Page 1: cover, photo, introduction, signature.
  const first = pen(doc.addPage([595.5, 842.25]));
  first.box(0, 0, 794, 356, INK);
  first.image(await png('tactics-made-clear-on-dark'), 64, 56, 26);
  const title: Style = { font: anton, size: 62, color: PAPER };
  const upper = template.t[offer.lang].toUpperCase();
  const titleLines = wrap(upper, title, 650).length;
  first.block(upper, 64, 356 - 40 - 47 - titleLines * 62 * 1.06, 650, title, 1.06);
  const forText = `${t.of} ${t.dla} `;
  first.line(forText, 64, 356 - 40 - 30, { font: inter, size: 21, color: PAPER });
  first.line(offer.club, 64 + inter.widthOfTextAtSize(printable(inter, forText), 21) + 5, 356 - 40 - 30, { font: bold, size: 21, color: LIME });
  first.image(photo, 0, 356, 389);
  const after = first.block(offer.intro, 64, 356 + 389 + 34, 640, { font: inter, size: 19 });
  const top = Math.max(after + 26, 936);
  signed(first, 64, top);
  [[t.przyg, dateText(offer.from, offer.lang)], [t.wazna, dateText(offer.until, offer.lang)]].forEach(([label, value], i) => {
    first.right(label!, 545, top + 52 + i * 26, { font: inter, size: 16, color: MUTED });
    first.line(value!, 563, top + 52 + i * 26, { font: bold, size: 16 });
  });
  footer(first, 1);

  // Page 2: what they get, the price, next steps, our tools.
  const second = pen(doc.addPage([595.5, 842.25]));
  second.image(await png('tactics-made-clear-on-light'), 64, 56, 20);
  second.right(offer.club, 730, 58, { font: bold, size: 16 });
  second.box(64, 94, 666, 3, INK);
  const heading: Style = { font: anton, size: 27 };
  second.line(t.dost.toUpperCase(), 64, 131, heading);
  const points = template.p[offer.lang].filter((_, i) => offer.points[i]);
  let y = 180;
  for (let i = 0; i < points.length; i += 2) {
    const ends = points.slice(i, i + 2).map(([name, text], column) => {
      const x = 64 + column * 351;
      const under = second.block(name!, x, y, 315, { font: bold, size: 18 }, 1.3);
      return second.block(text!, x, under + 3, 315, { font: inter, size: 16, color: SOFT });
    });
    y = Math.max(...ends) + 22;
  }
  const price = y + 14;
  second.box(64, price, 666, 152, LIME);
  second.line(t.cena, 94, price + 24, { font: bold, size: 16 });
  const amount = new Intl.NumberFormat(LOC[offer.lang], { style: 'currency', currency: offer.currency, maximumFractionDigits: 0, useGrouping: true }).format(offer.price);
  second.line(amount, 94, price + 50, { font: anton, size: 58 });
  second.line(`${t[template.okres]}, ${offer.vat === 'br' ? t.br : t.ne}`, 94, price + 112, { font: bold, size: 16 });
  const counts = [
    ...(offer.template === 'klub' ? [[t.dr, offer.teams] as const] : []),
    ...(offer.template === 'team' ? [] : [[t.tr, offer.coaches] as const]),
  ];
  counts.forEach(([label, value], i) => {
    const row = price + 76 - counts.length * 15 + i * 32;
    second.right(label, 650, row, { font: inter, size: 19 });
    second.right(String(value), 700, row, { font: bold, size: 19 });
  });

  const lower = price + 186;
  second.line(t.dalej.toUpperCase(), 64, lower, heading);
  let step = lower + 46;
  (offer.template === 'szkol' ? t.kroki2 : t.kroki).forEach((text, i) => {
    second.line(`${i + 1}.`, 64, step, { font: inter, size: 16 });
    step = second.block(text, 86, step, 293, { font: inter, size: 16 }) + 7;
  });
  second.line(t.pyt.toUpperCase(), 415, lower, heading);
  second.block(t.jez, 415, signed(second, 415, lower + 46) + 10, 315, { font: inter, size: 16, color: SOFT });

  second.box(64, 985, 666, 1, '#cfd7dd');
  second.line(t.nar, 64, 1000, { font: inter, size: 13, color: MUTED });
  let x = 64;
  for (const name of ['tmc-studio', 'rondopedia', 'throwinpedia', 'defensopedia'] as const) {
    x += second.image(await png(`znak-${name}`), x, 1022, 28) + 7;
    x += second.image(await png(`${name}-on-light`), x, 1028.5, 15) + 24;
  }
  footer(second, 2);
  return doc.save();
}

const escape = (value: string) => value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The e-mail that carries the file, in the offer's language. */
export function offerMail(offer: Offer, signature: Signature) {
  const t = TXT[offer.lang];
  const paragraphs = [
    offer.contact ? t.cz2.replace('{o}', offer.contact) : t.cz,
    offer.intro,
    `${t.zal} ${t.wz.replace('{d}', dateText(offer.until, offer.lang))}`,
    `${t.poz}\n${signature.names[offer.lang]}\n${signature.line}\n${signature.phone}, ${signature.email}`,
  ];
  const footer = `${t.jez}\n${SELLER}`;
  return {
    subject: t.tem.replace('{k}', offer.club),
    text: `${paragraphs.join('\n\n')}\n\n--\n${footer}`,
    html: `<div lang="${offer.lang}" style="font:16px/1.55 Arial,sans-serif;color:#101d26;max-width:600px">${[...paragraphs, footer]
      .map((p) => `<p>${escape(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>`,
  };
}
