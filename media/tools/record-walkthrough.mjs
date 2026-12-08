import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  BASE_URL,
  CLANG_WAV,
  RAW_DIR,
  VIEWPORT,
  ensureServer,
  launchBrowser,
  moveFile,
  probeMedia,
  roundSec,
  settleFonts,
} from './lib.mjs';
import { generateClangWav } from './make-clang.mjs';

const OUT_WEBM = path.join(RAW_DIR, 'walkthrough.webm');
const OUT_JSON = path.join(RAW_DIR, 'walkthrough.json');
const OUT_META = path.join(RAW_DIR, 'walkthrough-meta.json');

async function isClangWordVisible(page) {
  try {
    return await page.evaluate(() => {
      const word = document.querySelector('[data-testid="clang-word"]');
      if (!word) return false;
      const rect = word.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const style = window.getComputedStyle(word);
      return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    });
  } catch {
    return false;
  }
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await generateClangWav(CLANG_WAV);

  const { child } = await ensureServer();
  const tmpVideoDir = await fs.mkdtemp(path.join(os.tmpdir(), 'plus-one-walkthrough-'));
  let browser;

  try {
    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      recordVideo: {
        dir: tmpVideoDir,
        size: VIEWPORT,
      },
    });

    const page = await context.newPage();
    const video = page.video();

    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    const startUrl = `${BASE_URL}/?demo=1&clean=1#/`;
    console.log(`Recording Walkthrough from ${startUrl} ...`);
    await page.goto(startUrl, { waitUntil: 'domcontentloaded' });
    // Anchor video t=0 to the first painted frame of the navigated page
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    const videoZeroMs = performance.now() - 40;

    await page.getByTestId('rung-teacher').waitFor({ state: 'visible', timeout: 15000 });
    await settleFonts(page);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    const readyMs = performance.now();

    const rawEvents = [];
    let clangMs = null;
    let posterMs = null;

    async function highlightAndTap(testId, label, opts = {}) {
      const { holdBefore = 450, calloutMs = 1200, holdAfter = 500 } = opts;
      const loc = page.getByTestId(testId);
      await loc.waitFor({ state: 'visible', timeout: 15000 });
      await loc.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      if (holdBefore > 0) await page.waitForTimeout(holdBefore);

      const box = await loc.boundingBox();
      if (!box) {
        throw new Error(`Could not read bounding box for [data-testid="${testId}"]`);
      }

      const startMs = performance.now();
      rawEvents.push({
        _ms: startMs,
        label,
        x: Math.round(box.x),
        y: Math.round(box.y),
        w: Math.round(box.width),
        h: Math.round(box.height),
      });

      // Keep the target on-screen for the entire 1.2 s callout, then click cleanly right after
      await page.waitForTimeout(calloutMs + 60);
      await loc.click();
      await page.mouse.move(0, 0);
      if (holdAfter > 0) await page.waitForTimeout(holdAfter);
    }

    // 1. Choose teacher
    await highlightAndTap('rung-teacher', 'Choose a first step', {
      holdBefore: 800,
      calloutMs: 1200,
      holdAfter: 500,
    });

    // 2. Make a +1 Pass
    await highlightAndTap('build-pass', 'Make a +1 Pass', {
      holdBefore: 350,
      calloutMs: 1200,
      holdAfter: 600,
    });
    await page.getByTestId('pass-preview').waitFor({ state: 'visible', timeout: 10000 });

    // 3. Open WhatsApp
    await highlightAndTap('send-whatsapp', 'Open WhatsApp', {
      holdBefore: 800,
      calloutMs: 1200,
      holdAfter: 500,
    });
    await page.getByTestId('sent-confirm').waitFor({ state: 'visible', timeout: 10000 });

    // 4. I sent it
    await highlightAndTap('sent-confirm', 'Tap: I sent it', {
      holdBefore: 600,
      calloutMs: 1200,
      holdAfter: 700,
    });
    await page.getByTestId('friend-coming').waitFor({ state: 'visible', timeout: 10000 });

    // 5. Simulate friend reply arriving via BroadcastChannel
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const ch = new BroadcastChannel('plus-one');
      ch.postMessage({ type: 'friend-reply', yes: true });
      ch.close();
    });
    await page.getByTestId('requester-friend-reply').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(1000);

    // 6. My friend is coming -> Doorway
    await highlightAndTap('friend-coming', 'My friend is coming', {
      holdBefore: 350,
      calloutMs: 1200,
      holdAfter: 500,
    });
    await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 10000 });

    // Pause on Doorway screen so viewer sees the scene + first line
    await page.waitForTimeout(1000);

    // 7. I spoke to my teacher -> Clang
    await highlightAndTap('walked-in', 'I spoke to my teacher', {
      holdBefore: 350,
      calloutMs: 1200,
      holdAfter: 0,
    });

    // Poll for CLANG! impact immediately
    const clangDeadline = performance.now() + 5000;
    while (performance.now() < clangDeadline) {
      if (await isClangWordVisible(page)) {
        clangMs = performance.now();
        break;
      }
      await new Promise((r) => setTimeout(r, 20));
    }

    // Wait for reflection card to finish revealing
    await page.getByTestId('rating-3').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(1000);

    // 8. Rating 3 -> 8 -> 3 result
    await highlightAndTap('rating-3', 'Rate how awkward it felt', {
      holdBefore: 350,
      calloutMs: 1200,
      holdAfter: 400,
    });
    const resultLoc = page.getByTestId('big-result');
    await resultLoc.waitFor({ state: 'visible', timeout: 10000 });
    await resultLoc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    posterMs = performance.now();
    await page.waitForTimeout(1000);

    // 9. Safety sheet opened and closed
    await highlightAndTap('safety-open', 'Talk to a person now', {
      holdBefore: 300,
      calloutMs: 1200,
      holdAfter: 500,
    });
    await page.getByTestId('safety-sheet').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(1400);

    await highlightAndTap('safety-back', 'Close safety sheet', {
      holdBefore: 300,
      calloutMs: 1200,
      holdAfter: 450,
    });
    await page.getByTestId('safety-sheet').waitFor({ state: 'hidden', timeout: 10000 });
    await page.waitForTimeout(350);

    // 10. Friend's Wingman card (#/friend) — instant hash switch, zero reload flash
    await page.evaluate(() => {
      window.location.hash = '#/friend';
    });
    await page.getByTestId('friend-yes').waitFor({ state: 'visible', timeout: 10000 });
    await settleFonts(page);
    await page.waitForTimeout(1100);

    await highlightAndTap('friend-yes', 'Friend taps: I can come', {
      holdBefore: 350,
      calloutMs: 1200,
      holdAfter: 2000,
    });
    await page.getByTestId('friend-reply-card').waitFor({ state: 'visible', timeout: 10000 });

    const rawPath = await video.path();
    await page.close();
    await context.close();

    await moveFile(rawPath, OUT_WEBM);
    const probe = await probeMedia(OUT_WEBM);
    const webmDur = probe.duration;

    const toVideoSec = (ms) => {
      const sec = (ms - videoZeroMs) / 1000;
      return roundSec(Math.max(0, Math.min(webmDur, sec)));
    };

    const callouts = rawEvents.map(({ _ms, label, x, y, w, h }) => ({
      t: toVideoSec(_ms),
      label,
      x,
      y,
      w,
      h,
    }));

    const meta = {
      trimStart: toVideoSec(readyMs),
      clangAt: clangMs !== null ? toVideoSec(clangMs) : null,
      posterAt: posterMs !== null ? toVideoSec(posterMs) : roundSec(Math.max(0, webmDur - 2)),
      duration: roundSec(webmDur),
    };

    await fs.writeFile(OUT_JSON, `${JSON.stringify(callouts, null, 2)}\n`, 'utf8');
    await fs.writeFile(OUT_META, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

    console.log(`Saved ${OUT_WEBM} (${probe.width}x${probe.height}, ${meta.duration}s)`);
    console.log(`Saved ${OUT_JSON} (${callouts.length} callouts)`);
    console.log(`Saved ${OUT_META} (trimStart=${meta.trimStart}s, clangAt=${meta.clangAt}s)`);

    if (errors.length > 0) {
      console.warn('Warnings during Walkthrough recording:');
      for (const e of errors) console.warn(' -', e);
    }
  } finally {
    if (browser) await browser.close();
    if (child) child.kill('SIGTERM');
    await fs.rm(tmpVideoDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
