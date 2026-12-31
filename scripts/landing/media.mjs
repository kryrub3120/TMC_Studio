/**
 * Films and pictures for the TMC Studio home page, made by TMC Studio itself:
 * the 2.5D show is saved with the app's own "Save video", and the iPad film is
 * the real board in Focus, moved by touch events.
 *
 *   pnpm turbo run build --filter=@tmc/web
 *   pnpm --filter @tmc/web preview --host 127.0.0.1 --port 3000
 *   node scripts/landing/media.mjs [show|phone|touch|details] [pl|en|es] [name of the film]
 *
 * Needs ffmpeg. CHROMIUM_PATH picks another browser. Run it again when the show
 * or the Focus bar changes its look.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { match, rondo, throwin, touch } from './scenes.mjs';
import { CONCEPTS } from './concepts.mjs';
import { NIGHT, TACTICS } from './tactics.mjs';

const run = promisify(execFile);
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
/** OUT_DIR keeps films to look at away from the home page. */
const OUT = process.env.OUT_DIR ?? resolve(fileURLToPath(import.meta.url), '../../../apps/web/public/landing');
const [only, onlyLang, onlyScene] = process.argv.slice(2);
const LANGS = ['en', 'pl', 'es'].filter((lang) => !onlyLang || lang === onlyLang);
/** A film may have several shots, each seen from close. */
const SCENES = { match, rondo, throwin, ...TACTICS, ...CONCEPTS };

const work = await mkdtemp(join(tmpdir(), 'tmc-landing-'));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

async function openBoard(lang, document, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.addInitScript(([board, language]) => {
    localStorage.setItem('tmc-studio-board', JSON.stringify(board));
    localStorage.setItem('tmc-language', language);
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'landing' }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
    // The test coach of a local build, on Pro: only this plan saves the 2.5D show.
    localStorage.setItem('tmc-studio-dev-cloud-user', 'dev-landing');
    localStorage.setItem('tmc-auth', JSON.stringify({ state: { isInitialized: true, isMockUser: true, isAuthenticated: true, isPro: true, isTeam: false,
      user: { id: 'dev-landing', email: 'dev-landing@tmcstudio.test', full_name: 'Coach', subscription_tier: 'pro' } }, version: 0 }));
    // Download the file also on a touch screen.
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  }, [document, lang]);
  await page.goto(`${BASE}/board`);
  await page.getByTestId('board-viewport').waitFor();
  return page;
}

/** H.264 without sound plays inline everywhere; the first picture is ready before the film. */
async function encode(input, name, scale, { inputOptions = [], poster = 0, crf = 27 } = {}) {
  const film = join(OUT, `${name}.mp4`);
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputOptions, '-i', input, '-an', '-vf', `scale=${scale}:flags=lanczos`, '-c:v', 'libx264',
    '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', film]);
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(poster), '-i', film, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78', join(OUT, `${name}.webp`)]);
  console.log(name);
}

async function save(lang, scene, file, portrait) {
  const viewport = portrait ? { width: 540, height: 960 } : { width: 1280, height: 720 };
  const page = await openBoard(lang, scene, { viewport, acceptDownloads: true });
  const play = page.getByTestId('open-show').or(page.getByTestId('motion-play')).first();
  await play.click();
  await page.locator('[data-testid=show][data-state=playing]').waitFor();
  // Close to the action: the film is watched in a small card.
  const closeUp = page.getByTestId('show-closeup');
  if (await closeUp.isVisible()) await closeUp.click();
  await page.getByTestId('show-save').click();
  await page.getByTestId('show-format-film25').click();
  const saved = page.waitForEvent('download', { timeout: 300_000 });
  await page.getByTestId('show-do-save').click();
  await (await saved).saveAs(file);
  await page.context().close();
}

/** A title slide over the first picture of a part. The app has no such slide: it is added only to our films. */
const TITLE_SECONDS = 2.2;
async function title(part, [first, second, concept]) {
  const frame = `${part}.jpg`;
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.9', '-i', part, '-frames:v', '1', '-vf', 'scale=1280:-2', '-f', 'image2', '-c:v', 'mjpeg', frame]);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  // Any page of the app: it brings the fonts.
  await page.goto(`${BASE}/board`);
  const mark = await readFile(resolve(fileURLToPath(import.meta.url), '../../../brand/zryw-wordmarks/tmc-studio-on-dark.svg'), 'base64');
  await page.evaluate(async ({ first, second, concept, picture, mark }) => {
    document.body.innerHTML = `<style>
      #slide{position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:#071512;color:#fff}
      #slide .pic{position:absolute;inset:-30px;background:url(data:image/jpeg;base64,${picture}) center/cover;filter:blur(9px) brightness(.42) saturate(.8)}
      #slide .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,14,12,.88),rgba(4,14,12,.2))}
      #slide .bar{position:absolute;left:84px;top:214px;width:14px;height:264px;background:#facc15;transform:skewX(-9deg);transform-origin:bottom left}
      #slide .words{position:absolute;left:154px;top:200px;right:60px;text-transform:uppercase;font-family:Anton}
      #slide .row{overflow:hidden}
      #slide .a{font-size:64px;line-height:1.3;color:#cbd5d1}
      #slide .b{font-size:112px;line-height:1.28}
      #slide .c{font:600 34px/1.6 'Barlow Condensed';color:#facc15;text-transform:none}
      #slide img{position:absolute;left:154px;bottom:64px;height:40px}
    </style><div id="slide"><div class="pic"></div><div class="shade"></div><div class="bar"></div>
      <div class="words"><div class="row"><div class="a"></div></div><div class="row"><div class="b"></div></div><div class="row"><div class="c"></div></div></div>
      <img src="data:image/svg+xml;base64,${mark}"></div>`;
    [['.a', first], ['.b', second], ['.c', concept]].forEach(([css, text]) => { document.querySelector(css).textContent = text; });
    // Longer words get smaller letters instead of a second line.
    const big = document.querySelector('.b');
    big.style.whiteSpace = 'nowrap';
    await Promise.all([document.fonts.load('400 112px Anton', first + second), document.fonts.load("600 34px 'Barlow Condensed'", concept), document.querySelector('#slide img').decode()]);
    for (let size = 112; big.scrollWidth > big.clientWidth && size > 60; size -= 4) big.style.fontSize = `${size}px`;
  }, { first, second, concept, picture: await readFile(frame, 'base64'), mark });
  const frames = `${part}-title`;
  await mkdir(frames);
  const moving = 24;
  for (let i = 0; i <= moving; i += 1) {
    await page.evaluate((t) => {
      const ease = (from) => 1 - (1 - Math.max(0, Math.min(1, (t - from) / 0.6))) ** 3;
      document.querySelector('.bar').style.transform = `skewX(-9deg) scaleY(${ease(0)})`;
      ['.a', '.b', '.c'].forEach((css, i) => { document.querySelector(css).style.transform = `translateY(${(1 - ease(0.1 + i * 0.13)) * 105}%)`; });
      document.querySelector('#slide img').style.opacity = ease(0.4);
    }, i / moving);
    await page.screenshot({ path: join(frames, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 95 });
  }
  await page.close();
  const film = `${part}-title.mp4`;
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(frames, '%03d.jpg'), '-vf', `tpad=stop_mode=clone:stop_duration=${TITLE_SECONDS}`,
    '-t', String(TITLE_SECONDS), '-c:v', 'libx264', '-crf', '10', '-pix_fmt', 'yuv420p', film]);
  return film;
}

/** Films one after another, each fading into the next. */
async function joinFilms(parts, file) {
  const FADE = 0.4;
  let at = 0;
  const steps = [];
  for (const [i, part] of parts.entries()) {
    steps.push(`[${i}]settb=AVTB,fps=30,scale=1920:1080,format=yuv420p[p${i}]`);
    if (i) steps.push(`[${i > 1 ? `x${i - 1}` : 'p0'}][p${i}]xfade=transition=fade:duration=${FADE}:offset=${at.toFixed(3)}[x${i}]`);
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', part]);
    at += Number(stdout) - FADE;
  }
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...parts.flatMap((part) => ['-i', part]), '-filter_complex', steps.join(';'),
    '-map', `[x${parts.length - 1}]`, '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-f', 'mp4', file]);
}

/** Between two shots of one film: without the camera's first tilt. */
async function shot(part, first, last) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', part]);
  const from = first ? 0 : 0.95;
  const file = `${part}-shot`;
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', part, '-t', String(Number(stdout) - from - (last ? 0 : 0.2)),
    '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-f', 'mp4', file]);
  return file;
}

async function show(lang, name, portrait) {
  const file = join(work, `${name}-${lang}-${portrait}`);
  const film = SCENES[name];
  const shots = [(film.scene ?? film)(lang, portrait)].flat();
  const parts = shots.map((_, i) => `${file}-${i}`);
  await Promise.all(shots.map((board, i) => save(lang, board, parts[i], portrait)));
  if (film.title) {
    const slide = await title(parts[0], film.title(lang));
    const cut = await Promise.all(parts.map((part, i) => shot(part, i === 0, i === parts.length - 1)));
    await joinFilms([slide, ...cut], file);
  }
  const size = portrait ? '540:-2' : film.title ? '1600:-2' : '1280:-2';
  await encode(film.title ? file : parts[0], `${portrait ? 'phone' : 'show'}-${name}-${lang}`, size, { poster: 1.6, crf: film.title ? 28 : 27 });
}

/** The board on an iPad: add a move, lead two players and the ball with a finger, play. */
async function ipad(lang) {
  const size = { width: 1194, height: 834 };
  const page = await openBoard(lang, touch(NIGHT), { viewport: size, hasTouch: true });
  if (await page.getByTestId('focus-motion').isHidden()) await page.keyboard.press('f');
  await page.getByTestId('focus-motion').waitFor();
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const finger = document.createElement('div');
    finger.id = 'finger';
    finger.style.cssText = 'position:fixed;z-index:2147483647;left:0;top:0;width:58px;height:58px;margin:-29px;border-radius:50%;background:rgba(255,255,255,.42);border:3px solid rgba(255,255,255,.95);box-shadow:0 6px 18px rgba(0,0,0,.45);opacity:0;pointer-events:none';
    document.body.append(finger);
  });
  const input = await page.context().newCDPSession(page);
  const frames = join(work, `touch-${lang}`);
  await mkdir(frames);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  let count = 0;
  const FPS = 25;
  const shoot = async (n = 1) => {
    for (let i = 0; i < n; i += 1) {
      await page.clock.runFor(1000 / FPS);
      const { data } = await input.send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
      await writeFile(join(frames, `${String(count).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'));
      count += 1;
    }
  };
  const finger = (x, y, opacity, scale = 1) => page.evaluate(([x, y, o, s]) => {
    document.getElementById('finger').style.cssText += `;transform:translate(${x}px,${y}px) scale(${s});opacity:${o}`;
  }, [x, y, opacity, scale]);
  // Board pixels to the screen; the board is fitted to the window as in e2e/board-touch-helpers.ts.
  const view = await page.getByTestId('board-viewport').evaluate((board) => {
    const box = board.querySelector('.konvajs-content').getBoundingClientRect();
    const scale = Math.min((board.clientWidth - 16) / 1130, (board.clientHeight - 16) / 760, 2.8) * Number(board.dataset.userZoom);
    return { x: box.left + Number(board.dataset.panX), y: box.top + Number(board.dataset.panY), scale };
  });
  const place = ([d, w]) => [view.x + (40 + d * 10) * view.scale, view.y + (40 + w * 10) * view.scale];
  const touchAt = (type, point) => input.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ x: point[0], y: point[1], id: 1 }] : [] });
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let rest = [640, 690];
  const reach = async (target) => {
    for (let i = 1; i <= 9; i += 1) {
      await finger(...mix(rest, target, ease(i / 9)), Math.min(1, 0.35 + i / 9), 1.15);
      await shoot();
    }
    rest = target;
  };
  const tap = async (id) => {
    const box = await page.getByTestId(id).boundingBox();
    const point = [box.x + box.width / 2, box.y + box.height / 2];
    await reach(point);
    await finger(...point, 1, 0.9);
    await touchAt('touchStart', point);
    await shoot(2);
    await touchAt('touchEnd');
    await finger(...point, 1, 1.15);
    await shoot(5);
  };
  /** From `from` to `to`, bent towards `bend`. */
  const drag = async (from, bend, to) => {
    const [a, b, c] = [from, bend, to].map(place);
    await reach(a);
    await finger(...a, 1, 0.9);
    await touchAt('touchStart', a);
    await shoot(2);
    for (let i = 1; i <= 24; i += 1) {
      const t = ease(i / 24);
      const point = mix(mix(a, b, t), mix(b, c, t), t);
      await touchAt('touchMove', point);
      await finger(...point, 1, 0.9);
      await shoot();
    }
    await touchAt('touchEnd');
    await finger(...c, 1, 1.15);
    rest = c;
    await shoot(4);
  };

  await finger(...rest, 0);
  await shoot(12);
  await tap('motion-add');
  await drag([72, 57], [90, 66], [94, 51]);
  await drag([73, 33], [82, 33], [93, 36]);
  await drag([62, 44.8], [80, 47], [95.8, 52]);
  await tap('view-tilted');
  await finger(...rest, 0);
  for (let i = 0; i < 260; i += 1) {
    await shoot();
    if (await page.getByTestId('show').getAttribute('data-state') === 'ended') break;
  }
  await page.context().close();
  await encode(join(frames, '%04d.jpg'), `ipad-${lang}`, '1194:-2', { inputOptions: ['-framerate', String(FPS)], poster: 3.4, crf: 26 });
}

/** Close-ups of the films: [name, film, second, x, y, width]. */
const DETAILS = [
  ['arms', 'rondo', 1.4, 670, 110, 420],
  ['vision', 'rondo', 1.4, 430, 340, 420],
  ['outline', 'match', 1.4, 440, 90, 560],
  ['caption', 'match', 5, 640, 240, 640],
];
async function details() {
  for (const [name, film, second, x, y, width] of DETAILS) {
    // Only the caption has words in it.
    for (const lang of name === 'caption' ? ['en', 'pl', 'es'] : ['en']) {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(second), '-i', join(OUT, `show-${film}-${lang}.mp4`), '-frames:v', '1',
        '-vf', `crop=${width}:${width * 0.75}:${x}:${y},scale=560:420:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82',
        join(OUT, `detail-${name}${name === 'caption' ? `-${lang}` : ''}.webp`)]);
    }
  }
}

const jobs = [];
for (const lang of LANGS) {
  if (!only || only === 'show') for (const name of Object.keys(SCENES)) if (onlyScene ? onlyScene.split(',').includes(name) : name === 'attract' || !SCENES[name].title) jobs.push(() => show(lang, name, false));
  if (!only || only === 'phone') jobs.push(() => show(lang, 'match', true));
  if (!only || only === 'touch') jobs.push(() => ipad(lang));
}
try {
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
  if (!only || only === 'details') await details();
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}
