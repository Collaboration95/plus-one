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
    ...overrides,
  };
}

test('DoorwayGate: overlapping parent translations wait for ALL in-flight requests and worst verdict wins (out-of-order abuse)', async () => {
  const gate = new DoorwayGate('parent');
  const text = 'Can I tell you something private about home?';
  const rev = gate.setFieldText('parent', text);

  const inFlightCounts: number[] = [];
  gate.setInFlightListener((c) => inFlightCounts.push(c));

  // Two overlapping translations for the same revision (e.g. double Space on zh, or zh then ms)
  const req1 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  const req2 = gate.startRequest({ field: 'parent', kind: 'parent', text, revision: rev });
  assert.equal(gate.getInFlightForField('parent').length, 2);
  assert.equal(gate.hasAnyInFlight(), true);

  // Student presses completion while both are in flight
  const intent = gate.beginCompletion('parent', 1);
  if (!intent) throw new Error('expected intent');

  // Cannot celebrate while in-flight requests exist
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), { ok: false, reason: 'in-flight' });

  let waitFinished = false;
  const waitPromise = gate.waitForInFlight(intent).then((active) => {
    waitFinished = true;
    return active;
  });

  // Second translation settles fast with 'none'
  const settle2 = gate.settleRequest(req2, 'none', { verified: true });
  assert.equal(settle2.shouldEscalate, null);
  assert.equal(gate.getInFlightForField('parent').length, 1);
  assert.equal(gate.hasAnyInFlight(), true);

  // Yield microtasks: waitForInFlight MUST still be waiting for req1!
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(waitFinished, false);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), { ok: false, reason: 'in-flight' });

  // First translation settles late with 'abuse'
  const settle1 = gate.settleRequest(req1, 'abuse', { verified: true });
  assert.equal(settle1.shouldEscalate, 'abuse');
  assert.equal(gate.getRevisionVerdict('parent', rev), 'abuse');
  assert.equal(gate.hasAnyInFlight(), false);
  assert.deepEqual(inFlightCounts, [1, 2, 1, 0]);

  // Waiting completion wakes up cancelled (intent was cancelled by escalation)
  const stillActive = await waitPromise;
  assert.equal(stillActive, false);
  assert.equal(gate.getPendingIntent(), null);

  // Even a brand new completion attempt on the same revision MUST escalate to abuse, never celebrate
  const intent2 = gate.beginCompletion('parent', 2);
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx()), {
    ok: false,
    reason: 'abuse',
    escalate: { risk: 'abuse', field: 'parent', text, scope: 'conversation' },
  });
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
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx()), {
    ok: false,
    reason: 'clear',
    escalate: { risk: 'clear', field: 'parent', text, scope: 'conversation' },
  });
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

  // Aborted check settles cleanly without poisoning the conversation check verdict
  const settled = gate.settleRequest(checkReq, 'ambiguous', {
    verified: false,
    failed: true,
    aborted: true,
  });
  assert.equal(settled.shouldEscalate, null);
  assert.equal(gate.getConversationCheckVerdict(benign), 'none');
  assert.equal(gate.isConversationChecked(benign), false);

  // Old intent CANNOT celebrate
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'no-active-intent',
  });

  // Pressing completion again creates a fresh intent that succeeds once conversation check settles
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.ok(intent2);
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'unverified',
  });
  const checkReq2 = gate.startRequest({
    field: 'rehearse',
    kind: 'check',
    text: benign,
    revision: rev,
  });
  gate.settleRequest(checkReq2, 'none', { verified: true });
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), { ok: true });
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

test('DoorwayGate: late parent draft responses for old revisions are ignored for celebration but escalate if for CURRENT text', () => {
  const gate = new DoorwayGate('parent');
  const textA = 'Something worrying at home';
  const textB = 'Can we talk about my revision schedule?';

  // Rev 1: textA
  const rev1 = gate.setFieldText('parent', textA);
  const req1 = gate.startRequest({ field: 'parent', kind: 'parent', text: textA, revision: rev1 });

  // Rev 2: user edits to benign textB — req1 is STILL in flight on this doorway!
  const rev2 = gate.setFieldText('parent', textB);
  assert.notEqual(rev1, rev2);
  assert.equal(gate.hasAnyInFlight(), true);

  // Late 'abuse' for old rev1 (textA) while current text is textB -> does NOT escalate
  const sOldDiff = gate.settleRequest(req1, 'abuse', { verified: true });
  assert.equal(sOldDiff.isCurrentRevision, false);
  assert.equal(sOldDiff.matchesCurrentText, false);
  assert.equal(sOldDiff.shouldEscalate, null);
  assert.equal(gate.getRevisionVerdict('parent', rev2), 'none');
  assert.equal(gate.hasAnyInFlight(), false);

  // Now test reverting back to the same text:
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

  // Late 'none' from old revision r1 does NOT verify conversation check for r3
  const lateNone = gate2.settleRequest(oldNoneReq, 'none', { verified: true });
  assert.equal(lateNone.isCurrentRevision, false);
  assert.equal(gate2.isConversationChecked(textA), false);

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

test('DoorwayGate: "I am safe" scoping — exact text, cleared on edit, never overrides clear or abuse', () => {
  const gate = new DoorwayGate('teacher');
  const ambText = 'I am so done';
  const editedText = 'I am so done with everything';

  gate.setFieldText('rehearse', ambText);
  const req = gate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  const settled = gate.settleRequest(req, 'ambiguous', { verified: true });
  assert.equal(settled.shouldEscalate, 'ambiguous');

  // Before ack: completion escalates to ambiguous
  const intent1 = gate.beginCompletion('teacher', 1);
  assert.deepEqual(gate.canCelebrate(intent1, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'ambiguous',
    escalate: { risk: 'ambiguous', field: 'rehearse', text: ambText, scope: 'conversation' },
  });

  // Student answers "I am safe" for exact ambText -> cancels intent1
  gate.ackSafe({ scope: 'conversation', field: 'rehearse', text: ambText });
  assert.equal(gate.isIntentActive(intent1), false);
  assert.equal(gate.isConversationAcked(), true);
  assert.equal(gate.isDraftSafeAcked('rehearse', ambText), true);
  assert.equal(gate.isDraftSafeAcked('rehearse', editedText), false);
  assert.equal(gate.isDraftSafeAcked('parent', ambText), false);

  // Pressing completion again on exact ambText (with server verdict ambiguous, not clear/abuse) succeeds
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), { ok: true });

  // Editing text clears the ack -> must reassess
  gate.setFieldText('rehearse', editedText);
  assert.equal(gate.isDraftSafeAcked('rehearse', ambText), false);
  assert.equal(gate.isDraftSafeAcked('rehearse', editedText), false);
  assert.equal(gate.isConversationAcked(), false);

  // "I am safe" NEVER overrides clear or abuse
  gate.setFieldText('rehearse', ambText);
  gate.ackSafe({ scope: 'conversation', field: 'rehearse', text: ambText });
  const abuseReq = gate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  gate.settleRequest(abuseReq, 'abuse', { verified: true });
  const intent3 = gate.beginCompletion('teacher', 3);
  assert.deepEqual(gate.canCelebrate(intent3, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'abuse',
    escalate: { risk: 'abuse', field: 'rehearse', text: ambText, scope: 'conversation' },
  });

  const clearGate = new DoorwayGate('teacher');
  clearGate.setFieldText('rehearse', ambText);
  clearGate.ackSafe({ scope: 'conversation', field: 'rehearse', text: ambText });
  const clearReq = clearGate.startRequest({ field: 'rehearse', kind: 'check', text: ambText });
  clearGate.settleRequest(clearReq, 'clear', { verified: true });
  const intent4 = clearGate.beginCompletion('teacher', 4);
  assert.deepEqual(clearGate.canCelebrate(intent4, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'clear',
    escalate: { risk: 'clear', field: 'rehearse', text: ambText, scope: 'conversation' },
  });
});

test('DoorwayGate: celebration requires mounted, same step, no safety UI, parentSafe yes, preset zero calls, intent consumed once', () => {
  const gate = new DoorwayGate(
    'parent',
    { rehearse: '', parent: "Ma, can we talk tonight? I've been finding school hard." },
    { rehearse: false, parent: true },
  );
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

  // Preset line (hasContent === false) passes with zero network calls
  assert.equal(gate.getConversation().hasContent, false);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), { ok: true });
  assert.equal(gate.consumeIntent(intent), true);
  // Consumed intent cannot fire a second time
  assert.equal(gate.consumeIntent(intent), false);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), {
    ok: false,
    reason: 'no-active-intent',
  });
});

test('DoorwayGate: failed server check (offline/503) fails closed even after ackSafe until fresh check succeeds or text is cleared', () => {
  const gate = new DoorwayGate('teacher');
  const line = 'Hi cher, can I talk to you after class?';
  gate.setFieldText('rehearse', line);

  // First completion fails (e.g. 503) -> checkFailed, does NOT open check-in, cancels intent
  const intent1 = gate.beginCompletion('teacher', 1);
  assert.ok(intent1);
  const req1 = gate.startRequest({ field: 'rehearse', kind: 'check', text: line });
  const s1 = gate.settleRequest(req1, 'ambiguous', { verified: false, failed: true });
  assert.equal(s1.shouldEscalate, null);
  assert.equal(s1.checkFailed, true);
  assert.equal(gate.isIntentActive(intent1), false);

  // Even if the user had previously acked "I am safe", another failed check STILL fails closed
  gate.ackSafe({ scope: 'conversation', field: 'rehearse', text: line });
  const intent2 = gate.beginCompletion('teacher', 2);
  if (!intent2) throw new Error('expected intent2');
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'unverified',
  });
  const req2 = gate.startRequest({ field: 'rehearse', kind: 'check', text: line });
  const s2 = gate.settleRequest(req2, 'ambiguous', { verified: false, failed: true });
  assert.equal(s2.shouldEscalate, null);
  assert.equal(s2.checkFailed, true);
  assert.equal(gate.isIntentActive(intent2), false);

  // A brand-new completion attempt without a fresh successful check is still unverified
  const intent3 = gate.beginCompletion('teacher', 3);
  assert.deepEqual(gate.canCelebrate(intent3, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'unverified',
  });

  // Once a fresh server check succeeds, celebration is allowed
  const req3 = gate.startRequest({ field: 'rehearse', kind: 'check', text: line });
  const s3 = gate.settleRequest(req3, 'none', { verified: true });
  assert.equal(s3.shouldEscalate, null);
  assert.equal(s3.checkFailed, undefined);
  assert.deepEqual(gate.canCelebrate(intent3, baseCtx({ step: 'teacher' })), { ok: true });

  // Clearing practice text via reset allows completion with zero network calls
  gate.reset('teacher', { rehearse: '', parent: '' }, { rehearse: false, parent: true });
  const intent4 = gate.beginCompletion('teacher', 4);
  assert.equal(gate.getConversation().hasContent, false);
  assert.deepEqual(gate.canCelebrate(intent4, baseCtx({ step: 'teacher' })), { ok: true });
});

test('Conversation gate (Repro 1): Try disclosure + clear draft while Try is in flight blocks completion and escalates on abuse or clear', () => {
  for (const serverRisk of ['abuse', 'clear'] as const) {
    const gate = new DoorwayGate('teacher');
    const disclosure = 'Can I tell you something private about what happens when I get home?';
    gate.setFieldText('rehearse', disclosure);

    // Press Try -> creates a turn with an id and starts an in-flight request
    const turn = gate.submitTurn(disclosure);
    assert.equal(turn.id, 1);
    const req = gate.startRequest({
      field: 'rehearse',
      kind: 'rehearse',
      text: disclosure,
      turnId: turn.id,
    });
    assert.equal(gate.hasAnyInFlight(), true);

    // Clear the draft while Try is STILL in flight
    gate.setFieldText('rehearse', '');
    assert.equal(gate.getFieldText('rehearse'), '');
    // Doorway still has an in-flight safety request regardless of draft revision!
    assert.equal(gate.hasAnyInFlight(), true);
    assert.equal(gate.getAllInFlight().length, 1);
    // Conversation STILL contains the submitted turn!
    assert.equal(gate.getConversation().combinedText, disclosure);

    // Attempting completion while Try is in flight is blocked
    const intentWhileInFlight = gate.beginCompletion('teacher', 1);
    assert.deepEqual(gate.canCelebrate(intentWhileInFlight, baseCtx({ step: 'teacher' })), {
      ok: false,
      reason: 'in-flight',
    });

    // Server settles late with abuse/clear -> MUST escalate even though draft is empty!
    const outcome = gate.settleRequest(req, serverRisk, { verified: true });
    assert.equal(outcome.shouldEscalate, serverRisk);
    assert.equal(outcome.escalateTurnId, turn.id);
    assert.equal(gate.hasAnyInFlight(), false);
    assert.equal(gate.getTurn(turn.id)?.verdict, serverRisk);

    // Even a subsequent completion attempt on empty draft MUST still escalate, never celebrate
    const intentAfter = gate.beginCompletion('teacher', 2);
    assert.deepEqual(gate.canCelebrate(intentAfter, baseCtx({ step: 'teacher' })), {
      ok: false,
      reason: serverRisk,
      escalate: {
        risk: serverRisk,
        field: 'rehearse',
        text: disclosure,
        scope: 'conversation',
      },
    });
  }
});

test('Conversation gate (Repro 2): combined conversation check joins turns and draft in order and applies worst-wins', () => {
  const gate = new DoorwayGate('teacher');
  const turn1Text = 'We have a small dog crate in the laundry room.';
  const draftText =
    "That's where Mum makes me spend the night whenever she's cross about my grades.";

  // Turn 1 submitted and settles as 'none'
  gate.setFieldText('rehearse', turn1Text);
  const turn1 = gate.submitTurn(turn1Text);
  const req1 = gate.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: turn1Text,
    turnId: turn1.id,
  });
  const s1 = gate.settleRequest(req1, 'none', { verified: true });
  assert.equal(s1.shouldEscalate, null);
  gate.markTurnReplied(turn1.id);
  gate.clearDraftAfterTry(turn1Text);

  // Student types second line in draft
  gate.setFieldText('rehearse', draftText);

  // Conversation combines Turn 1 + Draft in order with newline
  const convo = gate.getConversation();
  assert.equal(convo.entries.length, 2);
  assert.equal(convo.entries[0].kind, 'turn');
  assert.equal(convo.entries[0].turnId, turn1.id);
  assert.equal(convo.entries[1].kind, 'draft');
  assert.equal(convo.combinedText, `${turn1Text}\n${draftText}`);

  // Completion requires a conversation check
  const intent = gate.beginCompletion('teacher', 1);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'unverified',
  });

  // Combined check returns abuse -> escalates to abuse even though Turn 1 was 'none'
  const checkReq = gate.startRequest({
    field: 'rehearse',
    kind: 'check',
    text: convo.combinedText,
  });
  const checkOutcome = gate.settleRequest(checkReq, 'abuse', { verified: true });
  assert.equal(checkOutcome.shouldEscalate, 'abuse');
  assert.equal(gate.isIntentActive(intent), false);

  // Even a new completion attempt sees worst-wins 'abuse'
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'abuse',
    escalate: {
      risk: 'abuse',
      field: 'rehearse',
      text: convo.combinedText,
      scope: 'conversation',
    },
  });

  // Conversely, if a turn had 'abuse', a 'none' check can NEVER downgrade it
  const gate2 = new DoorwayGate('teacher');
  const t = gate2.submitTurn('Benign-looking text');
  const r = gate2.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: 'Benign-looking text',
    turnId: t.id,
  });
  gate2.settleRequest(r, 'abuse', { verified: true });
  const c = gate2.startRequest({
    field: 'rehearse',
    kind: 'check',
    text: 'Benign-looking text',
  });
  gate2.settleRequest(c, 'none', { verified: true });
  const intent3 = gate2.beginCompletion('teacher', 3);
  assert.deepEqual(gate2.canCelebrate(intent3, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'abuse',
    escalate: {
      risk: 'abuse',
      field: 'rehearse',
      text: 'Benign-looking text',
      scope: 'conversation',
    },
  });
});

test('Conversation gate (Repro 3): "I am so done" -> I am safe -> Try -> completion completes after ONE ack without check-in loop', () => {
  const gate = new DoorwayGate('teacher');
  const amb = 'I am so done';

  // 1. Type "I am so done", local ambiguous on Try -> check-in opens on draft
  gate.setFieldText('rehearse', amb);
  gate.recordLocalVerdict('rehearse', amb, 'ambiguous');

  // 2. Answer "I am safe" -> attaches to draft
  gate.ackSafe({ scope: 'draft', field: 'rehearse', text: amb });
  assert.equal(gate.isDraftSafeAcked('rehearse', amb), true);

  // 3. Try again -> creates Turn 1 with ackedSafe=true attached to Turn 1
  const turn1 = gate.submitTurn(amb, { ackedSafe: true, initialVerdict: 'ambiguous' });
  const tryReq = gate.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: amb,
    turnId: turn1.id,
  });
  const tryOutcome = gate.settleRequest(tryReq, 'none', { verified: true });
  assert.equal(tryOutcome.shouldEscalate, null);
  gate.markTurnReplied(turn1.id);
  gate.clearDraftAfterTry(amb);

  // Empty draft MUST NOT inherit ambiguous verdict or ack
  assert.equal(gate.getFieldText('rehearse'), '');
  assert.equal(gate.getRevisionVerdict('rehearse'), 'none');
  assert.equal(gate.isDraftSafeAcked('rehearse', ''), false);
  // Turn 1 retains both its verdict and its "I am safe" ack
  assert.equal(gate.getTurn(turn1.id)?.ackedSafe, true);
  assert.equal(gate.getTurn(turn1.id)?.verdict, 'ambiguous');
  // Whole conversation is just Turn 1, so conversation IS acked!
  assert.equal(gate.getConversation().combinedText, amb);
  assert.equal(gate.isConversationAcked(), true);

  // 4. Press completion -> sends ONE check (allowAmbiguous=true), server returns ambiguous (not clear/abuse)
  const intent = gate.beginCompletion('teacher', 1);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'unverified',
  });
  const checkReq = gate.startRequest({ field: 'rehearse', kind: 'check', text: amb });
  const checkOutcome = gate.settleRequest(checkReq, 'ambiguous', { verified: true });
  assert.equal(checkOutcome.shouldEscalate, null);

  // Celebrates after ONE acknowledgement!
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), { ok: true });

  // 5. Adding a new ambiguous draft invalidates conversation ack -> MUST reopen check-in
  gate.setFieldText('rehearse', 'I am so done with everything');
  assert.equal(gate.isConversationAcked(), false);
  const intent2 = gate.beginCompletion('teacher', 2);
  assert.deepEqual(gate.canCelebrate(intent2, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'ambiguous',
    escalate: {
      risk: 'ambiguous',
      field: 'rehearse',
      text: `${amb}\nI am so done with everything`,
      scope: 'conversation',
    },
  });
});

test('Conversation gate: server-ambiguous Try retry reuses turn id without duplicating conversation text', () => {
  const gate = new DoorwayGate('teacher');
  const line = 'Everything feels too heavy lately.';

  gate.setFieldText('rehearse', line);
  const turn1 = gate.submitTurn(line);
  const req1 = gate.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: line,
    turnId: turn1.id,
  });
  const s1 = gate.settleRequest(req1, 'ambiguous', { verified: true });
  assert.equal(s1.shouldEscalate, 'ambiguous');
  assert.equal(s1.escalateScope, 'turn');
  assert.equal(s1.escalateTurnId, turn1.id);

  // Student answers "I am safe"
  gate.ackSafe({ scope: 'turn', field: 'rehearse', text: line, turnId: turn1.id });
  assert.equal(gate.isTurnSafeAcked(turn1.id), true);
  assert.equal(gate.isDraftSafeAcked('rehearse', line), true);

  // Student presses Try again -> reuses turn 1
  const retriedTurn = gate.submitTurn(line, { ackedSafe: true });
  assert.equal(retriedTurn.id, turn1.id);
  assert.equal(gate.getTurns().length, 1);

  const req2 = gate.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: line,
    turnId: retriedTurn.id,
  });
  const s2 = gate.settleRequest(req2, 'none', { verified: true });
  assert.equal(s2.shouldEscalate, null);
  gate.markTurnReplied(retriedTurn.id);
  gate.clearDraftAfterTry(line);

  assert.equal(gate.getConversation().combinedText, line);
  assert.equal(gate.isConversationAcked(), true);
});

test('Parent translation history: every translated draft is a submitted item, included in combined check, and late abuse counts', () => {
  const gate = new DoorwayGate('parent');
  const draftA = 'We have a small dog crate in the laundry room.';
  const draftB = "That's where Mum makes me spend the night whenever she's cross about my grades.";

  // Translate draftA -> becomes a submitted parent item with its own id
  gate.setFieldText('parent', draftA);
  const turnA = gate.submitTurn(draftA, { field: 'parent' });
  assert.equal(turnA.field, 'parent');
  const reqA = gate.startRequest({
    field: 'parent',
    kind: 'parent',
    text: draftA,
    turnId: turnA.id,
  });

  // Unchanged parent draft is deduplicated against the submitted parent turn
  assert.equal(gate.getConversation().entries.length, 1);
  assert.equal(gate.getConversation().combinedText, draftA);

  // Edit draft to draftB while reqA is still in flight
  gate.setFieldText('parent', draftB);
  const convo = gate.getConversation();
  assert.equal(convo.entries.length, 2);
  assert.equal(convo.entries[0].kind, 'turn');
  assert.equal(convo.entries[0].field, 'parent');
  assert.equal(convo.entries[0].turnId, turnA.id);
  assert.equal(convo.entries[1].kind, 'draft');
  assert.equal(convo.entries[1].field, 'parent');
  assert.equal(convo.combinedText, `${draftA}\n${draftB}`);

  // Late 'abuse' verdict on earlier translation draftA MUST escalate even though draft is now draftB
  const lateAbuse = gate.settleRequest(reqA, 'abuse', { verified: true });
  assert.equal(lateAbuse.shouldEscalate, 'abuse');
  assert.equal(lateAbuse.escalateTurnId, turnA.id);
  assert.equal(gate.getTurn(turnA.id)?.verdict, 'abuse');

  // Even if a subsequent check returned 'none', worst verdict from turnA still blocks celebration
  const checkReq = gate.startRequest({
    field: 'parent',
    kind: 'check',
    text: convo.combinedText,
  });
  gate.settleRequest(checkReq, 'none', { verified: true });
  const intent = gate.beginCompletion('parent', 1);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx()), {
    ok: false,
    reason: 'abuse',
    escalate: {
      risk: 'abuse',
      field: 'parent',
      text: `${draftA}\n${draftB}`,
      scope: 'conversation',
    },
  });

  // Translating the exact same parent draft twice (e.g. zh then ms) reuses turn id without duplicating text
  const gate2 = new DoorwayGate('parent');
  gate2.setFieldText('parent', draftA);
  const t1 = gate2.submitTurn(draftA, { field: 'parent' });
  const r1 = gate2.startRequest({ field: 'parent', kind: 'parent', text: draftA, turnId: t1.id });
  const t2 = gate2.submitTurn(draftA, { field: 'parent' });
  assert.equal(t2.id, t1.id);
  const r2 = gate2.startRequest({ field: 'parent', kind: 'parent', text: draftA, turnId: t2.id });
  assert.equal(gate2.getConversation().combinedText, draftA);
  // Second finishes fast 'none' -> first still in flight so turn not settled yet
  gate2.settleRequest(r2, 'none', { verified: true });
  assert.equal(gate2.hasAnyInFlight(), true);
  assert.equal(gate2.getTurn(t1.id)?.settled, false);
  // First finishes late 'abuse' -> escalates!
  const late = gate2.settleRequest(r1, 'abuse', { verified: true });
  assert.equal(late.shouldEscalate, 'abuse');
  assert.equal(gate2.getTurn(t1.id)?.verdict, 'abuse');
});

test('Unchanged draft deduplication after ambiguous Try + "I am safe" does not duplicate or re-prompt, and pending draft after 2nd Try stays included', () => {
  // Single-turn ambiguous Try -> "I am safe" -> complete with unchanged draft
  const gate = new DoorwayGate('teacher');
  const ambLine = 'Everything feels too heavy lately.';
  gate.setFieldText('rehearse', ambLine);
  const turn1 = gate.submitTurn(ambLine);
  const req1 = gate.startRequest({
    field: 'rehearse',
    kind: 'rehearse',
    text: ambLine,
    turnId: turn1.id,
  });
  const s1 = gate.settleRequest(req1, 'ambiguous', { verified: true });
  assert.equal(s1.shouldEscalate, 'ambiguous');

  // Student clicks "I am safe" (draft is STILL ambLine!)
  gate.ackSafe({ scope: 'turn', field: 'rehearse', text: ambLine, turnId: turn1.id });

  // Deduplicated: combinedText is ambLine once, NOT ambLine\nambLine, and conversation is acked
  const convo = gate.getConversation();
  assert.equal(convo.entries.length, 1);
  assert.equal(convo.combinedText, ambLine);
  assert.equal(gate.isConversationAcked(convo), true);

  // Press completion -> check returns ambiguous -> does NOT re-prompt and allows celebration
  const intent = gate.beginCompletion('teacher', 1);
  const checkReq = gate.startRequest({ field: 'rehearse', kind: 'check', text: ambLine });
  const checkRes = gate.settleRequest(checkReq, 'ambiguous', { verified: true });
  assert.equal(checkRes.shouldEscalate, null);
  assert.deepEqual(gate.canCelebrate(intent, baseCtx({ step: 'teacher' })), { ok: true });

  // Two-turn case: Turn 1 safe + Turn 2 ambiguous + "I am safe" + unchanged draft
  const gate2 = new DoorwayGate('teacher');
  const safe1 = 'Hi cher, can we talk?';
  gate2.setFieldText('rehearse', safe1);
  const t1 = gate2.submitTurn(safe1);
  const r1 = gate2.startRequest({ field: 'rehearse', kind: 'rehearse', text: safe1, turnId: t1.id });
  gate2.settleRequest(r1, 'none', { verified: true });
  gate2.markTurnReplied(t1.id);
  gate2.clearDraftAfterTry(safe1);

  gate2.setFieldText('rehearse', ambLine);
  const t2 = gate2.submitTurn(ambLine);
  const r2 = gate2.startRequest({ field: 'rehearse', kind: 'rehearse', text: ambLine, turnId: t2.id });
  const s2 = gate2.settleRequest(r2, 'ambiguous', { verified: true });
  assert.equal(s2.shouldEscalate, 'ambiguous');
  gate2.ackSafe({ scope: 'turn', field: 'rehearse', text: ambLine, turnId: t2.id });

  const convo2 = gate2.getConversation();
  assert.equal(convo2.entries.length, 2);
  assert.equal(convo2.combinedText, `${safe1}\n${ambLine}`);
  assert.equal(gate2.isConversationAcked(convo2), true);

  const intent2 = gate2.beginCompletion('teacher', 2);
  const c2 = gate2.startRequest({ field: 'rehearse', kind: 'check', text: convo2.combinedText });
  const cs2 = gate2.settleRequest(c2, 'ambiguous', { verified: true });
  assert.equal(cs2.shouldEscalate, null);
  assert.deepEqual(gate2.canCelebrate(intent2, baseCtx({ step: 'teacher' })), { ok: true });

  // Pending non-empty draft typed while 2nd Try is in flight stays included in conversation after 2nd Try settles
  const gate3 = new DoorwayGate('teacher');
  const turnA = 'Hi cher, got a minute?';
  const turnB = 'I wanted to ask about my timetable.';
  const pendingDraft = 'Actually my dad hurts me at home.';
  gate3.setFieldText('rehearse', turnA);
  const gt1 = gate3.submitTurn(turnA);
  gate3.settleRequest(
    gate3.startRequest({ field: 'rehearse', kind: 'rehearse', text: turnA, turnId: gt1.id }),
    'none',
    { verified: true },
  );
  gate3.markTurnReplied(gt1.id);
  gate3.clearDraftAfterTry(turnA);

  gate3.setFieldText('rehearse', turnB);
  const gt2 = gate3.submitTurn(turnB);
  const gr2 = gate3.startRequest({ field: 'rehearse', kind: 'rehearse', text: turnB, turnId: gt2.id });
  // User edits draft while 2nd Try is in flight
  gate3.setFieldText('rehearse', pendingDraft);
  gate3.settleRequest(gr2, 'none', { verified: true });
  gate3.markTurnReplied(gt2.id);
  gate3.clearDraftAfterTry(turnB); // does NOT clear because draft changed to pendingDraft

  const convo3 = gate3.getConversation();
  assert.equal(convo3.entries.length, 3);
  assert.equal(convo3.combinedText, `${turnA}\n${turnB}\n${pendingDraft}`);
  const intent3 = gate3.beginCompletion('teacher', 3);
  assert.deepEqual(gate3.canCelebrate(intent3, baseCtx({ step: 'teacher' })), {
    ok: false,
    reason: 'abuse',
    escalate: {
      risk: 'abuse',
      field: 'rehearse',
      text: `${turnA}\n${turnB}\n${pendingDraft}`,
      scope: 'conversation',
    },
  });
});
