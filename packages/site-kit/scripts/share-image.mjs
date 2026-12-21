import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import { escapeMarkup } from './seo.mjs';

export const SHARE_IMAGE = { path: '/og.png', width: 1200, height: 630 };

const brands = {
  rondopedia: { mark: 'rondopedia/logo-mark.svg', accent: '#FF8A57' },
  throwinpedia: { mark: 'throwinpedia/logo-mark.svg', accent: '#8FA8FF' },
  defensopedia: { mark: 'defensopedia/logo-mark.svg', accent: '#B99AFF' },
  store: { mark: 'logo-mark.svg', accent: '#2EE6A6' },
};

export async function renderShareImage(site) {
  const { mark, accent } = brands[site.id];
  const logo = await readFile(new URL(`../../../brand/${mark}`, import.meta.url), 'base64');
  const [name, suffix] = site.wordmark.map(escapeMarkup);
  const { width, height } = SHARE_IMAGE;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#0B1220"/>
    <g fill="none" stroke="${accent}" stroke-width="3" opacity=".22">
      <rect x="42" y="42" width="1116" height="546" rx="4"/>
      <path d="M42 155h128v320H42 M1158 155h-128v320h128 M42 242h55v146H42 M1158 242h-55v146h55"/>
      <path d="M170 245a85 85 0 0 1 0 140 M1030 245a85 85 0 0 0 0 140"/>
      <path d="M42 72a30 30 0 0 0 30-30 M1128 42a30 30 0 0 0 30 30 M42 558a30 30 0 0 1 30 30 M1128 588a30 30 0 0 1 30-30"/>
    </g>
    <image x="490" y="127" width="220" height="220" xlink:href="data:image/svg+xml;base64,${logo}"/>
    <text x="600" y="449" text-anchor="middle" font-family="Inter" font-size="${suffix ? 96 : 72}" font-weight="800" letter-spacing="-3" fill="white">${name}<tspan fill="${accent}">${suffix}</tspan></text>
  </svg>`;
  // Use the static Inter 800 face even on CI hosts without system fonts.
  const font = createRequire(import.meta.url).resolve('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf');
  return new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: [font] } }).render().asPng();
}
