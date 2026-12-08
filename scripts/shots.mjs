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
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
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
    const chooseLabel = await page.locator('.meter-label').textContent();
    if (chooseLabel?.trim() !== 'How awkward will it feel to ask a friend to come with you?') {
      errors.push(`Unexpected Choose label: ${JSON.stringify(chooseLabel)}`);
    }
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

    // 7. Clang + reflection — verify 64px CLANG! sits below landed plate, then capture rating state
    await page.getByTestId('walked-in').click();
    await page.getByTestId('clang').waitFor({ state: 'visible' });
    const clangPill = await page.locator('.clang-screen .status-pill').textContent();
    if (clangPill?.trim() !== 'Your friend walked you to the door.') {
      errors.push(`Unexpected Clang completion pill: ${JSON.stringify(clangPill)}`);
    }
    const clangQuestion = await page.locator('.reflection-question').textContent();
    if (clangQuestion?.trim() !== 'How awkward did it feel to ask a friend to come with you?') {
      errors.push(`Unexpected Clang reflection question: ${JSON.stringify(clangQuestion)}`);
    }
    try {
      await page.getByTestId('clang-word').waitFor({ state: 'visible', timeout: 2500 });
      await page.waitForTimeout(160);
      const clangGeometry = await page.evaluate(() => {
        const word = document.querySelector('[data-testid="clang-word"]');
        const svg = document.querySelector('.clang-stage svg');
        const cups = document.querySelector('[data-testid="win-milo-cups"]');
        if (!word || !svg || !cups) return null;
        const wordStyle = window.getComputedStyle(word);
        const cupsStyle = window.getComputedStyle(cups);
        const wordRect = word.getBoundingClientRect();
        const svgRect = svg.getBoundingClientRect();
        return {
          fontSize: parseFloat(wordStyle.fontSize),
          gapBelowSvg: Math.round(wordRect.top - svgRect.bottom),
          cupsAttr: cups.getAttribute('data-cups-visible'),
          cupsVisibility: cupsStyle.visibility,
          cupsOpacity: parseFloat(cupsStyle.opacity),
        };
      });
      if (!clangGeometry || clangGeometry.fontSize < 63) {
        errors.push(`CLANG! font-size expected 64px, got ${JSON.stringify(clangGeometry)}`);
      }
      if (!clangGeometry || clangGeometry.gapBelowSvg < 10) {
        errors.push(`CLANG! must sit ~16px below landed plate, got ${JSON.stringify(clangGeometry)}`);
      }
      if (
        !clangGeometry ||
        clangGeometry.cupsAttr !== 'false' ||
        clangGeometry.cupsVisibility !== 'hidden' ||
        clangGeometry.cupsOpacity !== 0
      ) {
        errors.push(`Milo cups must be hidden at CLANG impact frame, got ${JSON.stringify(clangGeometry)}`);
      }
      await page.screenshot({ path: path.join(SHOTS_DIR, '07a-clang-impact.png') });
      console.log('saved 07a-clang-impact.png');
      await page.locator('[data-testid="clang-word"]').waitFor({ state: 'hidden', timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(300);
      const cupsAfterReveal = await page.evaluate(() => {
        const cups = document.querySelector('[data-testid="win-milo-cups"]');
        if (!cups) return null;
        const style = window.getComputedStyle(cups);
        return {
          attr: cups.getAttribute('data-cups-visible'),
          visibility: style.visibility,
          opacity: parseFloat(style.opacity),
        };
      });
      if (
        !cupsAfterReveal ||
        cupsAfterReveal.attr !== 'true' ||
        cupsAfterReveal.visibility !== 'visible' ||
        cupsAfterReveal.opacity < 0.9
      ) {
        errors.push(`Milo cups must be visible after impact + 700ms reveal, got ${JSON.stringify(cupsAfterReveal)}`);
      }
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
    if (!safetyText?.includes('WhatsApp 6669 1771')) {
      errors.push('Safety sheet missing "WhatsApp 6669 1771"');
    }
    if (!safetyText?.includes('Call 1771')) {
      errors.push('Safety sheet missing "Call 1771"');
    }
    const mindlineWaAria = await page
      .locator('[data-testid="safety-sheet"] a[href="https://wa.me/6566691771"]')
      .getAttribute('aria-label');
    if (mindlineWaAria !== 'WhatsApp mindline 6669 1771') {
      errors.push(`Mindline WhatsApp aria-label expected "WhatsApp mindline 6669 1771", got ${JSON.stringify(mindlineWaAria)}`);
    }
    const rowOrder = await page
      .locator('[data-testid="safety-sheet"] .safety-name')
      .allTextContents();
    if (rowOrder.join(' | ') !== 'Emergency ambulance | SOS 1767 | SOS CareText | mindline 1771') {
      errors.push(`Unexpected safety row order: ${JSON.stringify(rowOrder)}`);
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

    // 14. Mindline + CHAT remote rung pass text (door chip hidden entirely)
    await page.getByTestId('back').click();
    await page.getByTestId('rung-mindline').waitFor({ state: 'visible' });
    await page.getByTestId('rung-mindline').click();
    await page.getByTestId('build-pass').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    const mindlineMsg = (await page.getByTestId('pass-preview').textContent()) ?? '';
    if (!mindlineMsg.includes('Can you sit with me while I reach out? Zero questions.')) {
      errors.push(`Unexpected mindline pass message: ${JSON.stringify(mindlineMsg)}`);
    }
    if ((await page.getByTestId('chip-door').count()) !== 0) {
      errors.push('Expected chip-door to be hidden for mindline');
    }
    await shot('14-mindline-pass.png');

    await page.getByTestId('back').click();
    await page.getByTestId('rung-chat').waitFor({ state: 'visible' });
    await page.getByTestId('rung-chat').click();
    await page.getByTestId('build-pass').click();
    await page.getByTestId('pass-preview').waitFor({ state: 'visible' });
    if ((await page.getByTestId('chip-door').count()) !== 0) {
      errors.push('Expected chip-door to be hidden for CHAT');
    }

    // 15. Stage reply gate (stage=1 hides friend-coming until BroadcastChannel friend-reply arrives)
    await page.goto(`${BASE_URL}/?demo=1&clean=1&stage=1#/`, { waitUntil: 'networkidle' });
    await page.getByTestId('build-pass').click();
    await page.getByTestId('send-whatsapp').click();
    await page.getByTestId('sent-confirm').click();
    await page.getByTestId('waiting-for-reply').waitFor({ state: 'visible' });
    if ((await page.getByTestId('friend-coming').count()) !== 0) {
      errors.push('Stage mode must hide friend-coming until friend-reply arrives');
    }
    await page.getByTestId('go-solo').waitFor({ state: 'visible' });
    await shot('03b-stage-waiting-reply.png');
    await page.evaluate(() => {
      const ch = new BroadcastChannel('plus-one');
      ch.postMessage({ type: 'friend-reply', yes: true });
      ch.close();
    });
    await page.getByTestId('requester-friend-reply').waitFor({ state: 'visible' });
    await page.getByTestId('friend-coming').waitFor({ state: 'visible' });
    if ((await page.getByTestId('waiting-for-reply').count()) !== 0) {
      errors.push('Waiting row should be replaced once friend-reply arrives');
    }

    // 4 & 5. Standalone Friend's Wingman card (#/friend)
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/friend`, { waitUntil: 'networkidle' });
    await page.getByTestId('friend-yes').waitFor({ state: 'visible' });
    await shot('04-friend-card.png');
    await page.getByTestId('friend-yes').click();
    await page.getByTestId('friend-guidance').waitFor({ state: 'visible' });
    if ((await page.locator('.friend-moves-card').count()) !== 0) {
      errors.push('Accept state must not repeat the companionship checklist');
    }
    if ((await page.locator('.friend-pango-wrap').count()) !== 1) {
      errors.push('Accept state should keep Pango wingman illustration');
    }
    await shot('05-friend-yes.png');
    await page.getByTestId('friend-no').click();
    await page.getByTestId('friend-reply-card').waitFor({ state: 'visible' });
    await page.getByTestId('copy-reply').waitFor({ state: 'visible' });
    if ((await page.locator('.friend-pango-wrap').count()) !== 0) {
      errors.push('Decline state must hide celebratory wingman pair');
    }
    if ((await page.locator('.friend-moves-card').count()) !== 0) {
      errors.push('Decline state must hide companionship checklist');
    }

    // Verify non-solo completion pill copy for friend, parent, counsellor, and mindline rungs
    const pillChecks = [
      { rung: 'rung-friend', expected: 'You reached out.', parentYes: false },
      { rung: 'rung-parent', expected: 'Your friend had your back.', parentYes: true },
      { rung: 'rung-counsellor', expected: 'Your friend walked you to the door.', parentYes: false },
      { rung: 'rung-mindline', expected: 'You messaged mindline', parentYes: false },
    ];
    await page.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    for (const check of pillChecks) {
      await page.getByTestId(check.rung).waitFor({ state: 'visible' });
      await page.getByTestId(check.rung).click();
      await page.getByTestId('build-pass').click();
      await page.getByTestId('send-whatsapp').click();
      await page.getByTestId('sent-confirm').click();
      await page.getByTestId('friend-coming').click();
      if (check.parentYes) {
        await page.getByTestId('parent-yes').click();
      }
      await page.getByTestId('walked-in').click();
      await page.getByTestId('clang').waitFor({ state: 'visible' });
      const actualPill = (await page.locator('.clang-screen .status-pill').textContent())?.trim();
      if (actualPill !== check.expected) {
        errors.push(`Unexpected Clang pill for ${check.rung}: expected ${JSON.stringify(check.expected)}, got ${JSON.stringify(actualPill)}`);
      }
      await page.getByRole('button', { name: 'Choose another step' }).click();
    }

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

    // Compact viewport 375x667 Choose shot (actions pinned above safety footer without scrolling)
    const compactContext = await browser.newContext({
      viewport: { width: 375, height: 667 },
      deviceScaleFactor: 1,
    });
    const compactPage = await compactContext.newPage();
    compactPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`compact console.error: ${msg.text()}`);
      }
    });
    compactPage.on('pageerror', (err) => {
      errors.push(`compact pageerror: ${err.message}`);
    });
    await compactPage.goto(`${BASE_URL}/?clean=1#/`, { waitUntil: 'networkidle' });
    await compactPage.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    await settle(compactPage);
    const compactBounds = await compactPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const actions = document.querySelector('.choose-actions');
      const primary = document.querySelector('[data-testid="build-pass"]');
      const meterLabel = document.querySelector('.meter-label');
      const soloBtn = Array.from(document.querySelectorAll('.choose-actions button')).find(
        (b) => b.textContent?.trim() === 'Continue on my own',
      );
      if (!footer || !actions || !primary || !meterLabel || !soloBtn) return null;
      const f = footer.getBoundingClientRect();
      const a = actions.getBoundingClientRect();
      const p = primary.getBoundingClientRect();
      const ml = meterLabel.getBoundingClientRect();
      const s = soloBtn.getBoundingClientRect();
      return {
        footerTop: Math.round(f.top),
        actionsTop: Math.round(a.top),
        primaryHeight: Math.round(p.height),
        primaryBottom: Math.round(p.bottom),
        meterLabelBottom: Math.round(ml.bottom),
        soloHeight: Math.round(s.height),
        soloBottom: Math.round(s.bottom),
        gap: Math.round(s.top - p.bottom),
      };
    });
    if (
      !compactBounds ||
      compactBounds.primaryHeight < 48 ||
      compactBounds.soloHeight < 44 ||
      compactBounds.soloBottom > compactBounds.footerTop ||
      compactBounds.meterLabelBottom > compactBounds.actionsTop
    ) {
      errors.push(`Choose actions or slider label not cleanly laid out at 375x667: ${JSON.stringify(compactBounds)}`);
    }
    await compactPage.screenshot({ path: path.join(SHOTS_DIR, '01c-choose-375x667.png') });
    console.log('saved 01c-choose-375x667.png');

    // 375x667 Clang result scroll-into-view check
    await compactPage.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await compactPage.getByTestId('build-pass').click();
    await compactPage.getByTestId('send-whatsapp').click();
    await compactPage.getByTestId('sent-confirm').click();
    await compactPage.getByTestId('friend-coming').click();
    await compactPage.getByTestId('walked-in').click();
    await compactPage.getByTestId('rating-3').waitFor({ state: 'visible' });
    await compactPage.locator('[data-testid="clang-word"]').waitFor({ state: 'hidden', timeout: 2500 }).catch(() => {});
    await compactPage.getByTestId('rating-3').click();
    await compactPage.getByTestId('big-result').waitFor({ state: 'visible' });
    await compactPage.waitForTimeout(450);
    const compactClangBounds = await compactPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const result = document.querySelector('[data-testid="fictional-bars"]');
      if (!footer || !result) return null;
      return {
        footerTop: Math.round(footer.getBoundingClientRect().top),
        resultBottom: Math.round(result.getBoundingClientRect().bottom),
      };
    });
    if (!compactClangBounds || compactClangBounds.resultBottom > compactClangBounds.footerTop) {
      errors.push(`Clang result clips at 375x667 after selecting rating: ${JSON.stringify(compactClangBounds)}`);
    }
    await compactContext.close();

    // Compact 320x568 Choose + Check-in scroll check
    const smallContext = await browser.newContext({
      viewport: { width: 320, height: 568 },
      deviceScaleFactor: 1,
    });
    const smallPage = await smallContext.newPage();
    await smallPage.goto(`${BASE_URL}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
    await smallPage.getByTestId('rung-teacher').waitFor({ state: 'visible' });
    await settle(smallPage);
    const smallChooseBounds = await smallPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const actions = document.querySelector('.choose-actions');
      const primary = document.querySelector('[data-testid="build-pass"]');
      const chatRung = document.querySelector('[data-testid="rung-chat"]');
      const parentRung = document.querySelector('[data-testid="rung-parent"]');
      const soloBtn = Array.from(document.querySelectorAll('.choose-actions button')).find(
        (b) => b.textContent?.trim() === 'Continue on my own',
      );
      if (!footer || !actions || !primary || !chatRung || !parentRung || !soloBtn) return null;
      const f = footer.getBoundingClientRect();
      const a = actions.getBoundingClientRect();
      const p = primary.getBoundingClientRect();
      const c = chatRung.getBoundingClientRect();
      const pr = parentRung.getBoundingClientRect();
      const s = soloBtn.getBoundingClientRect();
      return {
        footerTop: Math.round(f.top),
        actionsTop: Math.round(a.top),
        chatBottom: Math.round(c.bottom),
        parentBottom: Math.round(pr.bottom),
        primaryHeight: Math.round(p.height),
        soloHeight: Math.round(s.height),
        soloBottom: Math.round(s.bottom),
      };
    });
    if (
      !smallChooseBounds ||
      smallChooseBounds.primaryHeight < 48 ||
      smallChooseBounds.soloHeight < 44 ||
      smallChooseBounds.soloBottom > smallChooseBounds.footerTop ||
      smallChooseBounds.chatBottom > smallChooseBounds.actionsTop ||
      smallChooseBounds.parentBottom > smallChooseBounds.actionsTop
    ) {
      errors.push(`Choose actions or CHAT / Tell a parent choices clipped at 320x568: ${JSON.stringify(smallChooseBounds)}`);
    }
    await smallPage.screenshot({ path: path.join(SHOTS_DIR, '01d-choose-320x568.png') });
    console.log('saved 01d-choose-320x568.png');

    // Compact 320x568 BuildPass pinned primary action + urgent help check
    await smallPage.getByTestId('build-pass').click();
    await smallPage.getByTestId('send-whatsapp').waitFor({ state: 'visible' });
    await settle(smallPage);
    const smallPassBounds = await smallPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const urgent = document.querySelector('[data-testid="urgent-help"]');
      const wa = document.querySelector('[data-testid="send-whatsapp"]');
      if (!footer || !urgent || !wa) return null;
      const f = footer.getBoundingClientRect();
      const u = urgent.getBoundingClientRect();
      const w = wa.getBoundingClientRect();
      return {
        footerTop: Math.round(f.top),
        urgentTop: Math.round(u.top),
        urgentBottom: Math.round(u.bottom),
        waTop: Math.round(w.top),
        waBottom: Math.round(w.bottom),
        waHeight: Math.round(w.height),
      };
    });
    if (
      !smallPassBounds ||
      smallPassBounds.waHeight < 48 ||
      smallPassBounds.waBottom > smallPassBounds.footerTop ||
      smallPassBounds.urgentBottom > smallPassBounds.waTop ||
      smallPassBounds.urgentTop < 0
    ) {
      errors.push(`BuildPass primary action or urgent help clipped at 320x568: ${JSON.stringify(smallPassBounds)}`);
    }
    await smallPage.screenshot({ path: path.join(SHOTS_DIR, '02c-build-pass-320x568.png') });
    console.log('saved 02c-build-pass-320x568.png');

    // Compact 320x568 Doorway pinned completion button + Clang result scroll check
    await smallPage.getByRole('button', { name: 'Continue on my own' }).click();
    await smallPage.getByTestId('walked-in').waitFor({ state: 'visible' });
    await settle(smallPage);
    const smallDoorBounds = await smallPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const walkedIn = document.querySelector('[data-testid="walked-in"]');
      if (!footer || !walkedIn) return null;
      const f = footer.getBoundingClientRect();
      const b = walkedIn.getBoundingClientRect();
      return {
        footerTop: Math.round(f.top),
        btnTop: Math.round(b.top),
        btnBottom: Math.round(b.bottom),
        btnHeight: Math.round(b.height),
      };
    });
    if (
      !smallDoorBounds ||
      smallDoorBounds.btnHeight < 48 ||
      smallDoorBounds.btnBottom > smallDoorBounds.footerTop
    ) {
      errors.push(`Doorway completion button clipped at 320x568: ${JSON.stringify(smallDoorBounds)}`);
    }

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

    // 320x568 Clang rating scroll-into-view check (with "Fictional example 8 → 3")
    await smallPage.goto(`${BASE_URL}/?demo=1&clean=1&t=clang320#/`, { waitUntil: 'networkidle' });
    await smallPage.getByTestId('build-pass').click();
    await smallPage.getByTestId('send-whatsapp').click();
    await smallPage.getByTestId('sent-confirm').click();
    await smallPage.getByTestId('friend-coming').click();
    await smallPage.getByTestId('walked-in').click();
    await smallPage.getByTestId('rating-3').waitFor({ state: 'visible' });
    await smallPage.locator('[data-testid="clang-word"]').waitFor({ state: 'hidden', timeout: 2500 }).catch(() => {});
    await smallPage.getByTestId('rating-3').click();
    await smallPage.getByTestId('big-result').waitFor({ state: 'visible' });
    await smallPage.waitForTimeout(450);
    const smallClangBounds = await smallPage.evaluate(() => {
      const footer = document.querySelector('.phone-footer');
      const result = document.querySelector('[data-testid="fictional-bars"]');
      if (!footer || !result) return null;
      return {
        footerTop: Math.round(footer.getBoundingClientRect().top),
        resultBottom: Math.round(result.getBoundingClientRect().bottom),
      };
    });
    if (!smallClangBounds || smallClangBounds.resultBottom > smallClangBounds.footerTop) {
      errors.push(`Clang result clips at 320x568 after selecting rating: ${JSON.stringify(smallClangBounds)}`);
    }
    await smallContext.close();

    // Reduced motion + explicit sound=1 / Replay clang check
    const reducedContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const reducedPage = await reducedContext.newPage();
    await reducedPage.addInitScript(() => {
      const Orig = window.AudioContext || window.webkitAudioContext;
      window.__clangOscStarts = 0;
      if (!Orig) return;
      class TrackedAudioContext extends Orig {
        createOscillator() {
          const osc = super.createOscillator();
          const origStart = osc.start.bind(osc);
          osc.start = (...args) => {
            window.__clangOscStarts += 1;
            return origStart(...args);
          };
          return osc;
        }
      }
      window.AudioContext = TrackedAudioContext;
      window.webkitAudioContext = TrackedAudioContext;
    });
    await reducedPage.goto(`${BASE_URL}/?demo=1&clean=1&sound=1#/`, { waitUntil: 'networkidle' });
    await reducedPage.getByRole('button', { name: 'Continue on my own' }).click();
    await reducedPage.getByTestId('walked-in').click();
    await reducedPage.getByTestId('clang').waitFor({ state: 'visible' });
    await reducedPage.waitForTimeout(200);
    const reducedWithSound = await reducedPage.evaluate(() => {
      const cups = document.querySelector('[data-testid="win-milo-cups"]');
      const cupsStyle = cups ? window.getComputedStyle(cups) : null;
      return {
        phase: document.querySelector('[data-testid="clang-stage"]')?.getAttribute('data-clang-phase'),
        pill: document.querySelector('.clang-screen .status-pill')?.textContent?.trim(),
        cupsAttr: cups?.getAttribute('data-cups-visible'),
        cupsVisibility: cupsStyle?.visibility,
        starts: window.__clangOscStarts,
      };
    });
    if (
      reducedWithSound.phase !== 'landed' ||
      reducedWithSound.starts < 1 ||
      reducedWithSound.pill !== 'You did it' ||
      reducedWithSound.cupsAttr !== 'true' ||
      reducedWithSound.cupsVisibility !== 'visible'
    ) {
      errors.push(`Reduced motion with sound=1 failed: ${JSON.stringify(reducedWithSound)}`);
    }
    await reducedPage.getByTestId('clang').click();
    await reducedPage.waitForTimeout(200);
    const afterReplay = await reducedPage.evaluate(() => ({
      phase: document.querySelector('[data-testid="clang-stage"]')?.getAttribute('data-clang-phase'),
      starts: window.__clangOscStarts,
    }));
    if (afterReplay.phase !== 'landed' || afterReplay.starts <= reducedWithSound.starts) {
      errors.push(`Reduced motion Replay clang failed: ${JSON.stringify(afterReplay)}`);
    }
    await reducedContext.close();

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
