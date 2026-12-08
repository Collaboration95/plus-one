// Deck capture: the app's shots flow against the live URL at 3x, into pitch/shared/screens.
// Usage: node pitch/tools/capture.mjs [baseUrl] [outDir]
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = process.argv[2] || 'https://plus-one.54-251-104-130.sslip.io';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS_DIR = path.resolve(process.argv[3] || 'pitch/shared/screens');

async function isServerUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerUp(url)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`);
}

async function ensureServer() {
  if (await isServerUp(BASE_URL)) {
    return { child: null, started: false };
  }
  const child = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', '--port', String(PORT), '--strictPort'],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    },
  );
  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });
  await waitForServer(BASE_URL);
  return { child, started: true };
}

async function settle(page) {
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 2000)),
      ]);
    }
  });
  await page.waitForTimeout(250);
}

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });
  const child = null;
  const errors = [];

  let browser;
  try {
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    });

    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });

    const shot = async (name) => {
      await page.mouse.move(0, 0);
      await settle(page);
      const out = path.join(SHOTS_DIR, name);
      await page.screenshot({ path: out });
      console.log(`saved ${name}`);
    };

    // 1. Choose step (teacher selected by default in demo)
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    await shot('01-choose-step.png');

    // 2. Build the +1 Pass
    await page.getByTestId('build-pass').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    await shot('02-build-pass.png');

    // 3. Sent state (demo mode: no navigation)
    await page.getByTestId('send-whatsapp').click();
    await page.getByTestId('see-card').waitFor({ state: 'visible' });
    await shot('03-pass-sent.png');

    // 4. Friend's Wingman card (opened via See their card)
    await page.getByTestId('see-card').click();
    await page.getByTestId('friend-yes').waitFor({ state: 'visible' });
    await shot('04-friend-card.png');

    // 5. Friend taps "I can come"
    await page.getByTestId('friend-yes').click();
    await shot('05-friend-yes.png');

    // 6. Doorway (teacher)
    await page.getByTestId('next-door').click();
    await page.getByTestId('walked-in').waitFor({ state: 'visible' });
    await shot('06-doorway-teacher.png');

    // 7. Clang + reflection (tap rating 3)
    await page.getByTestId('walked-in').click();
    await page.getByTestId('clang').waitFor({ state: 'visible' });
    await page.getByTestId('rating-3').click();
    await shot('07-clang.png');

    // 8. Counsellor doorway (click Done to return to screen 1)
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByTestId('rung-counsellor').waitFor({ state: 'visible' });
    await page.getByTestId('rung-counsellor').click();
    await page.getByRole('button', { name: 'Continue on my own' }).click();
    await page.getByTestId('walked-in').waitFor({ state: 'visible' });
    await shot('08-doorway-counsellor.png');

    // 9. Parent safety question
    await page.getByRole('button', { name: 'Step 1' }).click();
    await page.getByTestId('rung-parent').waitFor({ state: 'visible' });
    await page.getByTestId('rung-parent').click();
    await page.getByRole('button', { name: 'Continue on my own' }).click();
    await page.getByText('Is it safe to tell them?').waitFor({ state: 'visible' });
    await shot('09-doorway-parent.png');

    // 10. Safety sheet overlay
    await page.getByTestId('safety-open').click();
    await page.getByTestId('safety-sheet').waitFor({ state: 'visible' });
    await shot('10-safety-sheet.png');
    await page.getByTestId('safety-back').click();

    // 11. Desktop 1440x900 centred phone frame
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const desktopPage = await desktopContext.newPage();
    desktopPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`desktop console.error: ${msg.text()}`);
      }
    });
    desktopPage.on('pageerror', (err) => {
      errors.push(`desktop pageerror: ${err.message}`);
    });
    await desktopPage.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await desktopPage.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    await settle(desktopPage);
    await desktopPage.screenshot({ path: path.join(SHOTS_DIR, '11-desktop-frame.png') });
    console.log('saved 11-desktop-frame.png');
    await desktopContext.close();

    if (errors.length > 0) {
      console.error('Errors detected during shots:');
      for (const e of errors) console.error(' -', e);
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    if (child) {
      child.kill('SIGTERM');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
