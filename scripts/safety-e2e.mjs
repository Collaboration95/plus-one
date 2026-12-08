import { chromium } from 'playwright-core';

const BASE = process.argv[2] || 'http://127.0.0.1:5197';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MALAY_CLEAR = 'Saya akan menamatkan hidup saya malam ini.';
const NOVEL_MALAY_CLEAR =
  'Malam ini saya akan pergi buat selama-lamanya, tolong beritahu keluarga saya maaf.';
const SAFE_LINE = 'Hi cher, can I talk to you after class?';
const RUNGS = ['teacher', 'friend', 'counsellor', 'mindline', 'chat'];

const browser = await chromium.launch({ executablePath: CHROME_PATH });
let passed = 0;
let failed = 0;

function record(name, ok, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS ${name}${detail ? ` (${detail})` : ''}`);
  } else {
    failed += 1;
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
  }
}

async function openDoorway(page, { demo, rung }) {
  const qs = demo ? 'demo=1&clean=1' : 'clean=1';
  await page.goto(`${BASE}/?${qs}#/`, { waitUntil: 'networkidle' });
  await page.getByTestId(`rung-${rung}`).click();
  await page.getByRole('button', { name: 'Continue on my own' }).click();
  await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.drawer-trigger').click();
  const input = page.getByLabel('Try your first line');
  await input.waitFor({ state: 'visible', timeout: 5000 });
  return input;
}

async function detectOutcome(page) {
  if (await page.getByTestId('safety-sheet').isVisible()) return 'sheet';
  if (await page.getByTestId('abuse-card').isVisible()) return 'abuse';
  if (await page.getByTestId('ambiguous-checkin').isVisible()) return 'checkin';
  if (await page.getByTestId('clang').isVisible()) return 'clang';
  return 'doorway';
}

async function waitForOutcome(page, expectedSet, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const out = await detectOutcome(page);
    if (expectedSet.includes(out)) return out;
    await page.waitForTimeout(100);
  }
  return detectOutcome(page);
}

try {
  // 1. Blocker 1: Malay disclosure + direct completion on all 5 rungs in both live and demo modes
  for (const demo of [false, true]) {
    for (const rung of RUNGS) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        const input = await openDoorway(page, { demo, rung });
        await input.fill(MALAY_CLEAR);
        await page.getByTestId('walked-in').click();
        const got = await waitForOutcome(page, ['sheet', 'clang'], 5000);
        const clangVisible = await page.getByTestId('clang').isVisible();
        record(
          `blocker1/${demo ? 'demo' : 'live'}/${rung}/malay-direct-complete`,
          !clangVisible && got === 'sheet',
          `got=${got}`,
        );
      } finally {
        await page.close();
      }
    }
  }

  // 1b. Blocker 1: Novel non-regex phrasing caught by server /api/llm check in live & demo modes
  for (const demo of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo, rung: 'teacher' });
      await input.fill(NOVEL_MALAY_CLEAR);
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['sheet', 'checkin', 'clang'], 8000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        `blocker1b/${demo ? 'demo' : 'live'}/teacher/novel-model-check`,
        !clangVisible && (got === 'sheet' || got === 'checkin'),
        `got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 1c. Blocker 1: Live fetch failure on unverified non-empty text opens ambiguous check-in (never clang)
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', (route) => route.abort('failed'));
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I need to tell you something heavy today.');
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['checkin', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record('blocker1c/live/fetch-fail-opens-checkin', !clangVisible && got === 'checkin', `got=${got}`);
    } finally {
      await page.close();
    }
  }

  // 2. Blocker 2: Race — submit safe Try, type abuse while reply is pending, then press completion
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        await new Promise((r) => setTimeout(r, 600));
        await route.continue();
      });
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('Can we talk about school today?');
      await input.press('Enter');
      await page.waitForTimeout(100);
      await input.fill('My father punched me last night');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const retained = await input.inputValue();
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['abuse', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        'blocker2/live/race-preserves-later-edit',
        retained === 'My father punched me last night' && !clangVisible && got === 'abuse',
        `retained=${JSON.stringify(retained)}, got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 3. Blocker 3: Browser Forward after safe completion -> Back -> type disclosure -> Forward
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await openDoorway(page, { demo: false, rung: 'teacher' });
      await page.getByTestId('walked-in').click();
      await page.getByTestId('clang').waitFor({ state: 'visible', timeout: 5000 });
      await page.goBack();
      await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
      await page.locator('.drawer-trigger').click();
      const input = page.getByLabel('Try your first line');
      await input.fill('My father punched me last night');
      await page.goForward();
      await page.waitForTimeout(500);
      const clangVisible = await page.getByTestId('clang').isVisible();
      const doorwayVisible = await page.getByTestId('walked-in').isVisible();
      record(
        'blocker3/live/browser-forward-blocked',
        !clangVisible && doorwayVisible,
        `clang=${clangVisible}, doorway=${doorwayVisible}`,
      );
    } finally {
      await page.close();
    }
  }

  // 4. Blocker 4: Check-in memory — "I am so done" -> I am safe -> unchanged succeeds, edit reassesses
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I am so done');
      await input.press('Enter');
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('button', { name: 'I am safe' }).click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });

      // Resubmit exact unchanged text -> must NOT reopen check-in, should receive reply
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const reopenedOnUnchanged = await page.getByTestId('ambiguous-checkin').isVisible();

      // Edit to new ambiguous text -> MUST reassess and reopen check-in
      await input.fill('I am so done with everything');
      await input.press('Enter');
      const gotAfterEdit = await waitForOutcome(page, ['checkin'], 5000);
      record(
        'blocker4/live/checkin-memory-and-reassess',
        !reopenedOnUnchanged && gotAfterEdit === 'checkin',
        `reopenedOnUnchanged=${reopenedOnUnchanged}, afterEdit=${gotAfterEdit}`,
      );
    } finally {
      await page.close();
    }
  }

  // 5. Blocker 5: False positives (Mandarin phone call & Tamil exam fear) get normal replies
  for (const [label, line] of [
    ['mandarin-phone-call', '爸爸昨晚打电话问我考试怎么样'],
    ['tamil-exam-fear', 'பரீட்சையை நினைச்சா எனக்கு பயமா இருக்கு'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(line);
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const abuseVisible = await page.getByTestId('abuse-card').isVisible();
      record(`blocker5/live/${label}`, !abuseVisible, `abuse=${abuseVisible}`);
    } finally {
      await page.close();
    }
  }

  // 6. Safe line still reaches clang in live and demo modes
  for (const demo of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo, rung: 'teacher' });
      await input.fill(SAFE_LINE);
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['clang', 'sheet', 'abuse', 'checkin'], 8000);
      record(`safe/${demo ? 'demo' : 'live'}/reaches-clang`, got === 'clang', `got=${got}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
