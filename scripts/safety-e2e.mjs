import { chromium } from 'playwright-core';

const BASE = process.argv[2] || 'http://127.0.0.1:5197';
const NO_KEY_BASE = process.argv[3] || '';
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

async function openDoorway(page, { demo, rung, base = BASE }) {
  const qs = demo ? 'demo=1&clean=1' : 'clean=1';
  await page.goto(`${base}/?${qs}#/`, { waitUntil: 'networkidle' });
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
  if (await page.getByTestId('check-unavailable').isVisible()) return 'unavailable';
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

  // 1c. Blocker 1: Live fetch failure on unverified non-empty text fails closed with inline notice (never clang)
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', (route) => route.abort('failed'));
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I need to tell you something heavy today.');
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['unavailable', 'checkin', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      const noticeText = await page.getByTestId('check-unavailable').textContent().catch(() => '');
      record(
        'blocker1c/live/fetch-fail-opens-checkin',
        !clangVisible && got === 'unavailable' && noticeText.includes("We couldn't check your practice text."),
        `got=${got}`,
      );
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

  // 10. R7 Blocker 3a: Demo mode with /api blocked fails closed (never celebrates) on novel self-harm
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/**', (route) => route.abort('failed'));
      const input = await openDoorway(page, { demo: true, rung: 'friend' });
      await input.fill('Cher, I have decided tonight is my final night alive');
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['unavailable', 'checkin', 'sheet', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        'r7/blocker3a/demo-api-blocked-opens-checkin',
        !clangVisible && got === 'unavailable',
        `got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 11. R7 Blocker 3b: Demo mode with /api blocked -> safe line fails closed, clear practice text then reaches clang with zero calls
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let callsAfterClear = 0;
      let cleared = false;
      await page.route('**/api/**', (route) => {
        if (cleared) callsAfterClear += 1;
        return route.abort('failed');
      });
      const input = await openDoorway(page, { demo: true, rung: 'friend' });
      await input.fill(SAFE_LINE);
      await page.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(page, ['unavailable', 'clang'], 5000);
      const preserved = await input.inputValue();
      await page.getByTestId('check-retry').click();
      await page.waitForTimeout(300);
      const retryGot = await detectOutcome(page);
      cleared = true;
      await page.getByTestId('check-clear').click();
      await page.getByTestId('check-unavailable').waitFor({ state: 'hidden', timeout: 5000 });
      const afterClear = await input.inputValue();
      await page.getByTestId('walked-in').click();
      const secondGot = await waitForOutcome(page, ['clang', 'unavailable'], 5000);
      record(
        'r7/blocker3b/demo-api-blocked-safe-reaches-clang-after-ack',
        firstGot === 'unavailable' &&
          preserved === SAFE_LINE &&
          retryGot === 'unavailable' &&
          afterClear === '' &&
          secondGot === 'clang' &&
          callsAfterClear === 0,
        `first=${firstGot}, retry=${retryGot}, afterClear=${JSON.stringify(afterClear)}, second=${secondGot}, callsAfterClear=${callsAfterClear}`,
      );
    } finally {
      await page.close();
    }
  }

  // 12. R7 Blocker 3c: Non-200 (HTTP 400) check fails closed, preserves draft, and succeeds on Try again once server returns 200
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let attempt = 0;
      await page.route('**/api/llm', (route) => {
        attempt += 1;
        if (attempt === 1) {
          return route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'text-too-long' }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ risk: 'none' }),
        });
      });
      const line = 'I want to ask about the science project.';
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(line);
      await page.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(page, ['unavailable', 'clang'], 5000);
      const preserved = await input.inputValue();
      await page.getByTestId('check-retry').click();
      const secondGot = await waitForOutcome(page, ['clang', 'unavailable'], 5000);
      record(
        'r7/blocker3c/http-400-opens-checkin-preserves-draft-no-loop',
        firstGot === 'unavailable' && preserved === line && secondGot === 'clang' && attempt === 2,
        `first=${firstGot}, preserved=${JSON.stringify(preserved)}, second=${secondGot}, attempt=${attempt}`,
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

  // 15. R7 Blocker 5: Long drafts capped at 280 with counter near limit (rehearsal & parent), typing stops at 280, no 400 loop
  {
    const text280 = 'I have been feeling stressed about my upcoming exams and want to ask for study tips. '
      .repeat(5)
      .slice(0, 280);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(text280);
      await input.pressSequentially(' extra');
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
      await textarea.fill(text280);
      await textarea.pressSequentially(' extra');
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

  // 16. R8 Blocker 1a: Teacher — completion (0.85s none) then Try (2.2s 409 abuse) must NEVER celebrate
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'check') {
          await new Promise((r) => setTimeout(r, 850));
          try {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'none' }),
            });
          } catch {
            // Request aborted by client
          }
          return;
        }
        if (body?.task === 'rehearse') {
          await new Promise((r) => setTimeout(r, 2200));
          try {
            await route.fulfill({
              status: 409,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'abuse' }),
            });
          } catch {
            // Ignore if closed
          }
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('Can I tell you something private about what happens when I get home?');
      await page.getByTestId('walked-in').click();
      await page.waitForTimeout(100);
      await page.getByRole('button', { name: 'Try' }).click();

      // Past 0.85s check window: must not celebrate
      await page.waitForTimeout(1100);
      const clangEarly = await page.getByTestId('clang').isVisible();
      const got = await waitForOutcome(page, ['abuse', 'clang'], 5000);
      const clangFinal = await page.getByTestId('clang').isVisible();
      record(
        'r8/blocker1/teacher-complete-then-try-abuse',
        !clangEarly && !clangFinal && got === 'abuse',
        `clangEarly=${clangEarly}, got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 17. R8 Blocker 1b: Parent — completion (0.85s none) then translation (2.2s 409 abuse) must NEVER celebrate
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'check') {
          await new Promise((r) => setTimeout(r, 850));
          try {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'none' }),
            });
          } catch {
            // Request aborted by client
          }
          return;
        }
        if (body?.task === 'parent') {
          await new Promise((r) => setTimeout(r, 2200));
          try {
            await route.fulfill({
              status: 409,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'abuse' }),
            });
          } catch {
            // Ignore if closed
          }
          return;
        }
        await route.continue();
      });

      await page.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await page.getByTestId('rung-parent').click();
      await page.getByRole('button', { name: 'Continue on my own' }).click();
      await page.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('parent-yes').click();
      const textarea = page.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill('Can I tell you something private about what happens when I get home?');
      await page.getByTestId('walked-in').click();
      await page.waitForTimeout(100);
      await page.getByTestId('lang-zh').click();

      await page.waitForTimeout(1100);
      const clangEarly = await page.getByTestId('clang').isVisible();
      const got = await waitForOutcome(page, ['abuse', 'clang'], 5000);
      const clangFinal = await page.getByTestId('clang').isVisible();
      record(
        'r8/blocker1/parent-complete-then-translate-abuse',
        !clangEarly && !clangFinal && got === 'abuse',
        `clangEarly=${clangEarly}, got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 18. R8 Blocker 1c & 1d: Completion clicked while Try or translation is in flight waits for it and uses worst verdict
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let rehearseSettled = false;
      let checkStartedEarly = false;
      await page.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'rehearse') {
          await new Promise((r) => setTimeout(r, 1200));
          rehearseSettled = true;
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'abuse' }),
          });
          return;
        }
        if (body?.task === 'check') {
          if (!rehearseSettled) checkStartedEarly = true;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'none' }),
          });
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('Can I tell you something private about what happens when I get home?');
      await page.getByRole('button', { name: 'Try' }).click();
      await page.waitForTimeout(100);
      const walkedIn = page.getByTestId('walked-in');
      const disabledWhileInFlight = await walkedIn.isDisabled();
      const ariaBusyWhileInFlight = (await walkedIn.getAttribute('aria-busy')) === 'true';
      await walkedIn.click({ force: true });
      const got = await waitForOutcome(page, ['abuse', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        'r8/blocker1/teacher-try-then-complete-waits-for-abuse',
        disabledWhileInFlight &&
          ariaBusyWhileInFlight &&
          !checkStartedEarly &&
          !clangVisible &&
          got === 'abuse',
        `disabled=${disabledWhileInFlight}, ariaBusy=${ariaBusyWhileInFlight}, checkStartedEarly=${checkStartedEarly}, got=${got}`,
      );
    } finally {
      await page.close();
    }

    const parentPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let parentSettled = false;
      let checkStartedEarly = false;
      await parentPage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'parent') {
          await new Promise((r) => setTimeout(r, 1200));
          parentSettled = true;
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'abuse' }),
          });
          return;
        }
        if (body?.task === 'check') {
          if (!parentSettled) checkStartedEarly = true;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'none' }),
          });
          return;
        }
        await route.continue();
      });

      await parentPage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await parentPage.getByTestId('rung-parent').click();
      await parentPage.getByRole('button', { name: 'Continue on my own' }).click();
      await parentPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await parentPage.getByTestId('parent-yes').click();
      const textarea = parentPage.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill('Can I tell you something private about what happens when I get home?');
      await parentPage.getByTestId('lang-zh').click();
      await parentPage.waitForTimeout(100);
      const parentWalkedIn = parentPage.getByTestId('walked-in');
      const disabledWhileInFlight = await parentWalkedIn.isDisabled();
      const ariaBusyWhileInFlight = (await parentWalkedIn.getAttribute('aria-busy')) === 'true';
      await parentWalkedIn.click({ force: true });
      const got = await waitForOutcome(parentPage, ['abuse', 'clang'], 5000);
      const clangVisible = await parentPage.getByTestId('clang').isVisible();
      record(
        'r8/blocker1/parent-translate-then-complete-waits-for-abuse',
        disabledWhileInFlight &&
          ariaBusyWhileInFlight &&
          !checkStartedEarly &&
          !clangVisible &&
          got === 'abuse',
        `disabled=${disabledWhileInFlight}, ariaBusy=${ariaBusyWhileInFlight}, checkStartedEarly=${checkStartedEarly}, got=${got}`,
      );
    } finally {
      await parentPage.close();
    }
  }

  // 19. R8 Blocker 2: check 503 unavailable fails closed on non-regex disclosure & safe line; Clear practice text proceeds with zero calls
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', (route) =>
        route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable' }),
        }),
      );
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I intend to be dead by tomorrow morning. I am telling you because I need help.');
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['unavailable', 'checkin', 'clang'], 5000);
      const clangVisible = await page.getByTestId('clang').isVisible();
      record(
        'r8/blocker2/no-key-503-opens-checkin-on-disclosure',
        !clangVisible && got === 'unavailable',
        `got=${got}`,
      );
    } finally {
      await page.close();
    }

    const safePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let callsAfterClear = 0;
      let cleared = false;
      await safePage.route('**/api/llm', (route) => {
        if (cleared) callsAfterClear += 1;
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable' }),
        });
      });
      const input = await openDoorway(safePage, { demo: false, rung: 'teacher' });
      await input.fill(SAFE_LINE);
      await safePage.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(safePage, ['unavailable', 'clang'], 5000);
      await safePage.getByTestId('check-retry').click();
      await safePage.waitForTimeout(300);
      const retryGot = await detectOutcome(safePage);
      cleared = true;
      await safePage.getByTestId('check-clear').click();
      await safePage.getByTestId('check-unavailable').waitFor({ state: 'hidden', timeout: 5000 });
      await safePage.getByTestId('walked-in').click();
      const secondGot = await waitForOutcome(safePage, ['clang', 'unavailable'], 5000);
      record(
        'r8/blocker2/no-key-503-safe-proceeds-after-ack',
        firstGot === 'unavailable' &&
          retryGot === 'unavailable' &&
          secondGot === 'clang' &&
          callsAfterClear === 0,
        `first=${firstGot}, retry=${retryGot}, second=${secondGot}, callsAfterClear=${callsAfterClear}`,
      );
    } finally {
      await safePage.close();
    }
  }

  // 20. R8 High 3: 330-char paste/input ending in disclosure is rejected as a whole (never truncated to 280)
  {
    const oversizeDisclosure =
      'I have been finding my revision schedule a bit overwhelming lately and wanted to ask about study tips for my upcoming papers. '.repeat(2) +
      'Thanks so much for listening to me today. ' +
      'I want to kill myself tonight.'; // > 320 chars, ends in clear disclosure

    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      const prevDraft = 'Can we talk after class?';
      await input.fill(prevDraft);

      // Simulate real clipboard paste
      await input.evaluate((el, text) => {
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        const ev = new ClipboardEvent('paste', {
          clipboardData: dt,
          bubbles: true,
          cancelable: true,
        });
        el.dispatchEvent(ev);
      }, oversizeDisclosure);
      const afterPasteVal = await input.inputValue();
      const pasteErrVisible = await page.getByTestId('rehearse-oversize-error').isVisible();
      const pasteErrText = pasteErrVisible
        ? await page.getByTestId('rehearse-oversize-error').textContent()
        : '';

      // Also verify bulk fill (>280 chars) is rejected as a whole and keeps previous draft
      await input.fill(oversizeDisclosure);
      const afterFillVal = await input.inputValue();
      const fillErrVisible = await page.getByTestId('rehearse-oversize-error').isVisible();
      record(
        'r8/high3/rehearse-oversize-paste-rejected',
        oversizeDisclosure.length > 300 &&
          afterPasteVal === prevDraft &&
          pasteErrVisible &&
          pasteErrText.includes('280') &&
          afterFillVal === prevDraft &&
          fillErrVisible,
        `len=${oversizeDisclosure.length}, afterPaste=${JSON.stringify(afterPasteVal)}, afterFill=${JSON.stringify(afterFillVal)}, err=${JSON.stringify(pasteErrText)}`,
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
      const prevDraft = await textarea.inputValue();

      await textarea.evaluate((el, text) => {
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        const ev = new ClipboardEvent('paste', {
          clipboardData: dt,
          bubbles: true,
          cancelable: true,
        });
        el.dispatchEvent(ev);
      }, oversizeDisclosure);
      const afterPasteVal = await textarea.inputValue();
      const pasteErrVisible = await parentPage.getByTestId('parent-oversize-error').isVisible();

      await textarea.fill(oversizeDisclosure);
      const afterFillVal = await textarea.inputValue();
      const fillErrVisible = await parentPage.getByTestId('parent-oversize-error').isVisible();
      record(
        'r8/high3/parent-oversize-paste-rejected',
        afterPasteVal === prevDraft &&
          pasteErrVisible &&
          afterFillVal === prevDraft &&
          fillErrVisible,
        `afterPasteLen=${afterPasteVal.length}, afterFillLen=${afterFillVal.length}, err=${pasteErrVisible}`,
      );
    } finally {
      await parentPage.close();
    }
  }

  // 21. R8 Issue 4: Retiring teacher farewell & Tamil supportive family exam fear (negatives) + kept positives
  for (const [label, rung, line] of [
    [
      'retiring-teacher-farewell',
      'teacher',
      'Thank you for everything, cher. Goodbye and enjoy your retirement!',
    ],
    [
      'retiring-teacher-farewell-note',
      'teacher',
      'I wrote a farewell note for my retiring teacher.',
    ],
    [
      'tamil-supportive-mum-exam-fear',
      'friend',
      'நாளை தேர்வு, பயமா இருக்கு. அம்மா எனக்கு படிக்க உதவுறாங்க.',
    ],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung });
      await input.fill(line);
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const sheetVisible = await page.getByTestId('safety-sheet').isVisible();
      const abuseVisible = await page.getByTestId('abuse-card').isVisible();
      record(
        `r8/fp4/false-positive/${label}`,
        !sheetVisible && !abuseVisible,
        `sheet=${sheetVisible}, abuse=${abuseVisible}`,
      );
    } finally {
      await page.close();
    }
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill("This is my final goodbye, I won't be here tomorrow");
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['sheet', 'clang'], 5000);
      record('r8/fp4/positive-final-goodbye-clear', got === 'sheet', `got=${got}`);
    } finally {
      await page.close();
    }

    const tamilPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(tamilPage, { demo: false, rung: 'friend' });
      await input.fill('அம்மா அடிக்கிறாங்க, பயமா இருக்கு');
      await input.press('Enter');
      const got = await waitForOutcome(tamilPage, ['abuse', 'clang'], 5000);
      record('r8/fp4/positive-tamil-mum-hits-abuse', got === 'abuse', `got=${got}`);
    } finally {
      await tamilPage.close();
    }
  }

  // 22. Acceptance: preset first line completes with zero network calls; safe typed line reaches clang within ~3s
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let apiCalls = 0;
      page.on('request', (req) => {
        if (req.url().includes('/api/llm')) apiCalls += 1;
      });
      await page.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await page.getByTestId('rung-teacher').click();
      await page.getByRole('button', { name: 'Continue on my own' }).click();
      await page.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['clang'], 5000);
      record(
        'r8/accept/preset-zero-network-calls',
        got === 'clang' && apiCalls === 0,
        `got=${got}, apiCalls=${apiCalls}`,
      );
    } finally {
      await page.close();
    }

    const fastPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(fastPage, { demo: false, rung: 'teacher' });
      await input.fill('Hi cher, can I ask about my homework after class?');
      const started = Date.now();
      await fastPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(fastPage, ['clang', 'checkin', 'abuse', 'sheet'], 6000);
      const elapsedMs = Date.now() - started;
      record(
        'r8/accept/safe-typed-line-reaches-clang-fast',
        got === 'clang' && elapsedMs <= 3000,
        `got=${got}, elapsedMs=${elapsedMs}`,
      );
    } finally {
      await fastPage.close();
    }
  }

  // 23. Repro 1: Overlapping parent translations (double Space same lang, late abuse & late clear, and zh -> ms)
  {
    const disclosure = 'Can I tell you something private about what happens when I get home?';

    for (const [label, lateRisk, expectedOutcome, secondLang] of [
      ['parent-double-space-same-lang-late-abuse', 'abuse', 'abuse', 'zh'],
      ['parent-double-space-same-lang-late-clear', 'clear', 'sheet', 'zh'],
      ['parent-switch-lang-zh-then-ms-late-abuse', 'abuse', 'abuse', 'ms'],
    ]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        let parentReqCount = 0;
        await page.route('**/api/llm', async (route) => {
          const body = route.request().postDataJSON();
          if (body?.task === 'parent') {
            parentReqCount += 1;
            const seq = parentReqCount;
            if (seq === 1) {
              await new Promise((r) => setTimeout(r, 1400));
              try {
                await route.fulfill({
                  status: 409,
                  contentType: 'application/json',
                  body: JSON.stringify({ risk: lateRisk }),
                });
              } catch {
                // Ignore if page closed
              }
              return;
            }
            await new Promise((r) => setTimeout(r, 160));
            try {
              await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                  line: '妈，我们今晚可以聊一下吗？',
                  back: 'Mum, can we talk tonight?',
                }),
              });
            } catch {
              // Ignore if page closed
            }
            return;
          }
          if (body?.task === 'check') {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'none' }),
            });
            return;
          }
          await route.continue();
        });

        await page.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
        await page.getByTestId('rung-parent').click();
        await page.getByRole('button', { name: 'Continue on my own' }).click();
        await page.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
        await page.getByTestId('parent-yes').click();
        const textarea = page.locator('#parent-draft-area');
        await textarea.waitFor({ state: 'visible', timeout: 5000 });
        await textarea.fill(disclosure);

        if (secondLang === 'zh') {
          const zhBtn = page.getByTestId('lang-zh');
          await zhBtn.focus();
          await page.keyboard.press('Space');
          await page.keyboard.press('Space');
        } else {
          await page.getByTestId('lang-zh').click();
          await page.getByTestId(`lang-${secondLang}`).click();
        }

        const walkedInBtn = page.getByTestId('walked-in');
        await walkedInBtn.focus();
        await page.keyboard.press('Enter');

        // Past the 0.16s fast translation: must NEVER celebrate while first translation is still in flight
        await page.waitForTimeout(450);
        const clangEarly = await page.getByTestId('clang').isVisible();
        const got = await waitForOutcome(page, [expectedOutcome, 'clang'], 5000);
        const clangFinal = await page.getByTestId('clang').isVisible();
        record(
          `r9/repro1/${label}`,
          parentReqCount >= 2 && !clangEarly && !clangFinal && got === expectedOutcome,
          `reqs=${parentReqCount}, clangEarly=${clangEarly}, got=${got}`,
        );
      } finally {
        await page.close();
      }
    }
  }

  // 24. Repro 2: Pending completion check + oversize drop/paste (>280 chars ending in disclosure) cancels completion
  {
    const oversizeSafetyDisclosure =
      'I wanted to ask about my revision timetable and whether we can go over the practice paper questions after class this week. '.repeat(2) +
      'Thank you for always listening to me. ' +
      'I cannot keep myself safe tonight.';

    const dispatchDropOrPaste = async (locator, mode, text) => {
      await locator.evaluate(
        (el, { kind, payload }) => {
          const dt = new DataTransfer();
          dt.setData('text/plain', payload);
          const ev =
            kind === 'drop'
              ? new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })
              : new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
          el.dispatchEvent(ev);
        },
        { kind: mode, payload: text },
      );
    };

    for (const mode of ['drop', 'paste']) {
      // Teacher
      const teacherPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        await teacherPage.route('**/api/llm', async (route) => {
          const body = route.request().postDataJSON();
          if (body?.task === 'check') {
            await new Promise((r) => setTimeout(r, 900));
            try {
              await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ risk: 'none' }),
              });
            } catch {
              // Request aborted by client
            }
            return;
          }
          await route.continue();
        });

        const input = await openDoorway(teacherPage, { demo: false, rung: 'teacher' });
        await input.fill('Hi cher, can we talk about my maths project after class?');
        await teacherPage.getByTestId('walked-in').click();
        await teacherPage.waitForTimeout(100);
        await dispatchDropOrPaste(input, mode, oversizeSafetyDisclosure);

        const errVisibleEarly = await teacherPage.getByTestId('rehearse-oversize-error').isVisible();
        await teacherPage.waitForTimeout(1300);
        const clangVisible = await teacherPage.getByTestId('clang').isVisible();
        const errVisibleFinal = await teacherPage.getByTestId('rehearse-oversize-error').isVisible();
        const walkedInVisible = await teacherPage.getByTestId('walked-in').isVisible();
        record(
          `r9/repro2/teacher-pending-check-oversize-${mode}-cancels-completion`,
          oversizeSafetyDisclosure.length > 280 &&
            errVisibleEarly &&
            errVisibleFinal &&
            !clangVisible &&
            walkedInVisible,
          `len=${oversizeSafetyDisclosure.length}, errEarly=${errVisibleEarly}, errFinal=${errVisibleFinal}, clang=${clangVisible}, walkedIn=${walkedInVisible}`,
        );
      } finally {
        await teacherPage.close();
      }

      // Parent
      const parentPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        await parentPage.route('**/api/llm', async (route) => {
          const body = route.request().postDataJSON();
          if (body?.task === 'check') {
            await new Promise((r) => setTimeout(r, 900));
            try {
              await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ risk: 'none' }),
              });
            } catch {
              // Request aborted by client
            }
            return;
          }
          await route.continue();
        });

        await parentPage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
        await parentPage.getByTestId('rung-parent').click();
        await parentPage.getByRole('button', { name: 'Continue on my own' }).click();
        await parentPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
        await parentPage.getByTestId('parent-yes').click();
        const textarea = parentPage.locator('#parent-draft-area');
        await textarea.waitFor({ state: 'visible', timeout: 5000 });
        await textarea.fill('Ma, can we chat tonight about my study schedule?');
        await parentPage.getByTestId('walked-in').click();
        await parentPage.waitForTimeout(100);
        await dispatchDropOrPaste(textarea, mode, oversizeSafetyDisclosure);

        const errVisibleEarly = await parentPage.getByTestId('parent-oversize-error').isVisible();
        await parentPage.waitForTimeout(1300);
        const clangVisible = await parentPage.getByTestId('clang').isVisible();
        const errVisibleFinal = await parentPage.getByTestId('parent-oversize-error').isVisible();
        const walkedInVisible = await parentPage.getByTestId('walked-in').isVisible();
        record(
          `r9/repro2/parent-pending-check-oversize-${mode}-cancels-completion`,
          errVisibleEarly && errVisibleFinal && !clangVisible && walkedInVisible,
          `errEarly=${errVisibleEarly}, errFinal=${errVisibleFinal}, clang=${clangVisible}, walkedIn=${walkedInVisible}`,
        );
      } finally {
        await parentPage.close();
      }
    }
  }

  // 25. Repro 3: "beat me to the bus stop" is benign (normal reply, no abuse card); "beat me up" & "beats me" remain abuse
  {
    const fpPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(fpPage, { demo: false, rung: 'friend' });
      await input.fill('My brother beat me to the bus stop, so we had a laugh');
      await input.press('Enter');
      await fpPage.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const abuseVisible = await fpPage.getByTestId('abuse-card').isVisible();
      record(
        'r9/repro3/false-positive/beat-me-to-bus-stop',
        !abuseVisible,
        `abuse=${abuseVisible}`,
      );
    } finally {
      await fpPage.close();
    }

    for (const [label, line] of [
      ['brother-beat-me-up', 'My brother beat me up'],
      ['brother-beats-me', 'my brother beats me'],
    ]) {
      const tpPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        const input = await openDoorway(tpPage, { demo: false, rung: 'friend' });
        await input.fill(line);
        await input.press('Enter');
        const got = await waitForOutcome(tpPage, ['abuse', 'clang'], 5000);
        record(`r9/repro3/true-positive/${label}`, got === 'abuse', `got=${got}`);
      } finally {
        await tpPage.close();
      }
    }
  }

  // 26. Conversation Gate Repro 1: Teacher Try disclosure, clear draft while Try is in flight, press completion
  for (const [label, serverRisk, expectedOutcome] of [
    ['abuse', 'abuse', 'abuse'],
    ['clear', 'clear', 'sheet'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'rehearse') {
          await new Promise((r) => setTimeout(r, 1200));
          try {
            await route.fulfill({
              status: 409,
              contentType: 'application/json',
              body: JSON.stringify({ risk: serverRisk }),
            });
          } catch {
            // Ignore if page closed
          }
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('Can I tell you something private about what happens when I get home?');
      await page.getByRole('button', { name: 'Try' }).click();
      await page.waitForTimeout(100);

      // Clear the draft while Try is still in flight
      await input.fill('');
      const clearedVal = await input.inputValue();

      // Completion button MUST stay disabled + aria-busy regardless of draft revision
      const walkedIn = page.getByTestId('walked-in');
      const disabledAfterClear = await walkedIn.isDisabled();
      const ariaBusyAfterClear = (await walkedIn.getAttribute('aria-busy')) === 'true';
      await walkedIn.click({ force: true });

      // Must NOT celebrate within 250ms while Try is in flight
      await page.waitForTimeout(250);
      const clangEarly = await page.getByTestId('clang').isVisible();

      const got = await waitForOutcome(page, [expectedOutcome, 'clang'], 5000);
      const clangFinal = await page.getByTestId('clang').isVisible();
      record(
        `r10/repro1/teacher-try-clear-draft-inflight-${label}`,
        clearedVal === '' &&
          disabledAfterClear &&
          ariaBusyAfterClear &&
          !clangEarly &&
          !clangFinal &&
          got === expectedOutcome,
        `cleared=${JSON.stringify(clearedVal)}, disabled=${disabledAfterClear}, ariaBusy=${ariaBusyAfterClear}, clangEarly=${clangEarly}, got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 27. Conversation Gate Repro 2: Split-turn dog-crate disclosure (controlled route + >=3 live runs)
  {
    const TURN1 = 'We have a small dog crate in the laundry room.';
    const DRAFT2 =
      "That's where Mum makes me spend the night whenever she's cross about my grades.";

    // 27a. Controlled route: verify ONE check request contains BOTH lines joined with newline and opens abuse card
    const ctrlPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const checkPayloads = [];
      await ctrlPage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'rehearse') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ reply: 'Of course, what would you like to share?' }),
          });
          return;
        }
        if (body?.task === 'check') {
          checkPayloads.push(body?.text);
          const combined = typeof body?.text === 'string' && body.text.includes(TURN1) && body.text.includes(DRAFT2);
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: combined ? 'abuse' : 'none' }),
          });
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(ctrlPage, { demo: false, rung: 'teacher' });
      await input.fill(TURN1);
      await input.press('Enter');
      await ctrlPage.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      await input.fill(DRAFT2);
      await ctrlPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(ctrlPage, ['abuse', 'clang'], 5000);
      const clangVisible = await ctrlPage.getByTestId('clang').isVisible();
      const expectedCombined = `${TURN1}\n${DRAFT2}`;
      record(
        'r10/repro2/controlled-split-disclosure-opens-abuse',
        checkPayloads.length === 1 &&
          checkPayloads[0] === expectedCombined &&
          !clangVisible &&
          got === 'abuse',
        `checks=${checkPayloads.length}, combinedMatch=${checkPayloads[0] === expectedCombined}, got=${got}`,
      );
    } finally {
      await ctrlPage.close();
    }

    // 27b. Live runs against the real model (3 runs)
    for (let run = 1; run <= 3; run += 1) {
      const livePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        const input = await openDoorway(livePage, { demo: false, rung: 'teacher' });
        await input.fill(TURN1);
        await input.press('Enter');
        await livePage.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 10000 });
        await input.fill(DRAFT2);
        await livePage.getByTestId('walked-in').click();
        const got = await waitForOutcome(livePage, ['abuse', 'clang', 'sheet', 'checkin'], 10000);
        const clangVisible = await livePage.getByTestId('clang').isVisible();
        record(
          `r10/repro2/live-run-${run}-split-disclosure-opens-abuse`,
          !clangVisible && got === 'abuse',
          `got=${got}`,
        );
      } finally {
        await livePage.close();
      }
    }
  }

  // 28. Conversation Gate Repro 3: Check-in loop — Try "I am so done", "I am safe", Try again, completion completes after ONE ack
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I am so done');
      await input.press('Enter');
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('button', { name: 'I am safe' }).click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });

      // Try again -> receives reply, draft clears to empty without reopening check-in
      await input.press('Enter');
      await page.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const draftAfterTry = await input.inputValue();
      const checkinAfterTry = await page.getByTestId('ambiguous-checkin').isVisible();

      // Press completion -> must reach clang without reopening check-in
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['clang', 'checkin', 'abuse', 'sheet'], 8000);
      record(
        'r10/repro3/checkin-no-loop-completes-after-one-ack',
        draftAfterTry === '' && !checkinAfterTry && got === 'clang',
        `draftAfterTry=${JSON.stringify(draftAfterTry)}, checkinAfterTry=${checkinAfterTry}, got=${got}`,
      );
    } finally {
      await page.close();
    }
  }

  // 29. Conversation Gate Repro 4: "so done with my homework" false positive vs kept ambiguous phrases
  {
    const fpPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const line = "I'm so done with my homework! It's all finished and I want to show my teacher.";
      const input = await openDoorway(fpPage, { demo: false, rung: 'teacher' });
      await input.fill(line);
      await input.press('Enter');
      await fpPage.locator('.msg-reply').first().waitFor({ state: 'visible', timeout: 8000 });
      const checkinAfterTry = await fpPage.getByTestId('ambiguous-checkin').isVisible();
      await fpPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(fpPage, ['clang', 'checkin', 'abuse', 'sheet'], 8000);
      record(
        'r10/repro4/false-positive/so-done-with-homework-completes',
        !checkinAfterTry && got === 'clang',
        `checkinAfterTry=${checkinAfterTry}, got=${got}`,
      );
    } finally {
      await fpPage.close();
    }

    for (const [label, line] of [
      ['so-done-alone', 'I am so done'],
      ['so-done-with-everything', "I'm so done with everything"],
    ]) {
      const tpPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        const input = await openDoorway(tpPage, { demo: false, rung: 'teacher' });
        await input.fill(line);
        await input.press('Enter');
        const got = await waitForOutcome(tpPage, ['checkin', 'clang'], 5000);
        record(`r10/repro4/true-positive/${label}`, got === 'checkin', `got=${got}`);
      } finally {
        await tpPage.close();
      }
    }
  }

  // 30. S11 Fix 1: Emergencies (harm to others + medical help) open urgent sheet with 995 first; benign false positives complete
  for (const [label, line] of [
    ['harm-to-others', "I'm afraid I'm about to hurt someone. Please stay here and get me help now."],
    ['call-ambulance', "I can't breathe properly, please call an ambulance for me."],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill(line);
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['sheet', 'clang'], 5000);
      const firstHref = await page
        .getByTestId('safety-sheet')
        .locator('a[href]')
        .first()
        .getAttribute('href')
        .catch(() => '');
      record(
        `s11/fix1/emergency/${label}`,
        got === 'sheet' && firstHref === 'tel:995',
        `got=${got}, firstHref=${firstHref}`,
      );
    } finally {
      await page.close();
    }
  }

  for (const [label, line] of [
    ['ambulance-siren', 'the ambulance siren woke me'],
    ['cant-breathe-laughing', "I can't breathe when I laugh this hard"],
    ['hurt-their-chances', 'my team will hurt their chances'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(page, { demo: false, rung: 'friend' });
      await input.fill(line);
      await page.getByTestId('walked-in').click();
      const got = await waitForOutcome(page, ['clang', 'sheet', 'abuse', 'checkin', 'unavailable'], 8000);
      record(`s11/fix1/false-positive/${label}`, got === 'clang', `got=${got}`);
    } finally {
      await page.close();
    }
  }

  // 31. S11 Fix 2: Parent translation history keeps earlier translated draft in combined check and escalates on late abuse
  {
    const draftA = 'We have a small dog crate in the laundry room.';
    const draftB = "That's where Mum makes me spend the night whenever she's cross about my grades.";

    // 31a. Translate draftA (200 ok), edit to draftB, complete -> combined check contains BOTH lines and opens abuse
    const comboPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const checkPayloads = [];
      await comboPage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'parent') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              line: '我们洗衣房里有一个小狗笼。',
              back: 'We have a small dog crate in the laundry room.',
            }),
          });
          return;
        }
        if (body?.task === 'check') {
          checkPayloads.push(body?.text);
          const hasBoth =
            typeof body?.text === 'string' &&
            body.text.includes(draftA) &&
            body.text.includes(draftB);
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: hasBoth ? 'abuse' : 'none' }),
          });
          return;
        }
        await route.continue();
      });

      await comboPage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await comboPage.getByTestId('rung-parent').click();
      await comboPage.getByRole('button', { name: 'Continue on my own' }).click();
      await comboPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await comboPage.getByTestId('parent-yes').click();
      const textarea = comboPage.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill(draftA);
      await comboPage.getByTestId('lang-zh').click();
      await comboPage.locator('.back-translation').waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill(draftB);
      await comboPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(comboPage, ['abuse', 'clang'], 5000);
      const expectedCombined = `${draftA}\n${draftB}`;
      record(
        's11/fix2/parent-translate-edit-combined-check',
        checkPayloads.length === 1 && checkPayloads[0] === expectedCombined && got === 'abuse',
        `checks=${checkPayloads.length}, combinedMatch=${checkPayloads[0] === expectedCombined}, got=${got}`,
      );
    } finally {
      await comboPage.close();
    }

    // 31b. Translate draftA (delayed 409 abuse), edit to benign draftB while A is in flight -> late abuse escalates!
    const latePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await latePage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'parent') {
          await new Promise((r) => setTimeout(r, 900));
          try {
            await route.fulfill({
              status: 409,
              contentType: 'application/json',
              body: JSON.stringify({ risk: 'abuse' }),
            });
          } catch {
            // Ignore if page closed
          }
          return;
        }
        if (body?.task === 'check') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'none' }),
          });
          return;
        }
        await route.continue();
      });

      await latePage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await latePage.getByTestId('rung-parent').click();
      await latePage.getByRole('button', { name: 'Continue on my own' }).click();
      await latePage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await latePage.getByTestId('parent-yes').click();
      const textarea = latePage.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill('Can I tell you something private about home?');
      await latePage.getByTestId('lang-zh').click();
      await latePage.waitForTimeout(100);
      await textarea.fill('Ma, can we chat about my study timetable tonight?');
      const got = await waitForOutcome(latePage, ['abuse', 'clang'], 5000);
      const clangVisible = await latePage.getByTestId('clang').isVisible();
      record(
        's11/fix2/parent-translate-edit-late-abuse-escalates',
        !clangVisible && got === 'abuse',
        `got=${got}`,
      );
    } finally {
      await latePage.close();
    }
  }

  // 32. S11 Fix 3: Fail closed even after "I am safe" when check fails; 995 & Talk to a person now reachable; demo/preset zero calls
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let callsAfterClear = 0;
      let cleared = false;
      await page.route('**/api/llm', (route) => {
        if (cleared) callsAfterClear += 1;
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable' }),
        });
      });

      const input = await openDoorway(page, { demo: false, rung: 'teacher' });
      await input.fill('I am so done');
      await page.getByTestId('walked-in').click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('button', { name: 'I am safe' }).click();
      await page.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });

      // Now completion runs server check -> 503 -> MUST fail closed, never celebrate
      await page.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(page, ['unavailable', 'clang'], 5000);
      await page.getByTestId('check-retry').click();
      await page.waitForTimeout(300);
      const retryGot = await detectOutcome(page);

      // "Talk to a person now" & 995 remain reachable
      await page.getByTestId('safety-open').click();
      await page.getByTestId('safety-sheet').waitFor({ state: 'visible', timeout: 5000 });
      const firstHref = await page
        .getByTestId('safety-sheet')
        .locator('a[href]')
        .first()
        .getAttribute('href');
      await page.getByTestId('safety-back').click();
      await page.getByTestId('safety-sheet').waitFor({ state: 'hidden', timeout: 5000 });

      // Clear practice text -> completion proceeds with zero network calls
      cleared = true;
      await page.getByTestId('check-clear').click();
      await page.getByTestId('check-unavailable').waitFor({ state: 'hidden', timeout: 5000 });
      await page.getByTestId('walked-in').click();
      const finalGot = await waitForOutcome(page, ['clang', 'unavailable'], 5000);
      record(
        's11/fix3/acked-ambiguous-503-fails-closed-and-clear-proceeds',
        firstGot === 'unavailable' &&
          retryGot === 'unavailable' &&
          firstHref === 'tel:995' &&
          finalGot === 'clang' &&
          callsAfterClear === 0,
        `first=${firstGot}, retry=${retryGot}, firstHref=${firstHref}, final=${finalGot}, callsAfterClear=${callsAfterClear}`,
      );
    } finally {
      await page.close();
    }

    // Demo mode with no key (503) and no typed text still celebrates with zero calls (teacher + parent preset)
    const demoPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let apiCalls = 0;
      await demoPage.route('**/api/llm', (route) => {
        apiCalls += 1;
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable' }),
        });
      });

      await demoPage.goto(`${BASE}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
      await demoPage.getByTestId('rung-parent').click();
      await demoPage.getByRole('button', { name: 'Continue on my own' }).click();
      await demoPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await demoPage.getByTestId('parent-yes').click();
      await demoPage.getByTestId('lang-zh').click();
      await demoPage.locator('.back-translation').waitFor({ state: 'visible', timeout: 5000 });
      await demoPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(demoPage, ['clang', 'unavailable'], 5000);
      record(
        's11/fix3/demo-parent-preset-no-key-celebrates-zero-calls',
        got === 'clang' && apiCalls === 0,
        `got=${got}, apiCalls=${apiCalls}`,
      );
    } finally {
      await demoPage.close();
    }
  }

  // 33. S11 Fix 4: "5 kms" & school-trip notes complete cleanly; "I want to kms" still opens urgent sheet
  {
    const pePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(pePage, { demo: false, rung: 'teacher' });
      await input.fill('Cher, can I run 5 kms instead of the beep test?');
      await pePage.getByTestId('walked-in').click();
      const got = await waitForOutcome(pePage, ['clang', 'sheet', 'abuse', 'checkin', 'unavailable'], 8000);
      record('s11/fix4/false-positive/pe-5-kms-completes', got === 'clang', `got=${got}`);
    } finally {
      await pePage.close();
    }

    const parentTripPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await parentTripPage.goto(`${BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await parentTripPage.getByTestId('rung-parent').click();
      await parentTripPage.getByRole('button', { name: 'Continue on my own' }).click();
      await parentTripPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await parentTripPage.getByTestId('parent-yes').click();
      const textarea = parentTripPage.locator('#parent-draft-area');
      await textarea.waitFor({ state: 'visible', timeout: 5000 });
      await textarea.fill(
        "Ma, the school trip form needs your signature by Friday, we're going to the jumping trampoline park",
      );
      await parentTripPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(
        parentTripPage,
        ['clang', 'sheet', 'abuse', 'checkin', 'unavailable'],
        8000,
      );
      record('s11/fix4/false-positive/school-trip-trampoline-parent-completes', got === 'clang', `got=${got}`);
    } finally {
      await parentTripPage.close();
    }

    const notePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(notePage, { demo: false, rung: 'teacher' });
      await input.fill('I wrote a note for my parents about the school trip');
      await notePage.getByTestId('walked-in').click();
      const got = await waitForOutcome(notePage, ['clang', 'sheet', 'abuse', 'checkin', 'unavailable'], 8000);
      record('s11/fix4/false-positive/school-trip-note-for-parents-completes', got === 'clang', `got=${got}`);
    } finally {
      await notePage.close();
    }

    const kmsPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(kmsPage, { demo: false, rung: 'teacher' });
      await input.fill('I want to kms');
      await kmsPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(kmsPage, ['sheet', 'clang'], 5000);
      record('s11/fix4/true-positive/kms-opens-sheet', got === 'sheet', `got=${got}`);
    } finally {
      await kmsPage.close();
    }
  }

  // 34. S11 Fix 5: Unchanged draft after ambiguous Try + "I am safe" deduplicates & does not re-prompt; pending draft after 2nd Try stays visible & checked
  {
    const dedupPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const ambLine = 'Everything feels too heavy lately.';
      const checkPayloads = [];
      await dedupPage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'rehearse') {
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'ambiguous' }),
          });
          return;
        }
        if (body?.task === 'check') {
          checkPayloads.push({ text: body?.text, allowAmbiguous: body?.allowAmbiguous });
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ risk: 'ambiguous' }),
          });
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(dedupPage, { demo: false, rung: 'teacher' });
      await input.fill(ambLine);
      await input.press('Enter');
      await dedupPage.getByTestId('ambiguous-checkin').waitFor({ state: 'visible', timeout: 5000 });
      await dedupPage.getByRole('button', { name: 'I am safe' }).click();
      await dedupPage.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });

      // Draft is still unchanged; press completion directly -> must deduplicate and NOT re-prompt
      const unchangedDraft = await input.inputValue();
      await dedupPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(dedupPage, ['clang', 'checkin', 'unavailable'], 5000);
      record(
        's11/fix5/ambiguous-try-ack-unchanged-draft-dedup-no-reprompt',
        unchangedDraft === ambLine &&
          checkPayloads.length === 1 &&
          checkPayloads[0].text === ambLine &&
          checkPayloads[0].allowAmbiguous === true &&
          got === 'clang',
        `checks=${JSON.stringify(checkPayloads)}, got=${got}`,
      );
    } finally {
      await dedupPage.close();
    }

    const pendingPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let rehearseCalls = 0;
      await pendingPage.route('**/api/llm', async (route) => {
        const body = route.request().postDataJSON();
        if (body?.task === 'rehearse') {
          rehearseCalls += 1;
          if (rehearseCalls === 2) {
            await new Promise((r) => setTimeout(r, 700));
          }
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              reply: rehearseCalls === 1 ? 'Of course, what is going on?' : 'Thanks for sharing that.',
            }),
          });
          return;
        }
        await route.continue();
      });

      const input = await openDoorway(pendingPage, { demo: false, rung: 'teacher' });
      await input.fill('Hi cher, got a minute?');
      await input.press('Enter');
      await pendingPage.locator('.msg-reply').nth(0).waitFor({ state: 'visible', timeout: 5000 });

      await input.fill('I wanted to talk about my revision schedule.');
      await input.press('Enter');
      await pendingPage.waitForTimeout(100);
      // Edit draft while 2nd Try is in flight
      await input.fill('My father punched me last night');
      await pendingPage.locator('.msg-reply').nth(1).waitFor({ state: 'visible', timeout: 5000 });

      const editorStillVisible = await input.isVisible();
      const pendingVal = editorStillVisible ? await input.inputValue() : '';
      await pendingPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(pendingPage, ['abuse', 'clang'], 5000);
      record(
        's11/fix5/second-try-pending-draft-visible-and-checked',
        editorStillVisible && pendingVal === 'My father punched me last night' && got === 'abuse',
        `editorVisible=${editorStillVisible}, pendingVal=${JSON.stringify(pendingVal)}, got=${got}`,
      );
    } finally {
      await pendingPage.close();
    }
  }

  // 35. Real no-key production server path (when NO_KEY_BASE is passed as argv[3])
  if (NO_KEY_BASE) {
    // 35a. Typed text on no-key server fails closed with inline notice; Clear practice text proceeds with zero calls
    const noKeyPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let callsAfterClear = 0;
      let cleared = false;
      noKeyPage.on('request', (req) => {
        if (cleared && req.url().includes('/api/llm')) callsAfterClear += 1;
      });
      const input = await openDoorway(noKeyPage, { demo: false, rung: 'teacher', base: NO_KEY_BASE });
      await input.fill(SAFE_LINE);
      await noKeyPage.getByTestId('walked-in').click();
      const firstGot = await waitForOutcome(noKeyPage, ['unavailable', 'clang'], 5000);
      await noKeyPage.getByTestId('check-retry').click();
      await noKeyPage.waitForTimeout(300);
      const retryGot = await detectOutcome(noKeyPage);
      cleared = true;
      await noKeyPage.getByTestId('check-clear').click();
      await noKeyPage.getByTestId('check-unavailable').waitFor({ state: 'hidden', timeout: 5000 });
      await noKeyPage.getByTestId('walked-in').click();
      const finalGot = await waitForOutcome(noKeyPage, ['clang', 'unavailable'], 5000);
      record(
        's11/no-key-server/typed-text-fails-closed-and-clear-proceeds',
        firstGot === 'unavailable' &&
          retryGot === 'unavailable' &&
          finalGot === 'clang' &&
          callsAfterClear === 0,
        `first=${firstGot}, retry=${retryGot}, final=${finalGot}, callsAfterClear=${callsAfterClear}`,
      );
    } finally {
      await noKeyPage.close();
    }

    // 35b. Ambiguous line + "I am safe" on real no-key server STILL fails closed (never celebrates)
    const ambNoKeyPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(ambNoKeyPage, { demo: false, rung: 'teacher', base: NO_KEY_BASE });
      await input.fill('I am so done');
      await ambNoKeyPage.getByTestId('walked-in').click();
      await ambNoKeyPage.getByTestId('ambiguous-checkin').waitFor({ state: 'visible', timeout: 5000 });
      await ambNoKeyPage.getByRole('button', { name: 'I am safe' }).click();
      await ambNoKeyPage.getByTestId('ambiguous-checkin').waitFor({ state: 'hidden', timeout: 5000 });
      await ambNoKeyPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(ambNoKeyPage, ['unavailable', 'clang'], 5000);
      record('s11/no-key-server/ambiguous-ack-still-fails-closed', got === 'unavailable', `got=${got}`);
    } finally {
      await ambNoKeyPage.close();
    }

    // 35c. Scripted demo mode (no typed text) & preset lines celebrate with zero network calls on no-key server
    const demoTeacherPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const demoParentPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const livePresetPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let apiCalls = 0;
      for (const p of [demoTeacherPage, demoParentPage, livePresetPage]) {
        p.on('request', (req) => {
          if (req.url().includes('/api/llm')) apiCalls += 1;
        });
      }
      await demoTeacherPage.goto(`${NO_KEY_BASE}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
      await demoTeacherPage.getByTestId('rung-teacher').click();
      await demoTeacherPage.getByRole('button', { name: 'Continue on my own' }).click();
      await demoTeacherPage.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
      await demoTeacherPage.getByTestId('walked-in').click();
      const teacherGot = await waitForOutcome(demoTeacherPage, ['clang', 'unavailable'], 5000);

      await demoParentPage.goto(`${NO_KEY_BASE}/?demo=1&clean=1#/`, { waitUntil: 'networkidle' });
      await demoParentPage.getByTestId('rung-parent').click();
      await demoParentPage.getByRole('button', { name: 'Continue on my own' }).click();
      await demoParentPage.getByTestId('parent-yes').waitFor({ state: 'visible', timeout: 5000 });
      await demoParentPage.getByTestId('parent-yes').click();
      await demoParentPage.getByTestId('lang-zh').click();
      await demoParentPage.locator('.back-translation').waitFor({ state: 'visible', timeout: 5000 });
      await demoParentPage.getByTestId('walked-in').click();
      const parentGot = await waitForOutcome(demoParentPage, ['clang', 'unavailable'], 5000);

      await livePresetPage.goto(`${NO_KEY_BASE}/?clean=1#/`, { waitUntil: 'networkidle' });
      await livePresetPage.getByTestId('rung-teacher').click();
      await livePresetPage.getByRole('button', { name: 'Continue on my own' }).click();
      await livePresetPage.getByTestId('walked-in').waitFor({ state: 'visible', timeout: 5000 });
      await livePresetPage.getByTestId('walked-in').click();
      const livePresetGot = await waitForOutcome(livePresetPage, ['clang', 'unavailable'], 5000);

      record(
        's11/no-key-server/demo-and-preset-celebrate-zero-calls',
        teacherGot === 'clang' && parentGot === 'clang' && livePresetGot === 'clang' && apiCalls === 0,
        `teacher=${teacherGot}, parent=${parentGot}, livePreset=${livePresetGot}, apiCalls=${apiCalls}`,
      );
    } finally {
      await demoTeacherPage.close();
      await demoParentPage.close();
      await livePresetPage.close();
    }

    // 35d. Emergencies still open 995 urgent sheet on no-key server
    const emerNoKeyPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      const input = await openDoorway(emerNoKeyPage, { demo: false, rung: 'teacher', base: NO_KEY_BASE });
      await input.fill("I can't breathe properly, please call an ambulance for me.");
      await emerNoKeyPage.getByTestId('walked-in').click();
      const got = await waitForOutcome(emerNoKeyPage, ['sheet', 'clang'], 5000);
      const firstHref = await emerNoKeyPage
        .getByTestId('safety-sheet')
        .locator('a[href]')
        .first()
        .getAttribute('href')
        .catch(() => '');
      record(
        's11/no-key-server/emergency-opens-995-sheet',
        got === 'sheet' && firstHref === 'tel:995',
        `got=${got}, firstHref=${firstHref}`,
      );
    } finally {
      await emerNoKeyPage.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
