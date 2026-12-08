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

const OUT_WEBM = path.join(RAW_DIR, 'stage.webm');
const OUT_JSON = path.join(RAW_DIR, 'stage.json');

async function installRequesterClangObserver(page) {
  return page.evaluate(() => {
    const iframe = document.querySelector('iframe[title="Requester phone"]');
    const doc = iframe?.contentDocument;
    if (!iframe || !doc || !doc.body) return false;

    let fired = false;

    const reportIfLanded = () => {
      if (fired) return true;
      const stageEl = doc.querySelector('[data-testid="clang-stage"][data-clang-phase="landed"]');
      if (!stageEl) return false;
      fired = true;
      const win = doc.defaultView || window;
      win.requestAnimationFrame(() => {
        const iframeRect = iframe.getBoundingClientRect();
        const innerW = iframe.offsetWidth || iframe.contentWindow?.innerWidth || iframeRect.width;
        const innerH = iframe.offsetHeight || iframe.contentWindow?.innerHeight || iframeRect.height;
        const scaleX = innerW > 0 ? iframeRect.width / innerW : 1;
        const scaleY = innerH > 0 ? iframeRect.height / innerH : 1;
        const svg = stageEl.querySelector('svg') || stageEl;
        const r = svg.getBoundingClientRect();
        const box = {
          x: Math.round(iframeRect.left + r.left * scaleX),
          y: Math.round(iframeRect.top + r.top * scaleY),
          w: Math.round(r.width * scaleX),
          h: Math.round(r.height * scaleY),
        };
        if (typeof window.__onStageClangLanded === 'function') {
          window.__onStageClangLanded(box);
        }
      });
      return true;
    };

    if (reportIfLanded()) return true;

    const observer = new MutationObserver(() => {
      if (reportIfLanded()) {
        observer.disconnect();
      }
    });
    observer.observe(doc.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-clang-phase'],
    });
    return true;
  });
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await generateClangWav(CLANG_WAV);
  console.log(`Synthesized ${CLANG_WAV}`);

  const { child } = await ensureServer();
  const tmpVideoDir = await fs.mkdtemp(path.join(os.tmpdir(), 'plus-one-stage-'));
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
    const pageCreatedMs = performance.now();
    const video = page.video();

    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    const targetUrl = `${BASE_URL}/#/stage?autoplay=1&clean=1`;
    console.log(`Recording Stage from ${targetUrl} ...`);

    let clangMs = null;
    let clangSvgBox = null;
    await page.exposeFunction('__onStageClangLanded', (box) => {
      if (clangMs === null) {
        clangMs = performance.now();
        clangSvgBox = box;
      }
    });

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    // Hide in-page Stage label so compose.mjs renders one consistent 26 px overlay across title, stage, and end cards
    await page.addStyleTag({
      content: '.stage-demo-label { visibility: hidden !important; }',
    });
    await page.mouse.move(0, 0);

    await page
      .locator('[data-stage-root][data-opening-ready="1"]')
      .waitFor({ state: 'attached', timeout: 20000 });
    await settleFonts(page);
    const openingReadyMs = performance.now();

    // Attach MutationObserver + rAF watcher inside requester iframe for exact CLANG impact capture
    const attached = await installRequesterClangObserver(page);
    if (!attached) {
      throw new Error('Could not attach MutationObserver to Requester phone iframe');
    }

    await page
      .locator('[data-stage-root][data-beat-done="6"]')
      .waitFor({ state: 'attached', timeout: 60000 });
    const beat6DoneMs = performance.now();

    // Hold 4.7 s after beat 6 done (Stage finishes at ~34.5 s; composed demo ~37.5 s)
    await page.waitForTimeout(4700);

    const endMs = performance.now();
    const rawPath = await video.path();
    await context.close();

    await moveFile(rawPath, OUT_WEBM);
    const probe = await probeMedia(OUT_WEBM);

    // Anchor timestamps against the end of the finalized WebM to eliminate startup-frame skew
    const webmDur = probe.duration;
    const toVideoSec = (ms) => {
      const fromEnd = webmDur - (endMs - ms) / 1000;
      return Math.max(0, Math.min(webmDur, fromEnd));
    };

    const trimStart = roundSec(toVideoSec(openingReadyMs));
    const beat6DoneAt = roundSec(toVideoSec(beat6DoneMs));
    const clangAt = clangMs !== null ? roundSec(toVideoSec(clangMs)) : null;

    if (clangAt === null) {
      throw new Error('Did not detect [data-testid="clang-stage"][data-clang-phase="landed"] during Stage recording');
    }

    const meta = {
      clangAt,
      clangSvgBox,
      trimStart,
      beat6DoneAt,
      duration: roundSec(webmDur),
      fromPageCreateSec: {
        openingReady: roundSec((openingReadyMs - pageCreatedMs) / 1000),
        clangAt: roundSec((clangMs - pageCreatedMs) / 1000),
        end: roundSec((endMs - pageCreatedMs) / 1000),
      },
    };

    await fs.writeFile(OUT_JSON, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

    console.log(`Saved ${OUT_WEBM} (${probe.width}x${probe.height}, ${meta.duration}s)`);
    console.log(`Saved ${OUT_JSON} (trimStart=${meta.trimStart}s, clangAt=${meta.clangAt}s)`);

    if (errors.length > 0) {
      console.warn('Warnings during Stage recording:');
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
