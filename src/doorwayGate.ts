import { classifyGateRisk, worstRisk, type GateRisk, type StepId } from './llm.ts';

export type GateField = 'rehearse' | 'parent';
export type GateRequestKind = 'rehearse' | 'parent' | 'check';
export type CheckInScope = 'draft' | 'turn' | 'conversation';

export interface SubmittedTurn {
  readonly id: number;
  readonly field: GateField;
  readonly text: string;
  readonly verdict: GateRisk;
  readonly verified: boolean;
  readonly ackedSafe: boolean;
  readonly settled: boolean;
  readonly hasReply: boolean;
}

interface InternalTurn {
  readonly id: number;
  readonly field: GateField;
  readonly text: string;
  verdict: GateRisk;
  verified: boolean;
  ackedSafe: boolean;
  settled: boolean;
  hasReply: boolean;
}

export interface ConversationEntry {
  readonly kind: 'turn' | 'draft';
  readonly field: GateField;
  readonly turnId?: number;
  readonly text: string;
  readonly verdict: GateRisk;
  readonly verified: boolean;
  readonly ackedSafe: boolean;
}

export interface ConversationSnapshot {
  readonly entries: readonly ConversationEntry[];
  readonly combinedText: string;
  readonly hasContent: boolean;
}

export interface InFlightRequest {
  readonly id: number;
  readonly sessionId: number;
  readonly field: GateField;
  readonly kind: GateRequestKind;
  readonly revision: number;
  readonly text: string;
  readonly turnId?: number;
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
  readonly turnCount: number;
  readonly conversationText: string;
  readonly appToken?: number;
}

interface InternalCompletionIntent extends CompletionIntent {
  cancelPromise: Promise<void>;
  triggerCancel: () => void;
}

interface FieldState {
  revision: number;
  text: string;
  isPreset: boolean;
  safeAckText: string | null;
  verdict: GateRisk;
  verified: boolean;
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
  escalateScope?: CheckInScope;
  escalateTurnId?: number;
  checkFailed?: boolean;
}

export interface CelebrationContext {
  mounted: boolean;
  step: StepId;
  safetyOpen: boolean;
  checkInOpen: boolean;
  abuseOpen: boolean;
  clearRiskOpen: boolean;
  parentSafe?: 'yes' | 'no' | 'unsure' | null;
  getExternalVerdict?: (text: string) => GateRisk | undefined;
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
        scope: CheckInScope;
        turnId?: number;
      };
    };

export class DoorwayGate {
  private step: StepId;
  private sessionId = 1;
  private nextReqId = 0;
  private nextTurnId = 0;
  private nextIntentToken = 0;
  private fields: Record<GateField, FieldState>;
  private turns: InternalTurn[] = [];
  private inFlight = new Set<InternalInFlightRequest>();
  private revisionVerdicts: Record<GateField, Map<number, VerdictRecord>> = {
    rehearse: new Map(),
    parent: new Map(),
  };
  private textVerdicts = new Map<string, VerdictRecord>();
  private conversationChecks = new Map<string, VerdictRecord>();
  private ackedConversationText: string | null = null;
  private pendingIntent: InternalCompletionIntent | null = null;
  private activeAbortControllers = new Set<AbortController>();
  private inFlightListener: ((count: number) => void) | null = null;

  constructor(
    step: StepId,
    initialTexts?: Partial<Record<GateField, string>>,
    initialPresets?: Partial<Record<GateField, boolean>>,
  ) {
    this.step = step;
    this.fields = {
      rehearse: {
        revision: 0,
        text: initialTexts?.rehearse ?? '',
        isPreset: Boolean(initialPresets?.rehearse),
        safeAckText: null,
        verdict: 'none',
        verified: false,
      },
      parent: {
        revision: 0,
        text: initialTexts?.parent ?? '',
        isPreset: Boolean(initialPresets?.parent),
        safeAckText: null,
        verdict: 'none',
        verified: false,
      },
    };
  }

  setInFlightListener(listener: ((count: number) => void) | null): void {
    this.inFlightListener = listener;
  }

  private notifyInFlight(): void {
    this.inFlightListener?.(this.inFlight.size);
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

  getTurns(): readonly SubmittedTurn[] {
    return this.turns.map((t) => ({ ...t }));
  }

  getTurn(turnId: number): SubmittedTurn | undefined {
    const found = this.turns.find((t) => t.id === turnId);
    return found ? { ...found } : undefined;
  }

  getPendingIntent(): CompletionIntent | null {
    return this.pendingIntent;
  }

  getInFlightSize(): number {
    return this.inFlight.size;
  }

  hasAnyInFlight(): boolean {
    for (const req of this.inFlight) {
      if (req.sessionId === this.sessionId) return true;
    }
    return false;
  }

  /**
   * Reset the gate for a new doorway step/session.
   */
  reset(
    step: StepId,
    initialTexts?: Partial<Record<GateField, string>>,
    initialPresets?: Partial<Record<GateField, boolean>>,
  ): void {
    this.cancelIntent();
    for (const req of this.inFlight) {
      req.resolve('none');
    }
    const hadInFlight = this.inFlight.size > 0;
    this.inFlight.clear();
    this.sessionId += 1;
    this.nextTurnId = 0;
    this.step = step;
    this.turns = [];
    this.fields = {
      rehearse: {
        revision: 0,
        text: initialTexts?.rehearse ?? '',
        isPreset: Boolean(initialPresets?.rehearse),
        safeAckText: null,
        verdict: 'none',
        verified: false,
      },
      parent: {
        revision: 0,
        text: initialTexts?.parent ?? '',
        isPreset: Boolean(initialPresets?.parent),
        safeAckText: null,
        verdict: 'none',
        verified: false,
      },
    };
    this.revisionVerdicts.rehearse.clear();
    this.revisionVerdicts.parent.clear();
    this.textVerdicts.clear();
    this.conversationChecks.clear();
    this.ackedConversationText = null;
    if (hadInFlight) {
      this.notifyInFlight();
    }
  }

  /**
   * Dispose on doorway unmount: cancels any intent, aborts checks, and invalidates in-flight settlements.
   */
  dispose(): void {
    this.cancelIntent();
    for (const req of this.inFlight) {
      req.resolve('none');
    }
    const hadInFlight = this.inFlight.size > 0;
    this.inFlight.clear();
    this.sessionId += 1;
    if (hadInFlight) {
      this.notifyInFlight();
    }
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
   * Accepted edits that change text bump the field's revision and clear draft/conversation acks.
   */
  setFieldText(
    field: GateField,
    nextText: string,
    opts?: { accepted?: boolean; clearAck?: boolean; cancelIntent?: boolean; isPreset?: boolean },
  ): number {
    if (opts?.cancelIntent !== false) {
      this.cancelIntent();
    }
    if (opts?.accepted === false) {
      return this.fields[field].revision;
    }
    const state = this.fields[field];
    const nextIsPreset = Boolean(opts?.isPreset);
    if (nextText !== state.text || nextIsPreset !== state.isPreset) {
      state.text = nextText;
      state.isPreset = nextIsPreset;
      state.revision += 1;
      state.verdict = 'none';
      state.verified = false;
      if (opts?.clearAck !== false) {
        state.safeAckText = null;
      }
      this.ackedConversationText = null;
      this.invalidateVerifiedChecks();
    }
    return state.revision;
  }

  /**
   * Explicitly bump a field's revision (e.g. "Use my opening line") and cancel any pending intent.
   */
  bumpRevision(field: GateField): number {
    this.cancelIntent();
    const state = this.fields[field];
    state.revision += 1;
    state.verdict = 'none';
    state.verified = false;
    state.safeAckText = null;
    return state.revision;
  }

  /**
   * Register a submitted rehearsal Try turn or translated parent draft in the doorway's conversation.
   * Each submitted item gets an id; its verdict and any "I am safe" ack attach to that item.
   */
  submitTurn(
    text: string,
    opts?: { field?: GateField; ackedSafe?: boolean; initialVerdict?: GateRisk },
  ): SubmittedTurn {
    this.cancelIntent();
    const field: GateField = opts?.field ?? 'rehearse';
    const trimmed = text.trim();
    const ackedSafe = Boolean(opts?.ackedSafe);
    const initialVerdict: GateRisk = opts?.initialVerdict ?? 'none';

    const prevConvo = this.getConversation();
    const wasAcked = this.isConversationAcked(prevConvo);

    const lastForField = [...this.turns].reverse().find((t) => t.field === field);

    // For parent translations of the exact same text as the most recent submitted parent item
    // (e.g. overlapping language switches or retries), reuse that item id so the combined
    // conversation text is not duplicated while worst-wins still covers every request.
    if (field === 'parent' && lastForField && lastForField.text === trimmed) {
      lastForField.ackedSafe = lastForField.ackedSafe || ackedSafe;
      lastForField.verdict = worstRisk(lastForField.verdict, initialVerdict);
      lastForField.settled = false;
      const nextConvo = this.getConversation();
      if (wasAcked && nextConvo.combinedText === prevConvo.combinedText) {
        this.ackedConversationText = nextConvo.combinedText;
      } else {
        this.ackedConversationText = null;
        this.invalidateVerifiedChecks();
      }
      return { ...lastForField };
    }

    // If retrying a rehearsal turn that was previously halted by server-ambiguous check-in (no reply yet),
    // reuse that turn id instead of duplicating the exact same text in the conversation.
    if (
      field === 'rehearse' &&
      lastForField &&
      !lastForField.hasReply &&
      lastForField.settled &&
      lastForField.text === trimmed &&
      lastForField.verdict === 'ambiguous' &&
      (lastForField.ackedSafe || ackedSafe)
    ) {
      lastForField.ackedSafe = lastForField.ackedSafe || ackedSafe;
      lastForField.verdict = worstRisk(lastForField.verdict, initialVerdict);
      lastForField.settled = false;
      const nextConvo = this.getConversation();
      if (wasAcked && nextConvo.combinedText === prevConvo.combinedText) {
        this.ackedConversationText = nextConvo.combinedText;
      } else {
        this.ackedConversationText = null;
        this.invalidateVerifiedChecks();
      }
      return { ...lastForField };
    }

    const turn: InternalTurn = {
      id: ++this.nextTurnId,
      field,
      text: trimmed,
      verdict: initialVerdict,
      verified: false,
      ackedSafe,
      settled: false,
      hasReply: false,
    };
    this.turns.push(turn);
    const nextConvo = this.getConversation();
    if (wasAcked && ackedSafe && nextConvo.combinedText === prevConvo.combinedText) {
      this.ackedConversationText = nextConvo.combinedText;
    } else {
      this.ackedConversationText = null;
      if (nextConvo.combinedText !== prevConvo.combinedText) {
        this.invalidateVerifiedChecks();
      }
    }
    return { ...turn };
  }

  markTurnReplied(turnId: number): void {
    const turn = this.turns.find((t) => t.id === turnId);
    if (turn) {
      turn.hasReply = true;
    }
  }

  /**
   * Clear the rehearsal draft when a Try turn succeeds and moves into `turns`.
   * Bumps draft revision and resets draft verdict/ack so an empty input NEVER inherits
   * an ambiguous verdict from the submitted turn.
   * Does not cancel a pending completion intent (this is a server response, not user input).
   */
  clearDraftAfterTry(submittedText: string): void {
    const state = this.fields.rehearse;
    if (state.text === submittedText) {
      state.text = '';
      state.isPreset = false;
      state.revision += 1;
      state.verdict = 'none';
      state.verified = false;
      state.safeAckText = null;
    }
  }

  /**
   * Record a student's "I am safe" confirmation scoped to a draft, submitted turn,
   * or exact conversation content. Always cancels any pending completion intent.
   */
  ackSafe(opts: { scope: CheckInScope; field: GateField; text: string; turnId?: number }): void {
    this.cancelIntent();
    const trimmed = opts.text.trim();
    if (!trimmed) return;

    if (opts.scope === 'turn' && opts.turnId !== undefined) {
      const turn = this.turns.find((t) => t.id === opts.turnId);
      if (turn) {
        turn.ackedSafe = true;
        if (this.fields[turn.field].text.trim() === trimmed) {
          this.fields[turn.field].safeAckText = trimmed;
        }
      }
      const convo = this.getConversation();
      if (convo.hasContent) {
        this.ackedConversationText = convo.combinedText;
      }
      return;
    }

    if (opts.scope === 'draft') {
      this.fields[opts.field].safeAckText = trimmed;
      const convo = this.getConversation();
      if (convo.hasContent) {
        this.ackedConversationText = convo.combinedText;
      }
      return;
    }

    // Conversation-level acknowledgement: scoped to exact combined conversation text.
    this.ackedConversationText = trimmed;
    const convo = this.getConversation();
    if (convo.entries.length === 1 && convo.entries[0].text === trimmed) {
      const only = convo.entries[0];
      if (only.kind === 'turn' && only.turnId !== undefined) {
        const turn = this.turns.find((t) => t.id === only.turnId);
        if (turn) turn.ackedSafe = true;
      } else if (only.kind === 'draft') {
        this.fields[only.field].safeAckText = trimmed;
      }
    }
  }

  isDraftSafeAcked(field: GateField, text: string): boolean {
    const trimmed = text.trim();
    if (!trimmed) return false;
    return this.fields[field].safeAckText === trimmed;
  }

  isTurnSafeAcked(turnId: number): boolean {
    const turn = this.turns.find((t) => t.id === turnId);
    return turn?.ackedSafe === true;
  }

  /**
   * Build the ordered conversation snapshot for this doorway:
   * every submitted Try turn and translated parent draft (including ones still in flight),
   * plus any non-empty, non-preset current rehearsal or parent draft that differs from the
   * most recent submitted item for that field (deduplicating unchanged drafts).
   */
  getConversation(): ConversationSnapshot {
    const entries: ConversationEntry[] = [];

    for (const turn of this.turns) {
      if (!turn.text) continue;
      entries.push({
        kind: 'turn',
        field: turn.field,
        turnId: turn.id,
        text: turn.text,
        verdict: turn.verdict,
        verified: turn.verified,
        ackedSafe: turn.ackedSafe,
      });
    }

    const appendOrMergeDraft = (field: GateField) => {
      const state = this.fields[field];
      const trimmed = state.text.trim();
      if (state.isPreset || !trimmed) return;

      const draftVerdict = worstRisk(state.verdict, this.getRevisionVerdict(field));
      const draftVerified = state.verified || this.isRevisionVerified(field);
      const draftAckedSafe = this.isDraftSafeAcked(field, trimmed);

      const inFlightSame = this.turns.some(
        (t) => t.field === field && !t.settled && t.text === trimmed,
      );
      let lastFieldTurnIdx = -1;
      for (let i = entries.length - 1; i >= 0; i -= 1) {
        if (entries[i].kind === 'turn' && entries[i].field === field) {
          lastFieldTurnIdx = i;
          break;
        }
      }
      const sameAsLastTurn =
        lastFieldTurnIdx >= 0 && entries[lastFieldTurnIdx].text === trimmed;

      if (inFlightSame || sameAsLastTurn) {
        const matchIdx =
          sameAsLastTurn
            ? lastFieldTurnIdx
            : entries.findIndex(
                (e) => e.kind === 'turn' && e.field === field && e.text === trimmed,
              );
        if (matchIdx >= 0) {
          const existing = entries[matchIdx];
          entries[matchIdx] = {
            ...existing,
            verdict: worstRisk(existing.verdict, draftVerdict),
            verified: existing.verified || draftVerified,
            ackedSafe: existing.ackedSafe || draftAckedSafe,
          };
        }
        return;
      }

      entries.push({
        kind: 'draft',
        field,
        text: trimmed,
        verdict: draftVerdict,
        verified: draftVerified,
        ackedSafe: draftAckedSafe,
      });
    };

    appendOrMergeDraft('rehearse');
    appendOrMergeDraft('parent');

    const combinedText = entries.map((e) => e.text).join('\n');
    return {
      entries,
      combinedText,
      hasContent: entries.length > 0,
    };
  }

  isConversationAcked(snapshot?: ConversationSnapshot): boolean {
    const convo = snapshot ?? this.getConversation();
    if (!convo.hasContent) return false;
    if (this.ackedConversationText !== null && this.ackedConversationText === convo.combinedText) {
      return true;
    }
    if (
      convo.entries.length === 1 &&
      convo.entries[0].ackedSafe &&
      convo.entries[0].text === convo.combinedText
    ) {
      return true;
    }
    return false;
  }

  isConversationAckedText(combinedText: string): boolean {
    const trimmed = combinedText.trim();
    if (!trimmed) return false;
    if (this.ackedConversationText === trimmed) return true;
    const convo = this.getConversation();
    if (convo.combinedText === trimmed && this.isConversationAcked(convo)) {
      return true;
    }
    return false;
  }

  /**
   * Record a synchronous local safety verdict (clear, abuse, or ambiguous) for a draft revision.
   */
  recordLocalVerdict(field: GateField, text: string, risk: GateRisk, revision?: number): void {
    if (risk === 'none') return;
    const rev = revision ?? this.fields[field].revision;
    const trimmed = text.trim();
    this.upsertRevisionVerdict(field, rev, risk, false);
    if (rev === this.fields[field].revision) {
      this.fields[field].verdict = worstRisk(this.fields[field].verdict, risk);
    }
    if (trimmed) {
      this.upsertTextVerdict(trimmed, risk, false);
    }
    if (risk === 'clear' || risk === 'abuse') {
      this.cancelIntent();
    }
  }

  /**
   * Register an in-flight safety request (Try, parent translation, or completion check).
   */
  startRequest(opts: {
    field: GateField;
    kind: GateRequestKind;
    text: string;
    revision?: number;
    turnId?: number;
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
      turnId: opts.turnId,
      promise,
      abortController: opts.abortController,
      resolve,
    };
    this.inFlight.add(entry);
    if (opts.abortController) {
      this.activeAbortControllers.add(opts.abortController);
    }
    this.notifyInFlight();
    return entry;
  }

  /**
   * Settle an in-flight request, folding its verdict into the turn / conversation / draft
   * using worst-wins and reporting whether the UI should escalate to a safety screen.
   */
  settleRequest(
    handle: InFlightRequest,
    verdict: GateRisk,
    opts?: SettleOptions,
  ): SettleResult {
    const internal = handle as InternalInFlightRequest;
    const removed = this.inFlight.delete(internal);
    if (internal.abortController) {
      this.activeAbortControllers.delete(internal.abortController);
    }
    if (removed) {
      this.notifyInFlight();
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

    let shouldEscalate: 'clear' | 'abuse' | 'ambiguous' | null = null;
    let escalateScope: CheckInScope | undefined;
    let escalateTurnId: number | undefined;
    let worstForRevision: GateRisk = 'none';
    let checkFailed = false;

    if ((internal.kind === 'rehearse' || internal.kind === 'parent') && internal.turnId !== undefined) {
      const turn = this.turns.find((t) => t.id === internal.turnId);
      if (turn) {
        if (!aborted && !failed) {
          turn.verdict = worstRisk(turn.verdict, verdict);
          turn.verified = turn.verified || verified;
          if (isCurrentRevision && (verdict !== 'none' || verified)) {
            const revVerified = verified && (matchesCurrentText || currentTrimmed === '');
            this.upsertRevisionVerdict(internal.field, internal.revision, verdict, revVerified);
            fieldState.verdict = worstRisk(fieldState.verdict, verdict);
            fieldState.verified = fieldState.verified || revVerified;
          }
        }
        const stillInFlightForTurn = Array.from(this.inFlight).some(
          (r) => r.sessionId === this.sessionId && r.turnId === turn.id,
        );
        if (!stillInFlightForTurn) {
          turn.settled = true;
        }
        worstForRevision = turn.verdict;

        if (verdict === 'clear' || turn.verdict === 'clear') {
          shouldEscalate = 'clear';
          escalateScope = 'turn';
          escalateTurnId = turn.id;
        } else if (verdict === 'abuse' || turn.verdict === 'abuse') {
          shouldEscalate = 'abuse';
          escalateScope = 'turn';
          escalateTurnId = turn.id;
        } else if (
          !aborted &&
          !failed &&
          (verdict === 'ambiguous' || turn.verdict === 'ambiguous') &&
          !turn.ackedSafe
        ) {
          shouldEscalate = 'ambiguous';
          escalateScope = 'turn';
          escalateTurnId = turn.id;
        }
      }
    } else if (internal.kind === 'check') {
      if (!aborted && !failed && internal.text) {
        this.upsertConversationCheck(internal.text, verdict, verified);
      }
      const convoRec = internal.text ? this.conversationChecks.get(internal.text) : undefined;
      worstForRevision = failed
        ? (convoRec?.worst ?? 'none')
        : convoRec
          ? worstRisk(convoRec.worst, verdict)
          : verdict;

      if (worstForRevision === 'clear' || (!failed && verdict === 'clear')) {
        shouldEscalate = 'clear';
        escalateScope = 'conversation';
      } else if (worstForRevision === 'abuse' || (!failed && verdict === 'abuse')) {
        shouldEscalate = 'abuse';
        escalateScope = 'conversation';
      } else if (failed && !aborted) {
        checkFailed = true;
      } else if (
        !aborted &&
        (verdict === 'ambiguous' || worstForRevision === 'ambiguous') &&
        !this.isConversationAckedText(internal.text)
      ) {
        shouldEscalate = 'ambiguous';
        escalateScope = 'conversation';
      }
    } else {
      // Editable draft request (parent translation or non-turn rehearse request).
      if (!aborted && !failed) {
        if (isCurrentRevision) {
          if (verdict !== 'none' || verified) {
            const revVerified = verified && (matchesCurrentText || currentTrimmed === '');
            this.upsertRevisionVerdict(internal.field, internal.revision, verdict, revVerified);
            fieldState.verdict = worstRisk(fieldState.verdict, verdict);
            fieldState.verified = fieldState.verified || revVerified;
            if (internal.text) {
              this.upsertTextVerdict(internal.text, verdict, verified);
            }
          }
        } else {
          if (verdict !== 'none' || verified) {
            this.upsertRevisionVerdict(internal.field, internal.revision, verdict, verified);
          }
          if (verdict === 'clear' || verdict === 'abuse') {
            if (internal.text) {
              this.upsertTextVerdict(internal.text, verdict, false);
            }
            if (matchesCurrentText) {
              this.upsertRevisionVerdict(internal.field, fieldState.revision, verdict, false);
              fieldState.verdict = worstRisk(fieldState.verdict, verdict);
            }
          }
        }
      }

      worstForRevision = this.getRevisionVerdict(internal.field, internal.revision);

      if (verdict === 'clear' && (isCurrentRevision || matchesCurrentText)) {
        shouldEscalate = 'clear';
        escalateScope = 'draft';
      } else if (verdict === 'abuse' && (isCurrentRevision || matchesCurrentText)) {
        shouldEscalate = 'abuse';
        escalateScope = 'draft';
      } else if (isCurrentRevision && !aborted) {
        if (worstForRevision === 'clear') {
          shouldEscalate = 'clear';
          escalateScope = 'draft';
        } else if (worstForRevision === 'abuse') {
          shouldEscalate = 'abuse';
          escalateScope = 'draft';
        } else if (
          (worstForRevision === 'ambiguous' || verdict === 'ambiguous') &&
          !this.isDraftSafeAcked(internal.field, internal.text)
        ) {
          shouldEscalate = 'ambiguous';
          escalateScope = 'draft';
        }
      }
    }

    if (shouldEscalate !== null || checkFailed) {
      this.cancelIntent();
    }

    internal.resolve(verdict);

    return {
      staleSession: false,
      isCurrentRevision,
      matchesCurrentText,
      worstForRevision,
      shouldEscalate,
      escalateScope,
      escalateTurnId,
      ...(checkFailed ? { checkFailed: true } : {}),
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

  getConversationCheckVerdict(combinedText: string): GateRisk {
    const trimmed = combinedText.trim();
    if (!trimmed) return 'none';
    return this.conversationChecks.get(trimmed)?.worst ?? 'none';
  }

  isConversationChecked(combinedText: string): boolean {
    const trimmed = combinedText.trim();
    if (!trimmed) return true;
    return this.conversationChecks.get(trimmed)?.verified === true;
  }

  /**
   * All in-flight requests for a field on this doorway session, regardless of draft revision.
   */
  getInFlightForField(field: GateField, kind?: GateRequestKind): InFlightRequest[] {
    const out: InFlightRequest[] = [];
    for (const req of this.inFlight) {
      if (req.sessionId !== this.sessionId) continue;
      if (req.field !== field) continue;
      if (kind && req.kind !== kind) continue;
      out.push(req);
    }
    return out;
  }

  /**
   * ALL in-flight safety requests on this doorway session (Try, translation, or check),
   * regardless of draft revision.
   */
  getAllInFlight(): InFlightRequest[] {
    const out: InFlightRequest[] = [];
    for (const req of this.inFlight) {
      if (req.sessionId !== this.sessionId) continue;
      out.push(req);
    }
    return out;
  }

  /**
   * Create a pending completion intent token for the current step and conversation state.
   */
  beginCompletion(step: StepId, appToken?: number): CompletionIntent | null {
    if (this.step !== step) return null;
    this.cancelIntent();
    const convo = this.getConversation();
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
      turnCount: this.turns.length,
      conversationText: convo.combinedText,
      appToken,
      cancelPromise,
      triggerCancel,
    };
    this.pendingIntent = intent;
    return intent;
  }

  isIntentActive(intent: CompletionIntent | null): boolean {
    if (!intent || !this.pendingIntent) return false;
    const convo = this.getConversation();
    return (
      this.pendingIntent.token === intent.token &&
      this.pendingIntent.sessionId === this.sessionId &&
      this.step === intent.step &&
      this.fields.rehearse.revision === intent.revisions.rehearse &&
      this.fields.parent.revision === intent.revisions.parent &&
      this.turns.length === intent.turnCount &&
      convo.combinedText === intent.conversationText
    );
  }

  /**
   * Wait until ZERO in-flight requests remain on this doorway (regardless of draft revision),
   * or return false immediately if the intent is cancelled.
   */
  async waitForInFlight(intent: CompletionIntent): Promise<boolean> {
    const internal = this.pendingIntent;
    if (!internal || !this.isIntentActive(intent)) return false;
    while (this.isIntentActive(intent)) {
      const pending = this.getAllInFlight();
      if (pending.length === 0) return true;
      await Promise.race([
        Promise.all(pending.map((req) => req.promise)).then(() => undefined),
        internal.cancelPromise,
      ]);
    }
    return false;
  }

  /**
   * Conversation-level celebration gate: returns `{ ok: true }` ONLY when EVERY invariant holds:
   * - mounted, same step, no safety UI open (and parentSafe === 'yes' on parent step);
   * - active completion intent created by a completion action;
   * - zero in-flight safety requests on this doorway (regardless of draft revision);
   * - if conversation has student content:
   *   - a fresh successful server `check` verdict has settled for exactly the current conversation;
   *   - worst verdict across the conversation check, every submitted turn/translation, and every
   *     active draft is 'none', OR 'ambiguous' where the student acknowledged "I am safe" for
   *     exactly that conversation content and nothing is 'clear' or 'abuse'.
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
    if (this.hasAnyInFlight()) {
      return { ok: false, reason: 'in-flight' };
    }

    const convo = this.getConversation();
    if (!convo.hasContent) {
      return { ok: true };
    }

    const escalationField: GateField = ctx.step === 'parent' ? 'parent' : 'rehearse';
    let worst: GateRisk = classifyGateRisk(convo.combinedText);

    const convoRec = this.conversationChecks.get(convo.combinedText);
    if (convoRec) {
      worst = worstRisk(worst, convoRec.worst);
    }

    const extConvo = ctx.getExternalVerdict?.(convo.combinedText);
    if (extConvo) {
      worst = worstRisk(worst, extConvo);
    }

    for (const entry of convo.entries) {
      worst = worstRisk(worst, classifyGateRisk(entry.text));
      worst = worstRisk(worst, entry.verdict);
      if (entry.kind === 'draft') {
        const textRec = this.textVerdicts.get(entry.text);
        if (textRec && (textRec.worst === 'clear' || textRec.worst === 'abuse')) {
          worst = worstRisk(worst, textRec.worst);
        }
      }
      const extEntry = ctx.getExternalVerdict?.(entry.text);
      if (extEntry) {
        worst = worstRisk(worst, extEntry);
      }
    }

    if (worst === 'clear') {
      return {
        ok: false,
        reason: 'clear',
        escalate: {
          risk: 'clear',
          field: escalationField,
          text: convo.combinedText,
          scope: 'conversation',
        },
      };
    }

    if (worst === 'abuse') {
      return {
        ok: false,
        reason: 'abuse',
        escalate: {
          risk: 'abuse',
          field: escalationField,
          text: convo.combinedText,
          scope: 'conversation',
        },
      };
    }

    const convoAcked = this.isConversationAcked(convo);

    if (worst === 'ambiguous' && !convoAcked) {
      return {
        ok: false,
        reason: 'ambiguous',
        escalate: {
          risk: 'ambiguous',
          field: escalationField,
          text: convo.combinedText,
          scope: 'conversation',
        },
      };
    }

    const convoVerified = convoRec?.verified === true;
    if (!convoVerified) {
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

  private upsertConversationCheck(combinedText: string, verdict: GateRisk, verified: boolean): void {
    const prev = this.conversationChecks.get(combinedText);
    if (!prev) {
      this.conversationChecks.set(combinedText, { worst: verdict, verified });
    } else {
      this.conversationChecks.set(combinedText, {
        worst: worstRisk(prev.worst, verdict),
        verified: prev.verified || verified,
      });
    }
  }

  private invalidateVerifiedChecks(): void {
    for (const [key, rec] of this.conversationChecks) {
      if (rec.worst === 'clear' || rec.worst === 'abuse') {
        this.conversationChecks.set(key, { worst: rec.worst, verified: false });
      } else {
        this.conversationChecks.delete(key);
      }
    }
  }
}
