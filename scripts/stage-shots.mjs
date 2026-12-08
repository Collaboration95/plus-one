import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = Number(process.env.SHOTS_PORT || 5183);
const BASE_URL = `http://localhost:${PORT}`;
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS_DIR = path.resolve(process.cwd(), 'shots');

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

async function settleFonts(page) {
  for (const frame of page.frames()) {
    try {
      await frame.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => setTimeout(r, 2000)),
          ]);
        }
      });
    } catch {
      // Frame may still be navigating
    }
  }
}

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });
  const { child } = await ensureServer();
  const errors = [];

  let browser;
  try {
    try {
      browser = await chromium.launch({
        executablePath: CHROME_PATH,
        headless: true,
      });
    } catch {
      browser = await chromium.launch({ headless: true });
    }

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const loc = msg.location()?.url || 'page';
        errors.push(`console.error (${loc}): ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on('crash', () => {
      errors.push('page crashed');
    });
    page.on('requestfailed', (req) => {
      const url = req.url();
      const failure = req.failure()?.errorText || 'unknown error';
      if (url.startsWith(BASE_URL) && failure !== 'net::ERR_ABORTED') {
        errors.push(`requestfailed (${url}): ${failure}`);
      }
    });

    await page.goto(`${BASE_URL}/#/stage?autoplay=1&clean=1`, {
      waitUntil: 'networkidle',
    });
    await page.locator('[data-stage-root]').waitFor({ state: 'visible' });
    await settleFonts(page);

    for (const beat of [1, 2, 3, 4, 5, 6]) {
      await page
        .locator(`[data-stage-root][data-beat-done="${beat}"]`)
        .waitFor({ state: 'attached', timeout: 25000 });
      if (beat === 1) {
        await settleFonts(page);
      }
      await page.mouse.move(0, 0);
      await page.waitForTimeout(beat === 5 ? 60 : 120);
      const name = `stage-0${beat}.png`;
      await page.screenshot({ path: path.join(SHOTS_DIR, name) });
      console.log(`saved ${name}`);
    }

    if (errors.length > 0) {
      console.error('Errors detected during stage-shots:');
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
