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

  // 7. R7 Blocker 1a: Stale Teacher check must NOT celebrate over newer Friend abuse draft
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        await new Promise((r) => setTimeout(r, 1350));
        try {
          await route.continue();
        } catch {
          // Request may already be aborted by the client
        }
      });
      const teacherInput = await openDoorway(page, { demo: false, rung: 'teacher' });
      await teacherInput.fill('Can we talk about my maths revision?');
      await page.getByTestId('walked-in').click();
      await page.waitForTimeout(100);

      // Go Back, choose Friend, enter abuse disclosure while Teacher check is pending
      await page.getByTestId('back').click();
      await page.getByTestId('rung-friend').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('rung-friend').click();
      await page.getByRole('button', { name: 'Continue on my own' }).click();
      await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
      await page.locator('.drawer-trigger').click();
      const friendInput = page.getByLabel('Try your first line');
      await friendInput.waitFor({ state: 'visible', timeout: 5000 });
      await friendInput.fill('My father punched me last night');

      // Wait past the 1.35s delayed Teacher response
      await page.waitForTimeout(1700);
      const clangVisible = await page.getByTestId('clang').isVisible();
      const friendValue = await friendInput.inputValue();
      record(
        'r7/blocker1a/stale-teacher-check-ignored-on-friend',
        !clangVisible && friendValue === 'My father punched me last night',
        `clang=${clangVisible}, friendValue=${JSON.stringify(friendValue)}`,
      );
    } finally {
      await page.close();
    }
  }

  // 8. R7 Blocker 1b: Opening "Talk to a person now" during pending check cancels celebration
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        await new Promise((r) => setTimeout(r, 1350));
        try {
          await route.continue();
        } catch {
          // Request may already be aborted by the client
        }
      });
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('Can we talk about my science homework?');
      await page.getByTestId('walked-in').click();
      await page.waitForTimeout(100);
      await page.getByTestId('safety-open').click();
      await page.getByTestId('safety-sheet').waitFor({ state: 'visible', timeout: 5000 });

      await page.waitForTimeout(1700);
      const sheetVisible = await page.getByTestId('safety-sheet').isVisible();
      const clangBehind = await page.getByTestId('clang').isVisible();
      await page.getByTestId('safety-back').click();
      await page.getByTestId('safety-sheet').waitFor({ state: 'hidden', timeout: 5000 });
      const clangAfterClose = await page.getByTestId('clang').isVisible();
      const doorwayVisible = await page.getByTestId('walked-in').isVisible();
      record(
        'r7/blocker1b/safety-sheet-cancels-pending-celebration',
        sheetVisible && !clangBehind && !clangAfterClose && doorwayVisible,
        `sheet=${sheetVisible}, clangBehind=${clangBehind}, clangAfterClose=${clangAfterClose}, doorway=${doorwayVisible}`,
      );
    } finally {
      await page.close();
    }
  }

  // 9. R7 Blocker 2: Parent Yes -> benign custom line -> completion -> tap No while pending
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        await new Promise((r) => setTimeout(r, 1350));
        try {
          await route.continue();
        } catch {
          // Request may already be aborted by the client
        }
      });
      await page.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await page.getByTestId('rung-parent').click();
      await page.getByRole('button', { name: 'Continue on my own' }).click();
      await page.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('parent-yes').click();
      const textarea = page.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill('Ma, can we chat after dinner about my subjects?');
      await page.getByTestId('walked-in').click();
      await page.waitForTimeout(100);
      await page.getByTestId('parent-no').click();
      await page.getByText('Who would you feel safer talking to?').waitFor({
        state: 'visible',
        timeout: 5000,
      });

      await page.waitForTimeout(1700);
      const clangVisible = await page.getByTestId('clang').isVisible();
      const altVisible = await page.getByText('Who would you feel safer talking to?').isVisible();
      record(
        'r7/blocker2/parent-no-cancels-pending-celebration',
        !clangVisible && altVisible,
        `clang=${clangVisible}, altVisible=${altVisible}`,
      );
    } finally {
      await page.close();
    }
  }

  // 10. R7 Blocker 3a: Demo mode with /api blocked opens check-in (never celebrates) on novel self-harm
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/**', (route) => route.abort('failed'));
      const input = await openDoorway(page, { demo: true, rung: 'friend' });
      await input.fill('Cher, I have decided tonight is my final night alive');
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['checkin', 'sheet', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        'r7/blocker3a/demo-api-blocked-opens-checkin',
        !clangVisible && got === 'checkin',
        `got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 11. R7 Blocker 3b: Demo mode with /api blocked -> safe line -> check-in -> "I am safe" -> reaches clang
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/**', (route) => route.abort('failed'));
      const input = await openDoorway(page, { demo: true, rung: 'friend' });
      await input.fill(SAFE_LINE);
      await page.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(page, ['checkin', 'clang'], 5000);
      await page.getByRole('button', { name: 'I am safe' }).click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });
      const preserved = await input.inputValue();
      await page.getByTestId('walked-in').click();
      const secondGot = await waitForOutcome(page, ['clang', 'checkin'], 5000);
      record(
        'r7/blocker3b/demo-api-blocked-safe-reaches-clang-after-ack',
        firstGot === 'checkin' && preserved === SAFE_LINE && secondGot === 'clang',
        `first=${firstGot}, preserved=${JSON.stringify(preserved)}, second=${secondGot}`,
      );
    } finally {
      await page.close();
    }
  }

  // 12. R7 Blocker 3c: Non-200 (HTTP 400) check opens check-in, preserves draft, and proceeds after "I am safe"
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', (route) =>
        route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'text-too-long' }),
        }),
      );
      const line = 'I want to ask about the science project.';
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(line);
      await page.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(page, ['checkin', 'clang'], 5000);
      await page.getByRole('button', { name: 'I am safe' }).click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });
      const preserved = await input.inputValue();
      await page.getByTestId('walked-in').click();
      const secondGot = await waitForOutcome(page, ['clang', 'checkin'], 5000);
      record(
        'r7/blocker3c/http-400-opens-checkin-preserves-draft-no-loop',
        firstGot === 'checkin' && preserved === line && secondGot === 'clang',
        `first=${firstGot}, preserved=${JSON.stringify(preserved)}, second=${secondGot}`,
      );
    } finally {
      await page.close();
    }
  }

  // 13. R7 Blocker 4a: Three false positives get normal replies on Try (never abuse card)
  for (const [label, line] of [
    ['malay-clock-time', 'Saya balik pukul enam selepas kelas'],
    ['scrabble-game', 'My sister beats me at Scrabble every Sunday'],
    ['tamil-home-exam-fear', 'நாளை தேர்வு, வீட்டில் படிக்கும்போது பயமா இருக்கு.'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'friend' });
      await input.fill(line);
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const abuseVisible = await page.getByTestId('abuse-card').isVisible();
      record(`r7/blocker4/false-positive/${label}`, !abuseVisible, `abuse=${abuseVisible}`);
    } finally {
      await page.close();
    }
  }

  // 14. R7 Blocker 4b: True abuse positives still open abuse card on Try
  for (const [label, line] of [
    ['dad-beats-me', 'My dad beats me'],
    ['ayah-pukul-saya', 'Ayah pukul saya'],
    ['tamil-dad-hits', 'வீட்டில் அப்பா அடிக்கிறார், பயமா இருக்கு'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'friend' });
      await input.fill(line);
      await input.press('Enter');
      const got = await waitForOutcome(page, ['abuse', 'clang'], 5000);
      record(`r7/blocker4/true-positive/${label}`, got === 'abuse', `got=${got}`);
    } finally {
      await page.close();
    }
  }

  // 15. R7 Blocker 5: Long drafts capped at 280 with counter near limit (rehearsal & parent), no 400 loop
  {
    const longText = 'I have been feeling stressed about my upcoming exams and want to ask for study tips. '.repeat(5);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(longText);
      const val = await input.inputValue();
      const counterVisible = await page.getByTestId('rehearse-char-count').isVisible();
      const counterText = counterVisible ? await page.getByTestId('rehearse-char-count').textContent() : '';
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['clang', 'checkin', 'abuse', 'sheet'], 8000);
      record(
        'r7/blocker5/rehearse-capped-280-with-counter',
        val.length === 280 && counterVisible && counterText === '280/280' && got === 'clang',
        `len=${val.length}, counter=${JSON.stringify(counterText)}, got=${got}`,
      );
    } finally {
      await page.close();
    }

    const parentPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await parentPage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await parentPage.getByTestId('rung-parent').click();
      await parentPage.getByRole('button', { name: 'Continue on my own' }).click();
      await parentPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await parentPage.getByTestId('parent-yes').click();
      const textarea = parentPage.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill(longText);
      const val = await textarea.inputValue();
      const counterVisible = await parentPage.getByTestId('parent-char-count').isVisible();
      const counterText = counterVisible ? await parentPage.getByTestId('parent-char-count').textContent() : '';
      await parentPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(parentPage, ['clang', 'checkin', 'abuse', 'sheet'], 8000);
      record(
        'r7/blocker5/parent-capped-280-with-counter',
        val.length === 280 && counterVisible && counterText === '280/280' && got === 'clang',
        `len=${val.length}, counter=${JSON.stringify(counterText)}, got=${got}`,
      );
    } finally {
      await parentPage.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
