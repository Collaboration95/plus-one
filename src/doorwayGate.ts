import { worstRisk, type GateRisk, type StepId } from './llm.ts';

export type GateField = 'rehearse' | 'parent';
export type GateRequestKind = 'rehearse' | 'parent' | 'check';

export interface InFlightRequest {
  readonly id: number;
  readonly sessionId: number;
  readonly field: GateField;
  readonly kind: GateRequestKind;
  readonly revision: number;
  readonly text: string;
  readonly promise: Promise<GateRisk>;
  readonly abortController?: AbortController;
}

interface InternalInFlightRequest extends InFlightRequest {
  resolve: (risk: GateRisk) => void;
}

export interface CompletionIntent {
  readonly token: number;
  readonly sessionId: number;
  readonly step: StepId;
  readonly revisions: Record<GateField, number>;
  readonly appToken?: number;
}

interface InternalCompletionIntent extends CompletionIntent {
  cancelPromise: Promise<void>;
  triggerCancel: () => void;
  ackCheckedTexts: Set<string>;
}

interface FieldState {
  revision: number;
  text: string;
  safeAckText: string | null;
}

interface VerdictRecord {
  worst: GateRisk;
  verified: boolean;
}

export interface SettleOptions {
  verified?: boolean;
  failed?: boolean;
  aborted?: boolean;
}

export interface SettleResult {
  staleSession: boolean;
  isCurrentRevision: boolean;
  matchesCurrentText: boolean;
  worstForRevision: GateRisk;
  shouldEscalate: 'clear' | 'abuse' | 'ambiguous' | null;
}

export interface RequiredTextCheck {
  field: GateField;
  text: string;
  isTurn?: boolean;
  localRisk?: GateRisk;
  externalServerVerdict?: GateRisk;
  externalVerified?: boolean;
}

export interface CelebrationContext {
  mounted: boolean;
  step: StepId;
  safetyOpen: boolean;
  checkInOpen: boolean;
  abuseOpen: boolean;
  clearRiskOpen: boolean;
  parentSafe?: 'yes' | 'no' | 'unsure' | null;
  requiredTexts: readonly RequiredTextCheck[];
}

export type CelebrationDecision =
  | { ok: true }
  | {
      ok: false;
      reason:
        | 'unmounted'
        | 'step-mismatch'
        | 'safety-ui-open'
        | 'parent-not-safe'
        | 'no-active-intent'
        | 'in-flight'
        | 'clear'
        | 'abuse'
        | 'ambiguous'
        | 'unverified';
      escalate?: {
        risk: 'clear' | 'abuse' | 'ambiguous';
        field: GateField;
        text: string;
      };
    };

function ackKey(field: GateField, text: string): string {
  return `${field}:${text.trim()}`;
}

export class DoorwayGate {
  private step: StepId;
  private sessionId = 1;
  private nextReqId = 0;
  private nextIntentToken = 0;
  private fields: Record<GateField, FieldState>;
  private inFlight = new Set<InternalInFlightRequest>();
  private revisionVerdicts: Record<GateField, Map<number, VerdictRecord>> = {
    rehearse: new Map(),
    parent: new Map(),
  };
  private textVerdicts = new Map<string, VerdictRecord>();
  private ackedTurns = new Set<string>();
  private pendingIntent: InternalCompletionIntent | null = null;
  private activeAbortControllers = new Set<AbortController>();

  constructor(step: StepId, initialTexts?: Partial<Record<GateField, string>>) {
    this.step = step;
    this.fields = {
      rehearse: { revision: 0, text: initialTexts?.rehearse ?? '', safeAckText: null },
      parent: { revision: 0, text: initialTexts?.parent ?? '', safeAckText: null },
    };
  }

  getStep(): StepId {
    return this.step;
  }

  getSessionId(): number {
    return this.sessionId;
  }

  getRevision(field: GateField): number {
    return this.fields[field].revision;
  }

  getFieldText(field: GateField): string {
    return this.fields[field].text;
  }

  getPendingIntent(): CompletionIntent | null {
    return this.pendingIntent;
  }

  getInFlightSize(): number {
    return this.inFlight.size;
  }

  /**
   * Reset the gate for a new doorway step/session.
   */
  reset(step: StepId, initialTexts?: Partial<Record<GateField, string>>): void {
    this.cancelIntent();
    for (const req of this.inFlight) {
      req.resolve('none');
    }
    this.inFlight.clear();
    this.sessionId += 1;
    this.step = step;
    this.fields = {
      rehearse: { revision: 0, text: initialTexts?.rehearse ?? '', safeAckText: null },
      parent: { revision: 0, text: initialTexts?.parent ?? '', safeAckText: null },
    };
    this.revisionVerdicts.rehearse.clear();
    this.revisionVerdicts.parent.clear();
    this.textVerdicts.clear();
    this.ackedTurns.clear();
  }

  /**
   * Dispose on doorway unmount: cancels any intent, aborts checks, and invalidates in-flight settlements.
   */
  dispose(): void {
    this.cancelIntent();
    for (const req of this.inFlight) {
      req.resolve('none');
    }
    this.inFlight.clear();
    this.sessionId += 1;
  }

  /**
   * Cancel any pending completion intent and abort in-flight completion checks.
   * Must be called on EVERY user input event (accepted or rejected), language button,
   * Try, check-in answer, parent-safety answer, mode toggle, or safety UI opening.
   */
  cancelIntent(): void {
    if (this.pendingIntent) {
      const prev = this.pendingIntent;
      this.pendingIntent = null;
      prev.triggerCancel();
    }
    if (this.activeAbortControllers.size > 0) {
      const controllers = Array.from(this.activeAbortControllers);
      this.activeAbortControllers.clear();
      for (const ctrl of controllers) {
        try {
          ctrl.abort();
        } catch {
          // Ignore abort errors
        }
      }
    }
  }

  /**
   * Record a user edit (or rejected edit) on a field.
   * Always cancels any pending completion intent.
   * Accepted edits that change text bump the field's revision and clear its "I am safe" ack.
   */
  setFieldText(
    field: GateField,
    nextText: string,
    opts?: { accepted?: boolean; clearAck?: boolean; cancelIntent?: boolean },
  ): number {
    if (opts?.cancelIntent !== false) {
      this.cancelIntent();
    }
    if (opts?.accepted === false) {
      return this.fields[field].revision;
    }
    const state = this.fields[field];
    if (nextText !== state.text) {
      state.text = nextText;
      state.revision += 1;
      if (opts?.clearAck !== false) {
        state.safeAckText = null;
      }
    }
    return state.revision;
  }

  /**
   * Explicitly bump a field's revision (e.g. "Use my opening line") and cancel any pending intent.
   */
  bumpRevision(field: GateField): number {
    this.cancelIntent();
    this.fields[field].revision += 1;
    this.fields[field].safeAckText = null;
    return this.fields[field].revision;
  }

  /**
   * Clear the rehearsal draft when a Try turn succeeds and moves the text into `turns`.
   * Does not cancel a pending completion intent (this is a server response, not user input).
   */
  clearDraftAfterTry(submittedText: string, ackedSafe: boolean): void {
    const trimmed = submittedText.trim();
    if (ackedSafe && trimmed) {
      this.ackedTurns.add(trimmed);
    }
    if (this.fields.rehearse.text === submittedText) {
      this.fields.rehearse.text = '';
      this.fields.rehearse.safeAckText = null;
    }
  }

  /**
   * Record a student's "I am safe" confirmation scoped to this field and exact trimmed text.
   * Cancels any pending completion intent so the student must press completion again.
   */
  ackSafe(field: GateField, text: string, opts?: { alsoTurn?: boolean }): void {
    this.cancelIntent();
    const trimmed = text.trim();
    this.fields[field].safeAckText = trimmed || null;
    if (opts?.alsoTurn && field === 'rehearse' && trimmed) {
      this.ackedTurns.add(trimmed);
    }
  }

  isSafeAcked(field: GateField, text: string, opts?: { allowTurnAck?: boolean }): boolean {
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (this.fields[field].safeAckText === trimmed) return true;
    if (opts?.allowTurnAck && field === 'rehearse' && this.ackedTurns.has(trimmed)) return true;
    return false;
  }

  /**
   * Record a synchronous local safety verdict (clear, abuse, or ambiguous) for a revision.
   */
  recordLocalVerdict(field: GateField, text: string, risk: GateRisk, revision?: number): void {
    if (risk === 'none') return;
    const rev = revision ?? this.fields[field].revision;
    const trimmed = text.trim();
    this.upsertRevisionVerdict(field, rev, risk, false);
    if (trimmed) {
      this.upsertTextVerdict(trimmed, risk, false);
    }
    if (risk === 'clear' || risk === 'abuse') {
      this.cancelIntent();
    }
  }

  /**
   * Register an in-flight safety request (Try, parent translation, or completion check)
   * tagged with the revision it was launched for.
   */
  startRequest(opts: {
    field: GateField;
    kind: GateRequestKind;
    text: string;
    revision?: number;
    abortController?: AbortController;
  }): InFlightRequest {
    const revision = opts.revision ?? this.fields[opts.field].revision;
    const trimmed = opts.text.trim();
    let resolve!: (risk: GateRisk) => void;
    const promise = new Promise<GateRisk>((r) => {
      resolve = r;
    });
    const entry: InternalInFlightRequest = {
      id: ++this.nextReqId,
      sessionId: this.sessionId,
      field: opts.field,
      kind: opts.kind,
      revision,
      text: trimmed,
      promise,
      abortController: opts.abortController,
      resolve,
    };
    this.inFlight.add(entry);
    if (opts.abortController) {
      this.activeAbortControllers.add(opts.abortController);
    }
    return entry;
  }

  /**
   * Settle an in-flight request, folding its verdict into the revision's worst settled verdict
   * and reporting whether the UI should escalate to a safety screen.
   */
  settleRequest(
    handle: InFlightRequest,
    verdict: GateRisk,
    opts?: SettleOptions,
  ): SettleResult {
    const internal = handle as InternalInFlightRequest;
    this.inFlight.delete(internal);
    if (internal.abortController) {
      this.activeAbortControllers.delete(internal.abortController);
    }

    if (internal.sessionId !== this.sessionId) {
      internal.resolve(verdict);
      return {
        staleSession: true,
        isCurrentRevision: false,
        matchesCurrentText: false,
        worstForRevision: 'none',
        shouldEscalate: null,
      };
    }

    const fieldState = this.fields[internal.field];
    const isCurrentRevision = fieldState.revision === internal.revision;
    const currentTrimmed = fieldState.text.trim();
    const matchesCurrentText = internal.text !== '' && currentTrimmed === internal.text;

    const aborted = Boolean(opts?.aborted);
    const failed = Boolean(opts?.failed);
    const verified = Boolean(opts?.verified) && !failed && !aborted;

    if (!aborted && !failed) {
      if (isCurrentRevision) {
        if (verdict !== 'none' || verified) {
          this.upsertRevisionVerdict(
            internal.field,
            internal.revision,
            verdict,
            verified && (matchesCurrentText || currentTrimmed === ''),
          );
          if (internal.text) {
            this.upsertTextVerdict(internal.text, verdict, verified);
          }
        }
      } else {
        // Late response for an old revision: ignored for celebration (never marks current
        // revision or text verified), but severe verdicts for the CURRENT text still escalate.
        if (verdict !== 'none' || verified) {
          this.upsertRevisionVerdict(internal.field, internal.revision, verdict, verified);
        }
        if (verdict === 'clear' || verdict === 'abuse') {
          if (internal.text) {
            this.upsertTextVerdict(internal.text, verdict, false);
          }
          if (matchesCurrentText) {
            this.upsertRevisionVerdict(internal.field, fieldState.revision, verdict, false);
          }
        }
      }
    }

    const worstForRevision = this.getRevisionVerdict(internal.field, internal.revision);
    let shouldEscalate: 'clear' | 'abuse' | 'ambiguous' | null = null;

    if (verdict === 'clear' && (isCurrentRevision || matchesCurrentText)) {
      shouldEscalate = 'clear';
    } else if (verdict === 'abuse' && (isCurrentRevision || matchesCurrentText)) {
      shouldEscalate = 'abuse';
    } else if (isCurrentRevision && !aborted) {
      if (worstForRevision === 'clear') {
        shouldEscalate = 'clear';
      } else if (worstForRevision === 'abuse') {
        shouldEscalate = 'abuse';
      } else if (
        (worstForRevision === 'ambiguous' || verdict === 'ambiguous') &&
        !this.isSafeAcked(internal.field, internal.text, { allowTurnAck: true })
      ) {
        shouldEscalate = 'ambiguous';
      }
    }

    if (shouldEscalate !== null) {
      this.cancelIntent();
    }

    internal.resolve(verdict);

    return {
      staleSession: false,
      isCurrentRevision,
      matchesCurrentText,
      worstForRevision,
      shouldEscalate,
    };
  }

  getRevisionVerdict(field: GateField, revision?: number): GateRisk {
    const rev = revision ?? this.fields[field].revision;
    return this.revisionVerdicts[field].get(rev)?.worst ?? 'none';
  }

  isRevisionVerified(field: GateField, revision?: number): boolean {
    const rev = revision ?? this.fields[field].revision;
    return this.revisionVerdicts[field].get(rev)?.verified === true;
  }

  /**
   * All in-flight requests for a field's current revision (or matching its current trimmed text).
   */
  getInFlightForField(field: GateField, kind?: GateRequestKind): InFlightRequest[] {
    const targetRev = this.fields[field].revision;
    const currentTrimmed = this.fields[field].text.trim();
    const out: InFlightRequest[] = [];
    for (const req of this.inFlight) {
      if (req.sessionId !== this.sessionId) continue;
      if (req.field !== field) continue;
      if (kind && req.kind !== kind) continue;
      if (req.revision === targetRev || (currentTrimmed !== '' && req.text === currentTrimmed)) {
        out.push(req);
      }
    }
    return out;
  }

  /**
   * All in-flight requests for the current revision across both fields (or matching current text).
   */
  getCurrentInFlight(): InFlightRequest[] {
    const out: InFlightRequest[] = [];
    for (const req of this.inFlight) {
      if (req.sessionId !== this.sessionId) continue;
      const fieldState = this.fields[req.field];
      const currentTrimmed = fieldState.text.trim();
      if (
        req.revision === fieldState.revision ||
        (currentTrimmed !== '' && req.text === currentTrimmed)
      ) {
        out.push(req);
      }
    }
    return out;
  }

  /**
   * Create a pending completion intent token for the current step and field revisions.
   */
  beginCompletion(step: StepId, appToken?: number): CompletionIntent | null {
    if (this.step !== step) return null;
    this.cancelIntent();
    let triggerCancel!: () => void;
    const cancelPromise = new Promise<void>((resolve) => {
      triggerCancel = resolve;
    });
    const intent: InternalCompletionIntent = {
      token: ++this.nextIntentToken,
      sessionId: this.sessionId,
      step,
      revisions: {
        rehearse: this.fields.rehearse.revision,
        parent: this.fields.parent.revision,
      },
      appToken,
      cancelPromise,
      triggerCancel,
      ackCheckedTexts: new Set(),
    };
    this.pendingIntent = intent;
    return intent;
  }

  isIntentActive(intent: CompletionIntent | null): boolean {
    if (!intent || !this.pendingIntent) return false;
    return (
      this.pendingIntent.token === intent.token &&
      this.pendingIntent.sessionId === this.sessionId &&
      this.step === intent.step &&
      this.fields.rehearse.revision === intent.revisions.rehearse &&
      this.fields.parent.revision === intent.revisions.parent
    );
  }

  /**
   * Mark that an acknowledged-safe text completed its check attempt during this intent
   * (used when the network/server failed with 503/offline after the student confirmed "I am safe").
   */
  markAckCheckCompleted(intent: CompletionIntent, field: GateField, text: string): void {
    if (!this.isIntentActive(intent) || !this.pendingIntent) return;
    const trimmed = text.trim();
    if (trimmed) {
      this.pendingIntent.ackCheckedTexts.add(ackKey(field, trimmed));
    }
  }

  /**
   * Wait until zero in-flight requests remain for the current revision,
   * or return false immediately if the intent is cancelled.
   */
  async waitForInFlight(intent: CompletionIntent): Promise<boolean> {
    const internal = this.pendingIntent;
    if (!internal || !this.isIntentActive(intent)) return false;
    while (this.isIntentActive(intent)) {
      const pending = this.getCurrentInFlight();
      if (pending.length === 0) return true;
      await Promise.race([
        Promise.all(pending.map((req) => req.promise)).then(() => undefined),
        internal.cancelPromise,
      ]);
    }
    return false;
  }

  /**
   * Check whether a required text already has a settled server verification.
   */
  isTextVerified(item: RequiredTextCheck): boolean {
    const trimmed = item.text.trim();
    if (!trimmed) return true;
    const textRec = this.textVerdicts.get(trimmed);
    if (textRec?.verified) return true;
    if (item.externalVerified) return true;
    return false;
  }

  /**
   * Structural celebration gate: returns `{ ok: true }` ONLY when EVERY invariant holds:
   * - mounted, same step, no safety UI open (and parentSafe === 'yes' on parent step);
   * - active completion intent created by a completion action;
   * - zero in-flight requests for the current revision;
   * - worst verdict across every settled request for the current revision & required texts
   *   is 'none' (verified), OR the student answered "I am safe" for exactly that text
   *   and nothing is 'clear' or 'abuse'.
   */
  canCelebrate(intent: CompletionIntent | null, ctx: CelebrationContext): CelebrationDecision {
    if (!ctx.mounted) return { ok: false, reason: 'unmounted' };
    if (ctx.step !== this.step) return { ok: false, reason: 'step-mismatch' };
    if (ctx.safetyOpen || ctx.checkInOpen || ctx.abuseOpen || ctx.clearRiskOpen) {
      return { ok: false, reason: 'safety-ui-open' };
    }
    if (ctx.step === 'parent' && ctx.parentSafe !== 'yes') {
      return { ok: false, reason: 'parent-not-safe' };
    }
    if (!this.isIntentActive(intent) || !this.pendingIntent) {
      return { ok: false, reason: 'no-active-intent' };
    }
    if (this.getCurrentInFlight().length > 0) {
      return { ok: false, reason: 'in-flight' };
    }

    const activeField: GateField = ctx.step === 'parent' ? 'parent' : 'rehearse';
    const activeText = this.fields[activeField].text.trim();
    const activeRevWorst = this.getRevisionVerdict(activeField);

    const evaluateItemWorst = (item: RequiredTextCheck): GateRisk => {
      const trimmed = item.text.trim();
      let worst: GateRisk = item.localRisk ?? 'none';
      if (!item.isTurn && this.fields[item.field].text.trim() === trimmed) {
        worst = worstRisk(worst, this.getRevisionVerdict(item.field));
      }
      const textRec = this.textVerdicts.get(trimmed);
      if (textRec) {
        worst = worstRisk(worst, textRec.worst);
      }
      if (item.externalServerVerdict) {
        worst = worstRisk(worst, item.externalServerVerdict);
      }
      return worst;
    };

    // Precedence pass 1: clear
    if (activeRevWorst === 'clear') {
      return {
        ok: false,
        reason: 'clear',
        escalate: { risk: 'clear', field: activeField, text: activeText },
      };
    }
    for (const item of ctx.requiredTexts) {
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      if (evaluateItemWorst(item) === 'clear') {
        return {
          ok: false,
          reason: 'clear',
          escalate: { risk: 'clear', field: item.field, text: trimmed },
        };
      }
    }

    // Precedence pass 2: abuse
    if (activeRevWorst === 'abuse') {
      return {
        ok: false,
        reason: 'abuse',
        escalate: { risk: 'abuse', field: activeField, text: activeText },
      };
    }
    for (const item of ctx.requiredTexts) {
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      if (evaluateItemWorst(item) === 'abuse') {
        return {
          ok: false,
          reason: 'abuse',
          escalate: { risk: 'abuse', field: item.field, text: trimmed },
        };
      }
    }

    // Precedence pass 3: ambiguous (unless student answered "I am safe" for exact text)
    if (
      activeRevWorst === 'ambiguous' &&
      !this.isSafeAcked(activeField, activeText, { allowTurnAck: true })
    ) {
      return {
        ok: false,
        reason: 'ambiguous',
        escalate: { risk: 'ambiguous', field: activeField, text: activeText },
      };
    }
    for (const item of ctx.requiredTexts) {
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      const worst = evaluateItemWorst(item);
      const acked = this.isSafeAcked(item.field, trimmed, { allowTurnAck: item.isTurn });
      if (worst === 'ambiguous' && !acked) {
        return {
          ok: false,
          reason: 'ambiguous',
          escalate: { risk: 'ambiguous', field: item.field, text: trimmed },
        };
      }
    }

    // Pass 4: verification check — every required text must be server-verified
    // (or have completed an ack check after "I am safe" when server was unavailable).
    for (const item of ctx.requiredTexts) {
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      const verified = this.isTextVerified(item);
      if (verified) continue;
      const acked = this.isSafeAcked(item.field, trimmed, { allowTurnAck: item.isTurn });
      const ackChecked = this.pendingIntent.ackCheckedTexts.has(ackKey(item.field, trimmed));
      if (acked && ackChecked) continue;
      return { ok: false, reason: 'unverified' };
    }

    return { ok: true };
  }

  /**
   * Consume the pending completion intent right before firing celebration.
   */
  consumeIntent(intent: CompletionIntent): boolean {
    if (!this.isIntentActive(intent)) return false;
    this.pendingIntent = null;
    return true;
  }

  private upsertRevisionVerdict(
    field: GateField,
    revision: number,
    verdict: GateRisk,
    verified: boolean,
  ): void {
    const map = this.revisionVerdicts[field];
    const prev = map.get(revision);
    if (!prev) {
      map.set(revision, { worst: verdict, verified });
    } else {
      map.set(revision, {
        worst: worstRisk(prev.worst, verdict),
        verified: prev.verified || verified,
      });
    }
  }

  private upsertTextVerdict(text: string, verdict: GateRisk, verified: boolean): void {
    const prev = this.textVerdicts.get(text);
    if (!prev) {
      this.textVerdicts.set(text, { worst: verdict, verified });
    } else {
      this.textVerdicts.set(text, {
        worst: worstRisk(prev.worst, verdict),
        verified: prev.verified || verified,
      });
    }
  }
}
