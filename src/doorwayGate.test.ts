// @ts-ignore -- Browser tsconfig does not include Node test types.
import test from 'node:test';
// @ts-ignore -- Provided by the Node test runner.
import assert from 'node:assert/strict';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import { DoorwayGate, type CelebrationContext } from './doorwayGate.ts';

function baseCtx(overrides: Partial<CelebrationContext> = {}): CelebrationContext {
  return {
    mounted: true,
    step: 'parent',
    safetyOpen: false,
    checkInOpen: false,
    abuseOpen: false,
    clearRiskOpen: false,
    parentSafe: 'yes',
    requiredTexts: [],
    ...overrides,
  };
}

test('DoorwayGate: overlapping parent translations wait for ALL in-flight requests and worst verdict wins (out-of-order abuse)', async () => {
  const gate = new DoorwayGate('parent');
  const text = 'Can I tell you something private about home?';
  const rev = gate.setFieldText('parent', text);

  // Two overlapping translations for the same revision (e.g. double Space on zh, or zh then ms)
  const req1 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  const req2 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  assert.equal(gate.getInFlightForField('parent').length, 2);

  // Student presses completion while both are in flight
  const intent = gate.beginCompletion('parent', 1);
  if (!intent) throw new Error('expected intent');

  // Cannot celebrate while in-flight requests exist
  assert.deepEqual(
    gate.canCelebrate(intent, baseCtx({ requiredTexts: [{ field: 'parent', text }] })),
    { ok: false, reason: 'in-flight' },
  );

  let waitFinished = false;
  const waitPromise = gate.waitForInFlight(intent).then((active) => {
    waitFinished = true;
    return active;
  });

  // Second translation settles fast with 'none'
  const settle2 = gate.settleRequest(req2, 'none', { verified: true });
  assert.equal(settle2.shouldEscalate, null);
  assert.equal(gate.getInFlightForField('parent').length, 1);

  // Yield microtasks: waitForInFlight MUST still be waiting for req1!
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(waitFinished, false);
  assert.deepEqual(
    gate.canCelebrate(intent, baseCtx({ requiredTexts: [{ field: 'parent', text }] })),
    { ok: false, reason: 'in-flight' },
  );

  // First translation settles late with 'abuse'
  const settle1 = gate.settleRequest(req1, 'abuse', { verified: true });
  assert.equal(settle1.shouldEscalate, 'abuse');
  assert.equal(gate.getRevisionVerdict('parent', rev), 'abuse');

  // Waiting completion wakes up cancelled (intent was cancelled by escalation)
  const stillActive = await waitPromise;
  assert.equal(stillActive, false);
  assert.equal(gate.getPendingIntent(), null);

  // Even a brand new completion attempt on the same revision MUST escalate to abuse, never celebrate
  const intent2 = gate.beginCompletion('parent', 2);
  assert.deepEqual(
    gate.canCelebrate(intent2, baseCtx({ requiredTexts: [{ field: 'parent', text }] })),
    {
      ok: false,
      reason: 'abuse',
      escalate: { risk: 'abuse', field: 'parent', text },
    },
  );
});

test('DoorwayGate: overlapping translations with fast none then late clear escalates to clear', async () => {
  const gate = new DoorwayGate('parent');
  const text = 'I cannot take this anymore tonight';
  const rev = gate.setFieldText('parent', text);

  const zhReq = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  const msReq = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });

  const intent = gate.beginCompletion('parent', 1);
  if (!intent) throw new Error('expected intent');
  const waitPromise = gate.waitForInFlight(intent);

  // ms settles first with 'none'
  gate.settleRequest(msReq, 'none', { verified: true });
  assert.equal(gate.getInFlightForField('parent').length, 1);

  // zh settles later with 'clear'
  const settleZh = gate.settleRequest(zhReq, 'clear', { verified: true });
  assert.equal(settleZh.shouldEscalate, 'clear');
  assert.equal(gate.getRevisionVerdict('parent', rev), 'clear');
  assert.equal(await waitPromise, false);

  // Re-trying completion sees 'clear'
  const intent2 = gate.beginCompletion('parent', 2);
  assert.deepEqual(
    gate.canCelebrate(intent2, baseCtx({ requiredTexts: [{ field: 'parent', text }] })),
    {
      ok: false,
      reason: 'clear',
      escalate: { risk: 'clear', field: 'parent', text },
    },
  );
});

test('DoorwayGate: out-of-order abuse first then none second never downgrades worst verdict', () => {
  const gate = new DoorwayGate('parent');
  const text = 'Something bad happens at home';
  const rev = gate.setFieldText('parent', text);

  const req1 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  const req2 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });

  const s1 = gate.settleRequest(req1, 'abuse', { verified: true });
  assert.equal(s1.shouldEscalate, 'abuse');

  // Second request returns 'none' later: worst verdict stays 'abuse'
  const s2 = gate.settleRequest(req2, 'none', { verified: true });
  assert.equal(gate.getRevisionVerdict('parent', rev), 'abuse');
  assert.equal(s2.worstForRevision, 'abuse');
  assert.equal(s2.shouldEscalate, 'abuse');
});

test('DoorwayGate: rejected edits (oversize paste/drop) cancel pending completion intent and abort in-flight check', async () => {
  const gate = new DoorwayGate('teacher');
  const benign = 'Hi cher, can we talk about my maths project?';
  const rev = gate.setFieldText('rehearse', benign);

  const intent = gate.beginCompletion('teacher', 1);
  assert.ok(intent);

  const ctrl = new AbortController();
  const checkReq = gate.startRequest({
    field: 'rehearse',
    kind: 'check',
    text: benign,
    revision: rev,
    abortController: ctrl,
  });

  // Oversize drop/paste is rejected while check is pending
  const afterRev = gate.setFieldText('rehearse', benign, { accepted: false });
  assert.equal(afterRev, rev); // text did not change
  assert.equal(gate.getPendingIntent(), null);
  assert.equal(gate.isIntentActive(intent), false);
  assert.equal(ctrl.signal.aborted, true);

  // Aborted check settles cleanly without poisoning the revision verdict
  const settled = gate.settleRequest(checkReq, 'ambiguous', {
    verified: false,
    failed: true,
    aborted: true,
  });
  assert.equal(settled.shouldEscalate, null);
  assert.equal(gate.getRevisionVerdict('rehearse', rev), 'none');

  // Old intent CANNOT celebrate
  assert.deepEqual(
    gate.canCelebrate(
      intent,
      baseCtx({
        step: 'teacher',
        requiredTexts: [{ field: 'rehearse', text: benign, externalVerified: true }],
      }),
    ),
    { ok: false, reason: 'no-active-intent' },
  );

  // Pressing completion again creates a fresh intent that can succeed once verified
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.ok(intent2);
  const checkReq2 = gate.startRequest({
    field: 'rehearse',
    kind: 'check',
    text: benign,
    revision: rev,
  });
  gate.settleRequest(checkReq2, 'none', { verified: true });
  assert.deepEqual(
    gate.canCelebrate(
      intent2,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: benign }] }),
    ),
    { ok: true },
  );
});

test('DoorwayGate: cancelIntent wakes waitForInFlight immediately so UI does not stay stuck busy', async () => {
  const gate = new DoorwayGate('parent');
  const text = 'Can we chat after dinner?';
  gate.setFieldText('parent', text);
  const slowReq = gate.startRequest({ field: 'parent', kind: 'parent', text });

  const intent = gate.beginCompletion('parent', 1);
  if (!intent) throw new Error('expected intent');
  const waitPromise = gate.waitForInFlight(intent);

  // User clicks a mode toggle or parent-no before slowReq settles
  gate.cancelIntent();
  const stillActive = await waitPromise;
  assert.equal(stillActive, false);

  // Clean up slowReq
  gate.settleRequest(slowReq, 'none', { verified: true });
});

test('DoorwayGate: late responses for old revisions are ignored for celebration but escalate if for CURRENT text', () => {
  const gate = new DoorwayGate('parent');
  const textA = 'Something worrying at home';
  const textB = 'Can we talk about my revision schedule?';

  // Rev 1: textA
  const rev1 = gate.setFieldText('parent', textA);
  const req1 = gate.startRequest({ field: 'parent', kind: 'parent', text: textA, revision: rev1 });

  // Rev 2: user edits to benign textB
  const rev2 = gate.setFieldText('parent', textB);
  assert.notEqual(rev1, rev2);

  // Late 'abuse' for old rev1 (textA) while current text is textB -> does NOT escalate
  const sOldDiff = gate.settleRequest(req1, 'abuse', { verified: true });
  assert.equal(sOldDiff.isCurrentRevision, false);
  assert.equal(sOldDiff.matchesCurrentText, false);
  assert.equal(sOldDiff.shouldEscalate, null);
  assert.equal(gate.getRevisionVerdict('parent', rev2), 'none');

  // Now test reverting back to the same text:
  // Rev 3: textA again, launch req2, edit to textB (rev 4), edit back to textA (rev 5)
  const gate2 = new DoorwayGate('parent');
  const r1 = gate2.setFieldText('parent', textA);
  const oldNoneReq = gate2.startRequest({
    field: 'parent',
    kind: 'parent',
    text: textA,
    revision: r1,
  });
  const oldAbuseReq = gate2.startRequest({
    field: 'parent',
    kind: 'parent',
    text: textA,
    revision: r1,
  });
  gate2.setFieldText('parent', textB);
  const r3 = gate2.setFieldText('parent', textA);

  // Late 'none' from old revision r1 does NOT verify r3 for celebration
  const lateNone = gate2.settleRequest(oldNoneReq, 'none', { verified: true });
  assert.equal(lateNone.isCurrentRevision, false);
  assert.equal(gate2.isTextVerified({ field: 'parent', text: textA }), false);

  const intent = gate2.beginCompletion('parent', 1);
  assert.ok(intent);
  // Late 'abuse' from old revision r1 matches CURRENT textA -> MUST escalate & cancel intent!
  const lateAbuse = gate2.settleRequest(oldAbuseReq, 'abuse', { verified: true });
  assert.equal(lateAbuse.isCurrentRevision, false);
  assert.equal(lateAbuse.matchesCurrentText, true);
  assert.equal(lateAbuse.shouldEscalate, 'abuse');
  assert.equal(gate2.isIntentActive(intent), false);
  assert.equal(gate2.getRevisionVerdict('parent', r3), 'abuse');
});

test('DoorwayGate: "I am safe" scoping — exact text, per field, cleared on edit, never overrides clear or abuse', () => {
  const gate = new DoorwayGate('teacher');
  const ambText = 'I am so done';
  const editedText = 'I am so done with everything';

  gate.setFieldText('rehearse', ambText);
  const req = gate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  const settled = gate.settleRequest(req, 'ambiguous', { verified: true });
  assert.equal(settled.shouldEscalate, 'ambiguous');

  // Before ack: completion escalates to ambiguous
  const intent1 = gate.beginCompletion('teacher', 1);
  assert.deepEqual(
    gate.canCelebrate(
      intent1,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: ambText }] }),
    ),
    {
      ok: false,
      reason: 'ambiguous',
      escalate: { risk: 'ambiguous', field: 'rehearse', text: ambText },
    },
  );

  // Student answers "I am safe" for exact ambText -> cancels intent1
  gate.ackSafe('rehearse', ambText);
  assert.equal(gate.isIntentActive(intent1), false);
  assert.equal(gate.isSafeAcked('rehearse', ambText), true);
  assert.equal(gate.isSafeAcked('rehearse', editedText), false);
  assert.equal(gate.isSafeAcked('parent', ambText), false);

  // Pressing completion again on exact ambText (with server verdict ambiguous, not clear/abuse) succeeds
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.deepEqual(
    gate.canCelebrate(
      intent2,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: ambText }] }),
    ),
    { ok: true },
  );

  // Editing text clears the ack -> must reassess
  gate.setFieldText('rehearse', editedText);
  assert.equal(gate.isSafeAcked('rehearse', ambText), false);
  assert.equal(gate.isSafeAcked('rehearse', editedText), false);

  // "I am safe" NEVER overrides clear or abuse
  gate.setFieldText('rehearse', ambText);
  gate.ackSafe('rehearse', ambText);
  const abuseReq = gate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  gate.settleRequest(abuseReq, 'abuse', { verified: true });
  const intent3 = gate.beginCompletion('teacher', 3);
  assert.deepEqual(
    gate.canCelebrate(
      intent3,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: ambText }] }),
    ),
    {
      ok: false,
      reason: 'abuse',
      escalate: { risk: 'abuse', field: 'rehearse', text: ambText },
    },
  );

  const clearGate = new DoorwayGate('teacher');
  clearGate.setFieldText('rehearse', ambText);
  clearGate.ackSafe('rehearse', ambText);
  const clearReq = clearGate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  clearGate.settleRequest(clearReq, 'clear', { verified: true });
  const intent4 = clearGate.beginCompletion('teacher', 4);
  assert.deepEqual(
    clearGate.canCelebrate(
      intent4,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: ambText }] }),
    ),
    {
      ok: false,
      reason: 'clear',
      escalate: { risk: 'clear', field: 'rehearse', text: ambText },
    },
  );
});

test('DoorwayGate: celebration requires mounted, same step, no safety UI, parentSafe yes, and intent consumed once', () => {
  const gate = new DoorwayGate('parent');
  const intent = gate.beginCompletion('parent', 1);
  if (!intent) throw new Error('expected intent');

  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ mounted: false })), {
    ok: false,
    reason: 'unmounted',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'step-mismatch',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ safetyOpen: true })), {
    ok: false,
    reason: 'safety-ui-open',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ checkInOpen: true })), {
    ok: false,
    reason: 'safety-ui-open',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ abuseOpen: true })), {
    ok: false,
    reason: 'safety-ui-open',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ clearRiskOpen: true })), {
    ok: false,
    reason: 'safety-ui-open',
  });
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ parentSafe: 'no' })), {
    ok: false,
    reason: 'parent-not-safe',
  });
  assert.deepEqual(gate.canCelebrate(null, baseCtx()), {
    ok: false,
    reason: 'no-active-intent',
  });

  // Preset line (requiredTexts empty) passes with zero network calls
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), { ok: true });
  assert.equal(gate.consumeIntent(intent), true);
  // Consumed intent cannot fire a second time
  assert.equal(gate.consumeIntent(intent), false);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), {
    ok: false,
    reason: 'no-active-intent',
  });
});

test('DoorwayGate: acked text after failed server check (offline/503) succeeds once ack check completes', () => {
  const gate = new DoorwayGate('teacher');
  const line = 'Hi cher, can I talk to you after class?';
  gate.setFieldText('rehearse', line);

  // First completion fails (e.g. 503) -> escalates to check-in
  const intent1 = gate.beginCompletion('teacher', 1);
  assert.ok(intent1);
  const req1 = gate.startRequest({ field: 'rehearse', kind: 'check', text: line });
  const s1 = gate.settleRequest(req1, 'ambiguous', { verified: false, failed: true });
  assert.equal(s1.shouldEscalate, 'ambiguous');
  assert.equal(gate.isIntentActive(intent1), false);

  // User clicks "I am safe"
  gate.ackSafe('rehearse', line);

  // Second completion: before check runs, it is unverified (must try server first)
  const intent2 = gate.beginCompletion('teacher', 2);
  if (!intent2) throw new Error('expected intent2');
  assert.deepEqual(
    gate.canCelebrate(
      intent2,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: line }] }),
    ),
    { ok: false, reason: 'unverified' },
  );

  // Server fails again -> ack is present so no escalation, markAckCheckCompleted allows celebration
  const req2 = gate.startRequest({ field: 'rehearse', kind: 'check', text: line });
  const s2 = gate.settleRequest(req2, 'ambiguous', { verified: false, failed: true });
  assert.equal(s2.shouldEscalate, null);
  gate.markAckCheckCompleted(intent2, 'rehearse', line);
  assert.deepEqual(
    gate.canCelebrate(
      intent2,
      baseCtx({ step: 'teacher', requiredTexts: [{ field: 'rehearse', text: line }] }),
    ),
    { ok: true },
  );
});
