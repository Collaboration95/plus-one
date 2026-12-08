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

async function checkOpeningShot(page, label, errors) {
  await page
    .locator('[data-stage-root][data-opening-ready="1"]')
    .waitFor({ state: 'attached', timeout: 15000 });
  const leftFrame = page.frameLocator('iframe[title="Requester phone"]');
  await leftFrame.locator('[data-testid="send-whatsapp"]').waitFor({ state: 'visible', timeout: 10000 });
  const metrics = await page.evaluate(() => {
    const iframe = document.querySelector('iframe[title="Requester phone"]');
    const doc = iframe?.contentDocument;
    if (!doc) return null;
    const btn = doc.querySelector('[data-testid="send-whatsapp"]');
    const footer = doc.querySelector('.phone-footer');
    if (!btn || !footer) return null;
    const btnRect = btn.getBoundingClientRect();
    const footerRect = footer.getBoundingClientRect();
    return {
      btnTop: Math.round(btnRect.top),
      btnBottom: Math.round(btnRect.bottom),
      btnHeight: Math.round(btnRect.height),
      footerTop: Math.round(footerRect.top),
      gapAboveFooter: Math.round(footerRect.top - btnRect.bottom),
    };
  });
  if (!metrics) {
    errors.push(`${label}: could not measure Open WhatsApp button in requester iframe`);
    return;
  }
  if (metrics.btnHeight < 48) {
    errors.push(`${label}: Open WhatsApp height is ${metrics.btnHeight}px (expected >= 48px)`);
  }
  if (metrics.gapAboveFooter < 12) {
    errors.push(
      `${label}: Open WhatsApp gap above footer is ${metrics.gapAboveFooter}px (expected >= 12px): ${JSON.stringify(metrics)}`,
    );
  }
}

async function checkStartButtonLayout(page, label, errors) {
  const result = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="stage-play"]');
    if (!btn) return { missing: true };
    const btnRect = btn.getBoundingClientRect();
    const style = window.getComputedStyle(btn);
    const fontSize = Number.parseFloat(style.fontSize || '0');
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Expand pill rect by 4px bottom for drop-shadow safety check
    const pill = {
      left: btnRect.left,
      right: btnRect.right,
      top: btnRect.top,
      bottom: btnRect.bottom + 4,
    };

    const overlaps = (a, b) =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    const obstacles = [...document.querySelectorAll('.stage-bezel, .stage-role-label')];
    const hits = [];
    for (const el of obstacles) {
      const r = el.getBoundingClientRect();
      if (overlaps(pill, r)) {
        hits.push({
          cls: el.className,
          text: el.textContent?.trim() || '',
          rect: {
            left: Math.round(r.left),
            top: Math.round(r.top),
            right: Math.round(r.right),
            bottom: Math.round(r.bottom),
          },
        });
      }
    }

    return {
      missing: false,
      fontSize,
      outOfBounds: pill.left < 0 || pill.top < 0 || pill.right > vw || pill.bottom > vh,
      pill: {
        left: Math.round(pill.left),
        top: Math.round(pill.top),
        right: Math.round(pill.right),
        bottom: Math.round(pill.bottom),
      },
      hits,
    };
  });

  if (result.missing) {
    errors.push(`${label}: Start demo with sound button not found`);
    return;
  }
  if (result.fontSize < 24) {
    errors.push(`${label}: Start button fontSize is ${result.fontSize}px (expected >= 24px)`);
  }
  if (result.outOfBounds) {
    errors.push(`${label}: Start button out of viewport bounds: ${JSON.stringify(result.pill)}`);
  }
  if (result.hits.length > 0) {
    errors.push(
      `${label}: Start button overlaps phone/label: pill=${JSON.stringify(result.pill)} hits=${JSON.stringify(result.hits)}`,
    );
  }
}

async function checkFriendPaneEmpty(page, label, errors) {
  const info = await page.evaluate(() => {
    const iframe = document.querySelector('iframe[title="Friend phone"]');
    const doc = iframe?.contentDocument;
    if (!doc) return { ready: false };
    const chat = doc.querySelector('[data-testid="friend-chat"]');
    if (!chat) return { ready: false };
    const text = (chat.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      ready: true,
      hasIncomingPass: Boolean(doc.querySelector('[data-testid="friend-incoming-pass"]')),
      hasOutgoingReply: Boolean(doc.querySelector('[data-testid="friend-outgoing-reply"]')),
      hasWaitScene: Boolean(doc.querySelector('[data-testid="friend-wait-scene"]')),
      hasWaitBubble: Boolean(doc.querySelector('[data-testid="friend-wait-bubble"]')),
      hasDoneBubble: Boolean(doc.querySelector('[data-testid="friend-done-bubble"]')),
      hasMiloMoment: Boolean(doc.querySelector('[data-testid="friend-milo-moment"]')),
      text,
    };
  });

  if (!info.ready) {
    errors.push(`${label}: Friend chat did not mount`);
    return;
  }
  if (
    info.hasIncomingPass ||
    info.hasOutgoingReply ||
    info.hasWaitScene ||
    info.hasWaitBubble ||
    info.hasDoneBubble ||
    info.hasMiloMoment
  ) {
    errors.push(`${label}: Friend pane not empty before pass-sent: ${JSON.stringify(info)}`);
  }
  const forbidden = ['I can come', 'Where should we meet', "can't come", "I'll wait here", 'Done.'];
  for (const snippet of forbidden) {
    if (info.text.includes(snippet)) {
      errors.push(`${label}: Friend pane unexpectedly contains reply text ${JSON.stringify(snippet)}`);
    }
  }
}

async function checkDemoLabelSize(page, label, errors) {
  const size = await page.evaluate(() => {
    const el = document.querySelector('.stage-demo-label');
    if (!el) return null;
    const style = window.getComputedStyle(el);
    return Number.parseFloat(style.fontSize || '0');
  });
  if (size === null) {
    errors.push(`${label}: .stage-demo-label not found`);
  } else if (size < 24) {
    errors.push(`${label}: .stage-demo-label fontSize is ${size}px (expected >= 24px)`);
  }
}

async function checkInteractiveStartNoFlash(page, errors) {
  // Click "Start demo with sound" and sample requester iframe for 400ms to confirm
  // the Choose screen (rung-teacher) NEVER flashes visible.
  await page.getByTestId('stage-play').click();
  const flashCheck = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let chooseFlashed = false;
        let samples = 0;
        const start = performance.now();
        const tick = () => {
          samples += 1;
          const iframe = document.querySelector('iframe[title="Requester phone"]');
          const iframeStyle = iframe ? window.getComputedStyle(iframe) : null;
          const iframeVisible = iframeStyle ? Number.parseFloat(iframeStyle.opacity || '1') > 0 : false;
          const doc = iframe?.contentDocument;
          if (iframeVisible && doc?.querySelector('[data-testid="rung-teacher"]')) {
            chooseFlashed = true;
          }
          if (performance.now() - start >= 450) {
            resolve({ chooseFlashed, samples });
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  if (flashCheck.chooseFlashed) {
    errors.push(`Start demo with sound flashed Choose screen (${flashCheck.samples} frames sampled)`);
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

    // Opening shot in interactive /#/stage start view (1920x1080)
    await page.goto(`${BASE_URL}/#/stage`, { waitUntil: 'networkidle' });
    await page.locator('[data-stage-root]').waitFor({ state: 'visible' });
    await checkOpeningShot(page, 'interactive opening shot (1920x1080)', errors);
    await checkFriendPaneEmpty(page, 'interactive initial load', errors);
    await checkStartButtonLayout(page, '1920x1080 start button', errors);
    await checkDemoLabelSize(page, '1920x1080 interactive demo label', errors);
    await settleFonts(page);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(SHOTS_DIR, 'stage-00.png') });
    console.log('saved stage-00.png');

    // Verify Start button placement & legibility at 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(150);
    await checkStartButtonLayout(page, '1440x900 start button', errors);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(100);

    // Verify clicking "Start demo with sound" never flashes the Choose screen
    await checkInteractiveStartNoFlash(page, errors);

    // Open a second idle Stage tab to verify cross-tab run isolation while tab 1 autoplays
    const idleTab = await context.newPage();
    idleTab.on('pageerror', (err) => errors.push(`idleTab pageerror: ${err.message}`));
    idleTab.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`idleTab console.error: ${msg.text()}`);
      }
    });
    await idleTab.goto(`${BASE_URL}/#/stage`, { waitUntil: 'networkidle' });
    await idleTab.locator('[data-stage-root][data-opening-ready="1"]').waitFor({ state: 'attached', timeout: 15000 });
    await checkFriendPaneEmpty(idleTab, 'second Stage tab before tab 1 autoplay', errors);

    // Autoplay clean 6-beat capture
    await page.goto(`${BASE_URL}/#/stage?autoplay=1&clean=1`, {
      waitUntil: 'networkidle',
    });
    await page.locator('[data-stage-root]').waitFor({ state: 'visible' });
    await checkOpeningShot(page, 'autoplay opening shot', errors);
    await checkDemoLabelSize(page, '1920x1080 autoplay demo label', errors);
    await settleFonts(page);

    // Track "Did you send it?" hold duration (>= 1500ms) and friend accept guidance
    // legibility (>= 24px rendered) & hold duration (>= 2000ms) during live autoplay
    await page.evaluate(() => {
      window.__stageMetrics = {
        confirmShownAt: null,
        confirmHiddenAt: null,
        guidanceShownAt: null,
        guidanceHiddenAt: null,
        guidanceRenderedPx: null,
      };
      const poll = () => {
        const m = window.__stageMetrics;
        const leftIframe = document.querySelector('iframe[title="Requester phone"]');
        const rightIframe = document.querySelector('iframe[title="Friend phone"]');
        const leftDoc = leftIframe?.contentDocument;
        const rightDoc = rightIframe?.contentDocument;

        const confirmBtn = leftDoc?.querySelector('[data-testid="sent-confirm"]');
        if (confirmBtn && m.confirmShownAt === null) {
          m.confirmShownAt = performance.now();
        } else if (!confirmBtn && m.confirmShownAt !== null && m.confirmHiddenAt === null) {
          m.confirmHiddenAt = performance.now();
        }

        const guidanceLine = rightDoc?.querySelector('.friend-guidance-line');
        if (guidanceLine) {
          if (m.guidanceShownAt === null) {
            m.guidanceShownAt = performance.now();
          }
          if (m.guidanceRenderedPx === null && rightIframe) {
            const scaleEl = rightIframe.closest('.stage-iframe-scale');
            const rect = rightIframe.getBoundingClientRect();
            const scale = rect.width / 390;
            const fs = Number.parseFloat(
              rightDoc.defaultView?.getComputedStyle(guidanceLine).fontSize || '0',
            );
            m.guidanceRenderedPx = Math.round(fs * (scaleEl ? scale : 1) * 10) / 10;
          }
        } else if (m.guidanceShownAt !== null && m.guidanceHiddenAt === null) {
          m.guidanceHiddenAt = performance.now();
        }
      };
      window.__stageMetricsTimer = window.setInterval(poll, 30);
    });

    for (const beat of [1, 2, 3, 4, 5, 6]) {
      await page
        .locator(`[data-stage-root][data-beat-done="${beat}"]`)
        .waitFor({ state: 'attached', timeout: 30000 });
      if (beat === 1) {
        await settleFonts(page);
      }
      if (beat === 3) {
        const captionText = (await page.getByTestId('stage-caption').textContent())?.trim();
        if (captionText !== 'Her friend replies in chat.') {
          errors.push(
            `Beat 3 caption expected "Her friend replies in chat.", got ${JSON.stringify(captionText)}`,
          );
        }
        const bothRepliesVisible = await page.evaluate(() => {
          const leftDoc = document.querySelector('iframe[title="Requester phone"]')?.contentDocument;
          const rightDoc = document.querySelector('iframe[title="Friend phone"]')?.contentDocument;
          const leftReply = leftDoc?.querySelector('[data-testid="requester-friend-reply"]');
          const rightReply = rightDoc?.querySelector('[data-testid="friend-outgoing-reply"]');
          return Boolean(
            leftReply &&
              rightReply &&
              leftReply.getBoundingClientRect().height > 0 &&
              rightReply.getBoundingClientRect().height > 0,
          );
        });
        if (!bothRepliesVisible) {
          errors.push('Beat 3 missing visible friend reply on both phones');
        }
      }
      if (beat === 4) {
        const doorwayCheck = await page.evaluate(() => {
          const rightDoc = document.querySelector('iframe[title="Friend phone"]')?.contentDocument;
          const thread = rightDoc?.querySelector('.friend-chat-thread');
          if (!rightDoc || !thread) return { ok: false, reason: 'missing thread' };
          const threadRect = thread.getBoundingClientRect();
          const ids = ['friend-outgoing-reply', 'friend-wait-scene', 'friend-wait-bubble'];
          const items = ids.map((id) => {
            const el = rightDoc.querySelector(`[data-testid="${id}"]`);
            if (!el) return { id, missing: true };
            const r = el.getBoundingClientRect();
            return {
              id,
              missing: false,
              top: Math.round(r.top),
              bottom: Math.round(r.bottom),
              clippedTop: r.top < threadRect.top - 1,
              clippedBottom: r.bottom > threadRect.bottom + 1,
            };
          });
          return {
            ok: true,
            scrollTop: thread.scrollTop,
            hasOldInvite: Boolean(rightDoc.querySelector('[data-testid="friend-incoming-pass"]')),
            threadTop: Math.round(threadRect.top),
            threadBottom: Math.round(threadRect.bottom),
            items,
          };
        });
        if (!doorwayCheck.ok) {
          errors.push(`Beat 4 doorway framing check failed: ${doorwayCheck.reason}`);
        } else {
          if (doorwayCheck.hasOldInvite) {
            errors.push('Beat 4 Friend pane still renders original invite above doorway items');
          }
          if (doorwayCheck.scrollTop !== 0) {
            errors.push(`Beat 4 Friend chat scrollTop expected 0, got ${doorwayCheck.scrollTop}`);
          }
          for (const item of doorwayCheck.items) {
            if (item.missing || item.clippedTop || item.clippedBottom) {
              errors.push(`Beat 4 doorway item clipped or missing: ${JSON.stringify(item)}`);
            }
          }
        }
      }
      if (beat === 5) {
        const clangCheck = await page.evaluate(() => {
          const leftDoc = document.querySelector('iframe[title="Requester phone"]')?.contentDocument;
          const rightDoc = document.querySelector('iframe[title="Friend phone"]')?.contentDocument;
          const leftWin = leftDoc?.defaultView;
          const clangWord = leftDoc?.querySelector('[data-testid="clang-word"]');
          const cups = leftDoc?.querySelector('[data-testid="win-milo-cups"]');
          const cupsStyle = cups && leftWin ? leftWin.getComputedStyle(cups) : null;
          const actions = leftDoc?.querySelector('[data-testid="clang-actions"]');
          const actionsStyle = actions && leftWin ? leftWin.getComputedStyle(actions) : null;
          const doneBubble = rightDoc?.querySelector('[data-testid="friend-done-bubble"]');
          const miloMoment = rightDoc?.querySelector('[data-testid="friend-milo-moment"]');
          return {
            clangVisible: Boolean(clangWord && clangWord.getBoundingClientRect().height > 0),
            cupsAttr: cups?.getAttribute('data-cups-visible') ?? null,
            cupsVisibility: cupsStyle?.visibility ?? null,
            cupsOpacity: cupsStyle ? parseFloat(cupsStyle.opacity) : null,
            actionsAttr: actions?.getAttribute('data-actions-visible') ?? null,
            actionsOpacity: actionsStyle ? parseFloat(actionsStyle.opacity) : null,
            hasEarlyDone: Boolean(doneBubble),
            hasEarlyMilo: Boolean(miloMoment),
          };
        });
        if (!clangCheck.clangVisible) {
          errors.push('Beat 5 expected CLANG! to be visible on Requester phone during first 700ms');
        }
        if (
          clangCheck.cupsAttr !== 'false' ||
          clangCheck.cupsVisibility !== 'hidden' ||
          clangCheck.cupsOpacity !== 0
        ) {
          errors.push(
            `Beat 5 expected requester Milo cups to be hidden at CLANG impact frame: ${JSON.stringify(clangCheck)}`,
          );
        }
        if (clangCheck.actionsAttr !== 'false' || clangCheck.actionsOpacity !== 0) {
          errors.push(
            `Beat 5 expected secondary actions to be hidden at CLANG impact frame: ${JSON.stringify(clangCheck)}`,
          );
        }
        if (clangCheck.hasEarlyDone || clangCheck.hasEarlyMilo) {
          errors.push(
            `Beat 5 friend thank-you/Milo appeared too early (must wait impact + 700ms): ${JSON.stringify(clangCheck)}`,
          );
        }
      }
      if (beat === 6) {
        const beat6Check = await page.evaluate(() => {
          const leftIframe = document.querySelector('iframe[title="Requester phone"]');
          const leftDoc = leftIframe?.contentDocument;
          const leftWin = leftDoc?.defaultView;
          const rightDoc = document.querySelector('iframe[title="Friend phone"]')?.contentDocument;
          const doneBubble = rightDoc?.querySelector('[data-testid="friend-done-bubble"]');
          const miloMoment = rightDoc?.querySelector('[data-testid="friend-milo-moment"]');
          const cups = leftDoc?.querySelector('[data-testid="win-milo-cups"]');
          const cupsStyle = cups && leftWin ? leftWin.getComputedStyle(cups) : null;
          const actions = leftDoc?.querySelector('[data-testid="clang-actions"]');
          const actionsStyle = actions && leftWin ? leftWin.getComputedStyle(actions) : null;
          const question = leftDoc?.querySelector('.reflection-question');
          const ratingBtn = leftDoc?.querySelector('[data-testid="rating-3"]');
          const scale = leftIframe ? leftIframe.getBoundingClientRect().width / 390 : 1;
          const questionRenderedPx =
            question && leftWin
              ? Math.round(Number.parseFloat(leftWin.getComputedStyle(question).fontSize || '0') * scale * 10) / 10
              : null;
          const ratingRenderedPx =
            ratingBtn && leftWin
              ? Math.round(Number.parseFloat(leftWin.getComputedStyle(ratingBtn).fontSize || '0') * scale * 10) / 10
              : null;
          const body = leftDoc?.querySelector('.clang-screen');
          const title = leftDoc?.querySelector('.clang-screen .screen-title');
          const result = leftDoc?.querySelector('[data-testid="big-result"]');
          const footer = leftDoc?.querySelector('.phone-footer');
          const bodyRect = body?.getBoundingClientRect();
          const titleRect = title?.getBoundingClientRect();
          const resultRect = result?.getBoundingClientRect();
          const footerRect = footer?.getBoundingClientRect();
          return {
            hasDone: Boolean(doneBubble && doneBubble.getBoundingClientRect().height > 0),
            hasMilo: Boolean(miloMoment && miloMoment.getBoundingClientRect().height > 0),
            cupsAttr: cups?.getAttribute('data-cups-visible') ?? null,
            cupsVisibility: cupsStyle?.visibility ?? null,
            actionsAttr: actions?.getAttribute('data-actions-visible') ?? null,
            actionsOpacity: actionsStyle ? parseFloat(actionsStyle.opacity) : null,
            questionRenderedPx,
            ratingRenderedPx,
            scrollTop: body ? Math.round(body.scrollTop) : null,
            headingVisible: Boolean(bodyRect && titleRect && titleRect.top >= bodyRect.top - 1),
            resultAboveFooter: Boolean(resultRect && footerRect && resultRect.bottom <= footerRect.top + 1),
          };
        });
        const captionText = (await page.getByTestId('stage-caption').textContent())?.trim();
        if (captionText !== 'Fictional example: 8 → 3') {
          errors.push(
            `Beat 6 caption expected "Fictional example: 8 → 3", got ${JSON.stringify(captionText)}`,
          );
        }
        if (!beat6Check.hasDone || !beat6Check.hasMilo) {
          errors.push(
            `Beat 6 expected friend thank-you and Milo moment to be visible after impact + 700ms: ${JSON.stringify(beat6Check)}`,
          );
        }
        if (beat6Check.cupsAttr !== 'true' || beat6Check.cupsVisibility !== 'visible') {
          errors.push(
            `Beat 6 expected requester Milo cups to be visible: ${JSON.stringify(beat6Check)}`,
          );
        }
        if (beat6Check.actionsAttr !== 'true' || beat6Check.actionsOpacity !== 1) {
          errors.push(
            `Beat 6 expected secondary actions to be revealed with reflection: ${JSON.stringify(beat6Check)}`,
          );
        }
        if (beat6Check.questionRenderedPx === null || beat6Check.questionRenderedPx < 24) {
          errors.push(
            `Beat 6 reflection question rendered size expected >= 24px, got ${beat6Check.questionRenderedPx}px`,
          );
        }
        if (beat6Check.ratingRenderedPx === null || beat6Check.ratingRenderedPx < 24) {
          errors.push(
            `Beat 6 rating digits rendered size expected >= 24px, got ${beat6Check.ratingRenderedPx}px`,
          );
        }
        if (!beat6Check.headingVisible || !beat6Check.resultAboveFooter || beat6Check.scrollTop !== 0) {
          errors.push(
            `Beat 6 expected heading and 8 -> 3 result to fit without scrolling: ${JSON.stringify(beat6Check)}`,
          );
        }
      }
      await page.mouse.move(0, 0);
      if (beat !== 5) {
        await page.waitForTimeout(120);
      }
      const name = `stage-0${beat}.png`;
      await page.screenshot({ path: path.join(SHOTS_DIR, name) });
      console.log(`saved ${name}`);
    }

    // Verify hold timings & accept-guidance legibility observed during autoplay
    const metrics = await page.evaluate(() => {
      if (window.__stageMetricsTimer) {
        window.clearInterval(window.__stageMetricsTimer);
      }
      const m = window.__stageMetrics || {};
      return {
        confirmHoldMs:
          m.confirmShownAt !== null && m.confirmHiddenAt !== null
            ? Math.round(m.confirmHiddenAt - m.confirmShownAt)
            : null,
        guidanceHoldMs:
          m.guidanceShownAt !== null && m.guidanceHiddenAt !== null
            ? Math.round(m.guidanceHiddenAt - m.guidanceShownAt)
            : null,
        guidanceRenderedPx: m.guidanceRenderedPx ?? null,
      };
    });
    console.log('Stage autoplay metrics:', metrics);
    if (metrics.confirmHoldMs === null || metrics.confirmHoldMs < 1500) {
      errors.push(
        `Did you send it? hold expected >= 1500ms, got ${metrics.confirmHoldMs}ms`,
      );
    }
    if (metrics.guidanceHoldMs === null || metrics.guidanceHoldMs < 2000) {
      errors.push(
        `Friend accept guidance hold expected >= 2000ms, got ${metrics.guidanceHoldMs}ms`,
      );
    }
    if (metrics.guidanceRenderedPx === null || metrics.guidanceRenderedPx < 24) {
      errors.push(
        `Friend accept guidance rendered size expected >= 24px, got ${metrics.guidanceRenderedPx}px`,
      );
    }

    // Confirm the second idle Stage tab remained completely untouched by tab 1's run
    await checkFriendPaneEmpty(idleTab, 'second Stage tab after tab 1 full run', errors);
    await idleTab.close();

    // Reset isolation assertion: after reset, Friend pane shows no reply text before pass-sent
    const prevRunId = await page.locator('[data-stage-root]').getAttribute('data-run-id');
    await page.evaluate(() => {
      window.__stage?.reset();
    });
    await page.waitForFunction(
      (oldId) => {
        const root = document.querySelector('[data-stage-root]');
        const nextId = root?.getAttribute('data-run-id');
        if (!nextId || nextId === oldId) return false;
        const iframe = document.querySelector('iframe[title="Friend phone"]');
        const doc = iframe?.contentDocument;
        if (!doc || doc.readyState !== 'complete') return false;
        const params = new URLSearchParams(doc.location.search);
        return params.get('run') === nextId && Boolean(doc.querySelector('[data-testid="friend-chat"]'));
      },
      prevRunId,
      { timeout: 10000 },
    );
    const resetRunId = await page.locator('[data-stage-root]').getAttribute('data-run-id');
    // Broadcast stray friend-reply events (no runId, stale runId, and current runId before pass-sent)
    await page.evaluate(
      ({ oldId, nextId }) => {
        const ch = new BroadcastChannel('plus-one');
        ch.postMessage({ type: 'friend-reply', yes: true });
        if (oldId) ch.postMessage({ type: 'friend-reply', yes: true, runId: oldId });
        if (nextId) ch.postMessage({ type: 'friend-reply', yes: true, runId: nextId });
        ch.close();
      },
      { oldId: prevRunId, nextId: resetRunId },
    );
    await page.waitForTimeout(150);
    await checkFriendPaneEmpty(page, 'after reset before pass-sent', errors);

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
