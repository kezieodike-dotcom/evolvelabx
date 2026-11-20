import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { catalog, heroRoutes, heroImagePath } from '../shared/metadata.mjs';

const base = process.argv[2] || 'http://127.0.0.1:3002';
const output = resolve('public/social');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : undefined, headless: true });
const manifest = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  const page = await context.newPage();
  for (const route of heroRoutes) {
    await page.goto(new URL(route, base).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.locator('h1').waitFor();
    const hero = page.locator(route === '/' ? '.hero' : route === '/contact' ? '.contact-layout>div:first-child' : '.page-hero');
    const box = await hero.boundingBox();
    if (!box) throw new Error(`Hero not found: ${route}`);
    const lastIntro = route === '/contact' ? await hero.locator(':scope > :last-child').boundingBox() : null;
    const height = Math.ceil(lastIntro ? lastIntro.y + lastIntro.height + 48 : box.y + box.height);
    const screenshot = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height } });
    const file = heroImagePath(route).split('/').at(-1);
    const path = resolve(output, file);
    await sharp(screenshot).resize(1200, 630, { fit: 'contain', background: '#ffffff' }).jpeg({ quality: 88, mozjpeg: true }).toFile(path);
    manifest.push({ route, title: catalog[route], image: `/social/${file}`, width: 1200, height: 630, source: 'Public page header and hero screenshot' });
    console.log(`Captured ${route} → ${file}`);
  }
  await writeFile(resolve(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
} finally { await browser.close(); }
console.log(`Saved ${manifest.length} real hero screenshots at 1200×630.`);
