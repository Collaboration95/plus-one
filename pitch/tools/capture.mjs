// Deck capture: the app's own shots flow (scripts/shots.mjs) against a base URL at 3x, into pitch/shared/screens.
// Regenerate this file from scripts/shots.mjs when the app flow changes.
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

async function hasTestId(page, testId, timeout = 800) {
  try {
    await page.getByTestId(testId).waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });
  const child = null;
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

    // 1. Choose step (demo mode: teacher selected, 8/10 with Fictional example)
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    await shot('01-choose-step.png');

    // 2. Build the +1 Pass (with "Need urgent help now?" above sharing)
    await page.getByTestId('build-pass').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    const urgentLink = page.getByTestId('urgent-help');
    await urgentLink.waitFor({ state: 'visible' });
    const urgentBox = await urgentLink.boundingBox();
    const waBox = await page.getByTestId('send-whatsapp').boundingBox();
    if (!urgentBox || urgentBox.height < 44) {
      errors.push(`Urgent link height is ${urgentBox ? Math.round(urgentBox.height) : 0}px (must be >= 44px)`);
    }
    if (urgentBox && waBox && urgentBox.bottom > waBox.top) {
      errors.push(`Urgent link must sit above sharing button`);
    }
    await shot('02-build-pass.png');
    await urgentLink.click();
    await page.getByTestId('safety-sheet').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('safety-sheet').waitFor({ state: 'hidden' });

    // 2b. "Did you send it?" confirmation step (demo mode: no navigation)
    await page.getByTestId('send-whatsapp').click();
    await page.getByTestId('sent-confirm').waitFor({ state: 'visible' });
    await shot('02b-did-you-send.png');

    // 3. Post-send state ("I sent it") — verify tight 16px spacing below chat card
    await page.getByTestId('sent-confirm').click();
    await page.getByTestId('friend-coming').waitFor({ state: 'visible' });
    const passSentGap = await page.evaluate(() => {
      const card = document.querySelector('.screen-center .card');
      const btn = document.querySelector('[data-testid="friend-coming"]');
      if (!card || !btn) return null;
      return Math.round(btn.getBoundingClientRect().top - card.getBoundingClientRect().bottom);
    });
    if (passSentGap === null || passSentGap > 24 || passSentGap < 10) {
      errors.push(`Pass sent card-to-button gap is ${passSentGap}px (expected ~16px)`);
    }
    await shot('03-pass-sent.png');

    // 6. Doorway (teacher, after tapping "My friend is coming")
    await page.getByTestId('friend-coming').click();
    await page.getByTestId('walked-in').waitFor({ state: 'visible' });
    await shot('06-doorway-teacher.png');

    // 7. Clang + reflection — wait for landed phase (or ~1.5s) before capturing
    await page.getByTestId('walked-in').click();
    await page.getByTestId('clang').waitFor({ state: 'visible' });
    try {
      await page.locator('[data-clang-phase="landed"]').waitFor({ state: 'visible', timeout: 2500 });
      await page.locator('[data-testid="clang-word"]').waitFor({ state: 'hidden', timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(300);
    } catch {
      await page.waitForTimeout(1500);
    }
    await page.getByTestId('rating-3').click();
    if (!(await hasTestId(page, 'big-result'))) {
      console.log('note: optional test id "big-result" not yet present (owned by UC); continuing');
    }
    await shot('07-clang.png');

    // 8. Counsellor doorway (return to Screen 1)
    const chooseAnotherBtn = page.getByRole('button', { name: 'Choose another step' });
    const doneBtn = page.getByRole('button', { name: 'Done' });
    if (await chooseAnotherBtn.isVisible().catch(() => false)) {
      await chooseAnotherBtn.click();
    } else if (await doneBtn.isVisible().catch(() => false)) {
      await doneBtn.click();
    } else {
      console.log('note: neither "Choose another step" nor "Done" found; returning via reload');
      await page.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    }
    await page.getByTestId('rung-counsellor').waitFor({ state: 'visible' });
    await page.getByTestId('rung-counsellor').click();
    await page.getByRole('button', { name: 'Continue on my own' }).click();
    await page.getByTestId('walked-in').waitFor({ state: 'visible' });
    if (!(await hasTestId(page, 'copy-message'))) {
      console.log('note: optional test id "copy-message" not yet present (owned by UC); continuing');
    }
    await shot('08-doorway-counsellor.png');

    // 9. Parent doorway (use Back button to return to Screen 1)
    await page.getByTestId('back').click();
    await page.getByTestId('rung-parent').waitFor({ state: 'visible' });
    await page.getByTestId('rung-parent').click();
    await page.getByRole('button', { name: 'Continue on my own' }).click();
    await page.getByText('Is it safe to tell them?').waitFor({ state: 'visible' });
    if (await hasTestId(page, 'parent-no')) {
      await page.getByTestId('parent-no').click();
    } else {
      console.log('note: optional test id "parent-no" not yet present (owned by UC); continuing');
    }
    await shot('09-doorway-parent.png');

    // 10. Safety sheet overlay (check first row <= 120px from top, updated copy, Escape closes)
    await page.getByTestId('safety-open').click();
    await page.getByTestId('safety-sheet').waitFor({ state: 'visible' });
    const firstRowTop = await page
      .locator('[data-testid="safety-sheet"] .safety-row')
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);
    if (firstRowTop > 120) {
      errors.push(`Safety sheet first row top is ${Math.round(firstRowTop)}px (must be <= 120px)`);
    }
    const safetyText = await page.getByTestId('safety-sheet').textContent();
    if (!safetyText?.includes('Emergency ambulance')) {
      errors.push('Safety sheet missing "Emergency ambulance"');
    }
    if (!safetyText?.includes('Call 995')) {
      errors.push('Safety sheet missing "Call 995"');
    }
    if (!safetyText?.includes('Call or WhatsApp 6669 1771')) {
      errors.push('Safety sheet missing "Call or WhatsApp 6669 1771"');
    }
    if (safetyText?.includes('6389')) {
      errors.push('Safety sheet must never include 6389 2222');
    }
    await shot('10-safety-sheet.png');
    await page.keyboard.press('Escape');
    await page.getByTestId('safety-sheet').waitFor({ state: 'hidden' });

    // 12. Back button + Demo corner tag state + Browser Back === Labelled Back (no duplicate editor)
    await page.goto(`${BASE_URL}/?demo=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('build-pass').click();
    await page.getByTestId('back').waitFor({ state: 'visible' });
    await shot('12-back-state.png');
    await page.getByTestId('send-whatsapp').click();
    await page.getByTestId('sent-confirm').click();
    await page.getByTestId('friend-coming').click();
    await page.getByTestId('walked-in').click();
    await page.getByTestId('clang').waitFor({ state: 'visible' });
    // Browser Back: clang -> door -> pass-sent -> pass-edit -> choose (no duplicate editor)
    await page.goBack();
    await page.getByTestId('walked-in').waitFor({ state: 'visible' });
    await page.goBack();
    await page.getByTestId('friend-coming').waitFor({ state: 'visible' });
    await page.goBack();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    await page.goBack();
    await page.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    // Labelled Back from pass-sent -> pass-edit -> choose
    await page.getByTestId('build-pass').click();
    await page.getByTestId('send-whatsapp').click();
    await page.getByTestId('sent-confirm').click();
    await page.getByTestId('friend-coming').waitFor({ state: 'visible' });
    await page.getByTestId('back').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    await page.getByTestId('back').click();
    await page.getByTestId('rung-teacher').waitFor({ state: 'visible' });

    // 13. Ambiguous safety check-in at 390x844 on teacher doorway (tallest doorway; buttons must sit fully above footer)
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('rung-teacher').click();
    await page.getByRole('button', { name: 'Continue on my own' }).click();
    await page.getByRole('button', { name: 'Practise first line' }).click();
    await page.getByLabel('Try your first line').fill('want to die lah');
    await page.getByRole('button', { name: 'Try' }).click();
    await page.getByTestId('ambiguous-checkin').waitFor({ state: 'visible' });
    await settle(page);
    const checkinBounds = await page.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const moreBtn = Array.from(document.querySelectorAll('.checkin-card button')).find(
        (b) => b.textContent?.trim() === 'More help',
      );
      const safeBtn = Array.from(document.querySelectorAll('.checkin-card button')).find(
        (b) => b.textContent?.trim() === 'I am safe',
      );
      if (!footer || !moreBtn || !safeBtn) return null;
      return {
        footerTop: Math.round(footer.getBoundingClientRect().top),
        moreBottom: Math.round(moreBtn.getBoundingClientRect().bottom),
        safeBottom: Math.round(safeBtn.getBoundingClientRect().bottom),
      };
    });
    if (
      !checkinBounds ||
      checkinBounds.moreBottom > checkinBounds.footerTop ||
      checkinBounds.safeBottom > checkinBounds.footerTop
    ) {
      errors.push(
        `AmbiguousCheckIn buttons clip footer at 390x844: ${JSON.stringify(checkinBounds)}`,
      );
    }
    await shot('13-ambiguous-checkin.png');

    // 14. Mindline remote rung pass text (default message + chip-door unselected + urgent link)
    await page.getByTestId('back').click();
    await page.getByTestId('rung-mindline').waitFor({ state: 'visible' });
    await page.getByTestId('rung-mindline').click();
    await page.getByTestId('build-pass').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    const mindlineMsg = (await page.getByTestId('pass-preview').textContent()) ?? '';
    if (!mindlineMsg.includes('Can you sit with me while I reach out? Zero questions.')) {
      errors.push(`Unexpected mindline pass message: ${JSON.stringify(mindlineMsg)}`);
    }
    const doorChipPressed = await page.getByTestId('chip-door').getAttribute('aria-pressed');
    if (doorChipPressed !== 'false') {
      errors.push(`Expected chip-door aria-pressed="false" for mindline, got ${doorChipPressed}`);
    }
    await shot('14-mindline-pass.png');

    // 4 & 5. Standalone Friend's Wingman card (#/friend)
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/friend`, { waitUntil: 'networkidle' });
    await page.getByTestId('friend-yes').waitFor({ state: 'visible' });
    await shot('04-friend-card.png');
    await page.getByTestId('friend-yes').click();
    await shot('05-friend-yes.png');

    // 1b. Everyday mode check (slider shows "–" and aria-valuetext="Not rated" until moved)
    await page.goto(`${BASE_URL}/?clean=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    const sliderLabelVal = await page.locator('.meter-val').textContent();
    if (sliderLabelVal?.trim() !== '–') {
      errors.push(`Everyday slider initial value expected "–", got ${JSON.stringify(sliderLabelVal)}`);
    }
    const sliderAriaBefore = await page.getByTestId('awkward-slider').getAttribute('aria-valuetext');
    if (sliderAriaBefore !== 'Not rated') {
      errors.push(`Everyday slider aria-valuetext expected "Not rated", got ${JSON.stringify(sliderAriaBefore)}`);
    }
    await shot('01b-choose-everyday.png');
    await page.getByTestId('awkward-slider').fill('6');
    const sliderAriaAfter = await page.getByTestId('awkward-slider').getAttribute('aria-valuetext');
    if (sliderAriaAfter !== '6 out of 10') {
      errors.push(`Everyday slider aria-valuetext after move expected "6 out of 10", got ${JSON.stringify(sliderAriaAfter)}`);
    }

    // Check-in scroll check at 320x568 (scrolls inside screen-body, never under footer)
    const smallContext = await browser.newContext({
      viewport: { width: 320, height: 568 },
      deviceScaleFactor: 1,
    });
    const smallPage = await smallContext.newPage();
    await smallPage.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await smallPage.getByRole('button', { name: 'Continue on my own' }).click();
    await smallPage.getByRole('button', { name: 'Practise first line' }).click();
    await smallPage.getByLabel('Try your first line').fill('want to die lah');
    await smallPage.getByRole('button', { name: 'Try' }).click();
    await smallPage.getByTestId('ambiguous-checkin').waitFor({ state: 'visible' });
    const safeBtnSmall = smallPage.getByRole('button', { name: 'I am safe' });
    await safeBtnSmall.scrollIntoViewIfNeeded();
    const smallBounds = await smallPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const safeBtn = Array.from(document.querySelectorAll('.checkin-card button')).find(
        (b) => b.textContent?.trim() === 'I am safe',
      );
      if (!footer || !safeBtn) return null;
      return {
        footerTop: Math.round(footer.getBoundingClientRect().top),
        safeBottom: Math.round(safeBtn.getBoundingClientRect().bottom),
      };
    });
    if (!smallBounds || smallBounds.safeBottom > smallBounds.footerTop) {
      errors.push(`AmbiguousCheckIn clips under footer at 320x568: ${JSON.stringify(smallBounds)}`);
    }
    await smallContext.close();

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
