import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = process.cwd();
const HTML_PATH = path.resolve(ROOT, 'docs/architecture.html');
const OUT_PATH = path.resolve(ROOT, 'docs/images/architecture.png');

async function main() {
  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1600, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });

    const url = `${pathToFileURL(HTML_PATH).href}?capture=1`;
    await page.goto(url, { waitUntil: 'networkidle' });

    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 4000)),
        ]);
      }
    });
    await page.waitForTimeout(200);

    await page.screenshot({
      path: OUT_PATH,
      clip: { x: 0, y: 0, width: 1600, height: 900 },
    });

    console.log(`saved ${path.relative(ROOT, OUT_PATH)} (1600x900 @2x)`);

    if (errors.length > 0) {
      console.error('Errors detected during render:');
      for (const e of errors) console.error(' -', e);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
