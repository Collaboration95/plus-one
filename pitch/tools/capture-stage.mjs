// Captures the Stage view (two phones side by side) at 1920x1080 into pitch/shared/stage/.
// Usage: node pitch/tools/capture-stage.mjs [baseUrl]
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const BASE = process.argv[2] || 'https://plus-one.54-251-104-130.sslip.io';
const OUT = 'pitch/shared/stage';
await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
await page.goto(`${BASE}/?clean=1#/stage?autoplay=1&clean=1`, { waitUntil: 'networkidle' });
for (let i = 0; i < 12; i++) { await page.waitForTimeout(2500); await page.screenshot({ path: `${OUT}/stage-${String(i).padStart(2,'0')}.png` }); }
await browser.close();
console.log('stage frames saved');
