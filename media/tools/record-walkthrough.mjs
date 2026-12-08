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
const CLANG_IMPACT_TIMEOUT_MS = 15000;

async function installClangObserver(page) {
  await page.evaluate(() => {
    let fired = false;

    const reportIfLanded = () => {
      if (fired) return true;
      const stageEl = document.querySelector(
        '[data-testid="clang-stage"][data-clang-phase="landed"]',
      );
      if (!stageEl) return false;
      fired = true;
      window.requestAnimationFrame(() => {
        const svg = stageEl.querySelector('svg') || stageEl;
        const r = svg.getBoundingClientRect();
        const box = {
          x: Math.round(r.left),
          y: Math.round(r.top),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
        if (typeof window.__onWalkthroughClangLanded === 'function') {
          window.__onWalkthroughClangLanded(box);
        }
      });
      return true;
    };

    if (reportIfLanded()) return;

    const observer = new MutationObserver(() => {
      if (reportIfLanded()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-clang-phase'],
    });
  });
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
    let clangSvgBox = null;
    let posterMs = null;

    let resolveClangPromise;
    const clangLandedPromise = new Promise((resolve) => {
      resolveClangPromise = resolve;
    });
    await page.exposeFunction('__onWalkthroughClangLanded', (box) => {
      if (clangMs === null) {
        clangMs = performance.now();
        clangSvgBox = box;
        resolveClangPromise({ clangMs, clangSvgBox });
      }
    });

    async function highlightLocator(loc, label, opts = {}) {
      const {
        holdBefore = 500,
        calloutMs = 1500,
        holdAfter = 600,
        click = true,
        extra = {},
      } = opts;
      await loc.waitFor({ state: 'visible', timeout: 15000 });
      await loc.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      if (holdBefore > 0) await page.waitForTimeout(holdBefore);

      const box = await loc.boundingBox();
      if (!box || box.width <= 0 || box.height <= 0) {
        throw new Error(`Could not read valid bounding box for callout "${label}"`);
      }

      const startMs = performance.now();
      rawEvents.push({
        _ms: startMs,
        duration: roundSec(calloutMs / 1000),
        label,
        x: Math.round(box.x),
        y: Math.round(box.y),
        w: Math.round(box.width),
        h: Math.round(box.height),
        ...extra,
      });

      // Keep the target on-screen for the entire callout window, then tap cleanly if requested
      await page.waitForTimeout(calloutMs + 60);
      if (click) {
        await loc.click();
        await page.mouse.move(0, 0);
      }
      if (holdAfter > 0) await page.waitForTimeout(holdAfter);
    }

    async function highlightAndTap(testId, label, opts = {}) {
      return highlightLocator(page.getByTestId(testId), label, { ...opts, click: true });
    }

    // Hold opening Choose screen briefly so viewer sees the step options
    await page.waitForTimeout(900);

    // 1. Choose teacher
    await highlightAndTap('rung-teacher', 'Choose a first step', {
      holdBefore: 600,
      calloutMs: 1500,
      holdAfter: 700,
    });

    // 2. Make a +1 Pass
    await highlightAndTap('build-pass', 'Make a +1 Pass', {
      holdBefore: 500,
      calloutMs: 1500,
      holdAfter: 900,
    });
    await page.getByTestId('pass-preview').waitFor({ state: 'visible', timeout: 10000 });

    // 3. Open WhatsApp
    await highlightAndTap('send-whatsapp', 'Open WhatsApp', {
      holdBefore: 1100,
      calloutMs: 1500,
      holdAfter: 700,
    });
    await page.getByTestId('sent-confirm').waitFor({ state: 'visible', timeout: 10000 });

    // 4. I sent it
    await highlightAndTap('sent-confirm', 'Tap: I sent it', {
      holdBefore: 900,
      calloutMs: 1500,
      holdAfter: 800,
    });
    await page.getByTestId('friend-coming').waitFor({ state: 'visible', timeout: 10000 });

    // 5. Simulate friend reply arriving via BroadcastChannel and highlight the reply bubble
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      const ch = new BroadcastChannel('plus-one');
      ch.postMessage({ type: 'friend-reply', yes: true });
      ch.close();
    });
    const friendReplyLoc = page.getByTestId('requester-friend-reply');
    await friendReplyLoc.waitFor({ state: 'visible', timeout: 10000 });
    await highlightLocator(friendReplyLoc, 'Friend replies in chat', {
      holdBefore: 500,
      calloutMs: 1600,
      holdAfter: 900,
      click: false,
    });

    // 6. My friend is coming -> Doorway
    await highlightAndTap('friend-coming', 'My friend is coming', {
      holdBefore: 400,
      calloutMs: 1500,
      holdAfter: 700,
    });
    await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 10000 });

    // Pause on Doorway screen so viewer reads "Cher, got a minute?"
    await page.waitForTimeout(1800);

    // 7. Open practice drawer to show "AI practice · not a real person" (DO NOT TYPE anything)
    const drawerTrigger = page.locator('.drawer-trigger');
    await highlightLocator(drawerTrigger, 'Optional practice drawer', {
      holdBefore: 400,
      calloutMs: 1500,
      holdAfter: 500,
      click: true,
    });
    const drawerNote = page.locator('.drawer-note');
    await drawerNote.waitFor({ state: 'visible', timeout: 10000 });
    await highlightLocator(drawerNote, 'AI practice · not a real person', {
      holdBefore: 400,
      calloutMs: 1800,
      holdAfter: 900,
      click: false,
    });
    // Close drawer cleanly before tapping completion (nothing typed)
    await drawerTrigger.click();
    await drawerNote.waitFor({ state: 'hidden', timeout: 10000 });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(600);

    // 8. I spoke to my teacher -> Clang (attach MutationObserver + rAF before tap)
    await installClangObserver(page);
    await highlightAndTap('walked-in', 'I spoke to my teacher', {
      holdBefore: 400,
      calloutMs: 1500,
      holdAfter: 0,
    });

    await Promise.race([
      clangLandedPromise,
      new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(
              new Error(
                `Walkthrough recording failed: CLANG impact DOM signal ([data-clang-phase="landed"]) did not arrive within ${CLANG_IMPACT_TIMEOUT_MS}ms`,
              ),
            ),
          CLANG_IMPACT_TIMEOUT_MS,
        ),
      ),
    ]);

    // Wait for reflection card & rating grid to finish revealing after impact + 700ms
    await page.locator('[data-testid="reflection-card"].is-visible').waitFor({
      state: 'visible',
      timeout: 10000,
    });
    await page.getByTestId('rating-3').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(1800);

    // 9. Rating 3 -> ring 3 and route connector cleanly below the 1–10 rating grid
    const rating3Loc = page.getByTestId('rating-3');
    const rating4Loc = page.getByTestId('rating-4');
    const ratingGridLoc = page.locator('.rating-grid');
    await rating3Loc.scrollIntoViewIfNeeded();
    const [box3, box4, gridBox] = await Promise.all([
      rating3Loc.boundingBox(),
      rating4Loc.boundingBox(),
      ratingGridLoc.boundingBox(),
    ]);
    if (!box3 || !box4 || !gridBox) {
      throw new Error('Could not measure rating grid geometry for rating-3 callout');
    }
    const gutterX = Math.round((box3.x + box3.width + box4.x) / 2);
    const belowY = Math.round(gridBox.y + gridBox.height + 18);

    await highlightLocator(rating3Loc, 'Rate how awkward it felt', {
      holdBefore: 500,
      calloutMs: 1600,
      holdAfter: 450,
      click: true,
      extra: {
        route: 'below',
        gutterX,
        belowY,
      },
    });
    const resultLoc = page.getByTestId('big-result');
    await resultLoc.waitFor({ state: 'visible', timeout: 10000 });
    await resultLoc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    posterMs = performance.now();

    const fictionalLoc = page.locator('[data-testid="fictional-bars"] .fictional-plain');
    await highlightLocator(fictionalLoc, 'Fictional example', {
      holdBefore: 250,
      calloutMs: 1800,
      holdAfter: 650,
      click: false,
      extra: { fontSize: 24 },
    });

    // 10. Safety sheet opened ("Talk to a person now", 995 first), held >= 3 s, then closed
    await highlightAndTap('safety-open', 'Talk to a person now', {
      holdBefore: 400,
      calloutMs: 1500,
      holdAfter: 500,
    });
    const safetySheet = page.getByTestId('safety-sheet');
    await safetySheet.waitFor({ state: 'visible', timeout: 10000 });
    const safetyOpenedAt = performance.now();

    const firstSafetyRow = safetySheet.locator('.safety-row').first();
    const firstRowText = (await firstSafetyRow.textContent()) || '';
    if (!firstRowText.includes('995')) {
      throw new Error(`Expected 995 first in safety sheet, got: ${JSON.stringify(firstRowText)}`);
    }

    await highlightLocator(firstSafetyRow, '995 emergency first', {
      holdBefore: 700,
      calloutMs: 1800,
      holdAfter: 900,
      click: false,
    });

    // Guarantee safety sheet stays visibly held for >= 3.0 s before closing
    const minSafetyHoldRemaining = Math.max(0, 3200 - (performance.now() - safetyOpenedAt));
    if (minSafetyHoldRemaining > 0) {
      await page.waitForTimeout(Math.ceil(minSafetyHoldRemaining));
    }

    await highlightAndTap('safety-back', 'Close safety sheet', {
      holdBefore: 350,
      calloutMs: 1500,
      holdAfter: 550,
    });
    await safetySheet.waitFor({ state: 'hidden', timeout: 10000 });
    await page.waitForTimeout(450);

    // 11. Friend's Wingman card (#/friend) -> friend taps "I can come" -> highlight friend's reply
    await page.evaluate(() => {
      window.location.hash = '#/friend';
    });
    await page.getByTestId('friend-yes').waitFor({ state: 'visible', timeout: 10000 });
    await settleFonts(page);
    await page.waitForTimeout(1800);

    await highlightAndTap('friend-yes', 'Friend taps: I can come', {
      holdBefore: 450,
      calloutMs: 1500,
      holdAfter: 700,
    });
    const friendReplyCard = page.getByTestId('friend-reply-card');
    await friendReplyCard.waitFor({ state: 'visible', timeout: 10000 });
    const friendGuidanceLoc = page.getByTestId('friend-guidance');
    await friendGuidanceLoc.waitFor({ state: 'visible', timeout: 10000 });

    await highlightLocator(friendReplyCard, "Friend's ready-to-send reply", {
      holdBefore: 450,
      calloutMs: 1800,
      holdAfter: 450,
      click: false,
    });

    await highlightLocator(friendGuidanceLoc, 'Walk beside them · let them decide', {
      holdBefore: 250,
      calloutMs: 2000,
      holdAfter: 1200,
      click: false,
      extra: { fontSize: 24 },
    });

    const rawPath = await video.path();
    await page.close();
    await context.close();

    await moveFile(rawPath, OUT_WEBM);
    const probe = await probeMedia(OUT_WEBM);
    const webmDur = probe.duration;

    if (clangMs === null) {
      throw new Error('Walkthrough recording failed: clangMs was never recorded');
    }

    const toVideoSec = (ms) => {
      const sec = (ms - videoZeroMs) / 1000;
      return roundSec(Math.max(0, Math.min(webmDur, sec)));
    };

    const callouts = rawEvents.map(({ _ms, ...rest }) => ({
      t: toVideoSec(_ms),
      ...rest,
    }));

    const meta = {
      trimStart: toVideoSec(readyMs),
      clangAt: toVideoSec(clangMs),
      clangSvgBox,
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
