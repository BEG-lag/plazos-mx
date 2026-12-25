/**
 * Captura las imágenes del README y graba la demostración con la app publicada
 * (https://beg-lag.github.io/plazos-mx/ o la URL de PLAZOS_URL), en Chrome sin cabeza.
 * Todas las fechas van fijas en el enlace, así que las imágenes se pueden repetir.
 *
 *   npm run screenshots            # capturas en assets/screenshots/
 *   npm run screenshots -- --demo  # además graba assets/demo.mp4 y assets/demo.gif (requiere ffmpeg)
 *
 * Usa el Google Chrome instalado a través de playwright-core (no descarga navegadores).
 * CHROME_PATH permite usar otro Chromium.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Page } from 'playwright-core';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'assets');
const SHOTS = join(OUT, 'screenshots');
const URL = process.env.PLAZOS_URL ?? 'https://beg-lag.github.io/plazos-mx/';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const TFJA = '#a=tfja&p=tfja-demanda&n=tfja-general&f=2026-03-27&c=30&u=habiles';
const AMPARO_VIERNES = '#a=pjf&p=amparo-revision&n=amparo-personal-lista&f=2026-03-20&c=10&u=habiles';

const espera = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function sinErrores(page: Page): Promise<void> {
  const err = await page.locator('.error').count();
  if (err > 0) throw new Error(`La app mostró un error en ${page.url()}`);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (ancho > 0) throw new Error(`Desplazamiento horizontal de ${ancho} px en ${page.url()}`);
}

async function capturas(): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const desk = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
    await desk.goto(URL + TFJA);
    await desk.waitForSelector('.vence');
    await sinErrores(desk);
    await desk.screenshot({ path: join(SHOTS, 'desktop.png') });

    const movil = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await movil.goto(URL + AMPARO_VIERNES);
    await movil.waitForSelector('.vence');
    await sinErrores(movil);
    await movil.locator('#form-root').scrollIntoViewIfNeeded();
    await movil.evaluate(() => {
      window.scrollTo(0, (document.querySelector('#form-root') as HTMLElement).offsetTop - 8);
    });
    await movil.screenshot({ path: join(SHOTS, 'mobile-form.png') });
    await movil.evaluate(() => {
      window.scrollTo(0, (document.querySelector('#res-titulo') as HTMLElement).getBoundingClientRect().top + window.scrollY - 24);
    });
    await movil.screenshot({ path: join(SHOTS, 'mobile-result.png') });
    await movil.evaluate(() => {
      const d = document.querySelector('details');
      if (d) d.open = true;
      window.scrollTo(0, (document.querySelector('.tabla') as HTMLElement).getBoundingClientRect().top + window.scrollY - 60);
    });
    await movil.screenshot({ path: join(SHOTS, 'mobile-breakdown.png') });

    const angosto = await browser.newPage({ viewport: { width: 320, height: 640 } });
    await angosto.goto(URL + TFJA);
    await angosto.waitForSelector('.vence');
    await sinErrores(angosto);
    console.log('Capturas en assets/screenshots/ (sin errores ni desplazamiento horizontal a 1280, 375 y 320 px).');
  } finally {
    await browser.close();
  }
}

async function demo(): Promise<void> {
  const tmp = join(ROOT, '.cache', 'video');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  await page.goto(`${URL}#a=pjf`);
  await page.waitForSelector('.vence');
  await espera(1200);
  await page.selectOption('#f-autoridad', 'tfja');
  await espera(1000);
  await page.selectOption('#f-acto', 'tfja-demanda');
  await espera(800);
  await page.fill('#f-fecha', '2026-03-27');
  await page.locator('#f-fecha').dispatchEvent('change');
  await espera(1800);
  await page.evaluate(() => {
    const d = document.querySelector('details');
    if (d) d.open = true;
  });
  await page.mouse.move(900, 400);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 260);
    await espera(450);
  }
  await espera(1200);
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  await espera(1000);
  await page.selectOption('#f-autoridad', 'impi');
  await espera(700);
  await page.selectOption('#f-acto', 'impi-oposicion');
  await page.fill('#f-fecha', '2026-03-09');
  await page.locator('#f-fecha').dispatchEvent('change');
  await espera(2200);
  await page.selectOption('#f-autoridad', 'pjf');
  await espera(600);
  await page.selectOption('#f-acto', 'amparo-revision');
  await page.fill('#f-fecha', '2026-03-20');
  await page.locator('#f-fecha').dispatchEvent('change');
  await espera(1500);
  await page.evaluate(() => {
    window.scrollTo({ top: (document.querySelector('#res-titulo') as HTMLElement).getBoundingClientRect().top + window.scrollY - 30, behavior: 'smooth' });
  });
  await espera(3200);
  await sinErrores(page);
  await ctx.close();
  await browser.close();
  const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'));
  if (webm === undefined) throw new Error('No se grabó el video');
  const src = join(tmp, webm);
  const mp4 = join(OUT, 'demo.mp4');
  const gif = join(OUT, 'demo.gif');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-movflags', '+faststart', '-an', mp4]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'fps=10,scale=960:-1:flags=lanczos,hqdn3d=3:2:8:8,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', `${gif}.tmp.gif`]);
  renameSync(`${gif}.tmp.gif`, gif);
  console.log('Demostración en assets/demo.mp4 y assets/demo.gif.');
}

await capturas();
if (process.argv.includes('--demo')) await demo();
