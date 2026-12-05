import crypto from 'node:crypto';
import type {
  ConceptCard,
  PublicSessionView,
  SessionSummary,
  TutoringSession,
} from '../types/tutoring.ts';
import {
  isTerminalStatus,
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
} from '../tutoring/stateMachine.ts';

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

export class SessionCapacityError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'SESSION_CAPACITY_REACHED';

  constructor() {
    super('Active tutoring session capacity temporarily reached. Please try again shortly.');
    this.name = 'SessionCapacityError';
  }
}

export class SessionStore {
  private readonly sessions = new Map<string, TutoringSession>();
  private readonly locks = new Map<string, Promise<void>>();
  private readonly ttlMs: number;
  private readonly maxSessions: number;
  private readonly cleanupTimer: ReturnType<typeof setInterval>;

  constructor(ttlMs = 30 * 60 * 1000, maxSessions = 2000) {
    this.ttlMs = ttlMs;
    this.maxSessions = maxSessions;
    this.cleanupTimer = setInterval(() => {
      this.purgeExpired();
    }, Math.min(Math.max(ttlMs, 1000), 5 * 60 * 1000));
    this.cleanupTimer.unref();
  }

  public createSession(conceptCard: ConceptCard): {
    session: TutoringSession;
    ownershipToken: string;
  } {
    this.purgeExpired();
    if (this.sessions.size >= this.maxSessions) {
      throw new SessionCapacityError();
    }

    const now = Date.now();
    const id = crypto.randomUUID();
    const ownershipToken = crypto.randomBytes(32).toString('hex');

    const session: TutoringSession = {
      id,
      ownershipTokenHash: sha256Hex(ownershipToken),
      conceptCardId: conceptCard.id,
      status: 'READY',
      turnCount: 0,
      maxTurns: MAX_TURNS,
      hintsUsed: 0,
      maxHints: MAX_HINTS,
      clarificationsUsed: 0,
      maxClarifications: MAX_CLARIFICATIONS,
      understandingLevel: 'beginner',
      identifiedConcepts: [],
      misconceptions: [],
      lastProgressNote: 'Ready for your initial reasoning attempt.',
      solutionRevealed: false,
      messages: [
        {
          id: crypto.randomUUID(),
          role: 'tutor',
          kind: 'feedback',
          content: `Study the Concept Card for ${conceptCard.title}, then submit your reasoning for the practice problem. You have 3 turns and up to 2 progressive hints.`,
          turnNumber: 0,
          timestamp: new Date(now).toISOString(),
        },
      ],
      processedRequestIds: [],
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.ttlMs,
    };

    this.sessions.set(id, session);
    return { session, ownershipToken };
  }

  public getRawSession(sessionId: string): {
    session: TutoringSession | null;
    expired: boolean;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { session: null, expired: false };
    }
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(sessionId);
      this.locks.delete(sessionId);
      return { session: null, expired: true };
    }
    return { session, expired: false };
  }

  public verifyOwnership(session: TutoringSession, rawToken: string): boolean {
    if (!rawToken || rawToken.length < 16) return false;
    const candidateHash = sha256Hex(rawToken);
    return timingSafeHexEqual(session.ownershipTokenHash, candidateHash);
  }

  public saveSession(session: TutoringSession): void {
    session.expiresAt = Date.now() + this.ttlMs;
    this.sessions.set(session.id, session);
  }

  public deleteSession(sessionId: string): void {
    this.sessions.delete(sessionId);
    this.locks.delete(sessionId);
  }

  public hasProcessedRequest(session: TutoringSession, requestId?: string): boolean {
    if (!requestId) return false;
    return session.processedRequestIds.includes(requestId);
  }

  public appendProcessedRequest(session: TutoringSession, requestId?: string): TutoringSession {
    if (!requestId) return session;
    const nextIds = [...session.processedRequestIds, requestId].slice(-25);
    return { ...session, processedRequestIds: nextIds };
  }

  public async withSessionLock<T>(sessionId: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(sessionId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const queued = previous.then(() => current);
    this.locks.set(sessionId, queued);

    await previous;
    try {
      return await fn();
    } finally {
      release();
      if (this.locks.get(sessionId) === queued) {
        this.locks.delete(sessionId);
      }
    }
  }

  public purgeExpired(): number {
    const now = Date.now();
    let removed = 0;
    for (const [id, session] of this.sessions.entries()) {
      if (now > session.expiresAt) {
        this.sessions.delete(id);
        this.locks.delete(id);
        removed += 1;
      }
    }
    return removed;
  }

  public activeCount(): number {
    this.purgeExpired();
    return this.sessions.size;
  }

  public dispose(): void {
    clearInterval(this.cleanupTimer);
    this.sessions.clear();
    this.locks.clear();
  }
}

export function toPublicSessionView(
  session: TutoringSession,
  conceptCard: ConceptCard,
): PublicSessionView {
  const canExposeSolution =
    session.solutionRevealed || isTerminalStatus(session.status);

  return {
    id: session.id,
    conceptCardId: session.conceptCardId,
    status: session.status,
    turnCount: session.turnCount,
    maxTurns: session.maxTurns,
    turnsRemaining: Math.max(0, session.maxTurns - session.turnCount),
    hintsUsed: session.hintsUsed,
    maxHints: session.maxHints,
    hintsRemaining: Math.max(0, session.maxHints - session.hintsUsed),
    clarificationsUsed: session.clarificationsUsed,
    maxClarifications: session.maxClarifications,
    understandingLevel: session.understandingLevel,
    identifiedConcepts: session.identifiedConcepts,
    misconceptions: session.misconceptions,
    lastProgressNote: session.lastProgressNote,
    solutionRevealed: session.solutionRevealed,
    completeSolution: canExposeSolution ? conceptCard.completeSolution : null,
    messages: session.messages,
    expiresAt: new Date(session.expiresAt).toISOString(),
  };
}

export function buildSessionSummary(
  session: TutoringSession,
  conceptCard: ConceptCard,
): SessionSummary {
  const checkpointLabels = conceptCard.evaluationCheckpoints.map((cp) => cp.label);
  const normalizedIdentified = session.identifiedConcepts.map((c) => c.toLowerCase());

  const checkpointsDemonstrated: string[] = [];
  const checkpointsRemaining: string[] = [];

  for (const cp of conceptCard.evaluationCheckpoints) {
    const labelLower = cp.label.toLowerCase();
    const idLower = cp.id.toLowerCase();
    const matched = normalizedIdentified.some(
      (item) =>
        item === labelLower ||
        item === idLower ||
        item.includes(labelLower) ||
        labelLower.includes(item) ||
        (cp.id === 'sorted-precondition' && item.includes('sorted')) ||
        (cp.id === 'middle-selection' && (item.includes('middle') || item.includes('mid'))) ||
        (cp.id === 'range-reduction' &&
          (item.includes('halv') || item.includes('range') || item.includes('discard') || item.includes('mid + 1') || item.includes('mid - 1'))) ||
        (cp.id === 'termination-condition' &&
          (item.includes('terminat') || item.includes('stop') || item.includes('low <= high') || item.includes('low > high'))) ||
        (cp.id === 'logarithmic-rationale' &&
          (item.includes('log') || item.includes('o(log n)') || item.includes('why'))),
    );

    if (matched) {
      checkpointsDemonstrated.push(cp.label);
    } else {
      checkpointsRemaining.push(cp.label);
    }
  }

  const objectiveAchieved = session.status === 'COMPLETED' && !session.solutionRevealed;
  const achievementStatus: SessionSummary['achievementStatus'] = objectiveAchieved
    ? 'achieved'
    : checkpointsDemonstrated.length > 0
      ? 'partial'
      : 'not_yet_achieved';

  const latestTutorMsg = [...session.messages]
    .reverse()
    .find((m) => m.role === 'tutor' && m.kind === 'feedback');

  const reasoningFeedback = session.solutionRevealed
    ? 'You chose to reveal the worked solution directly. Review each checkpoint below, then try restarting to explain the trace in your own words.'
    : objectiveAchieved
      ? latestTutorMsg?.content ??
        'You demonstrated a clear understanding of binary search sortedness, midpoint selection, interval reduction, and termination.'
      : session.status === 'EXHAUSTED'
        ? `You completed all ${session.maxTurns} turns. ${latestTutorMsg?.content ?? 'Review the remaining checkpoints and worked solution below before trying another run.'}`
        : session.lastProgressNote;

  const canRevealSolution = session.solutionRevealed || isTerminalStatus(session.status);

  return {
    sessionId: session.id,
    conceptCardId: conceptCard.id,
    conceptTitle: conceptCard.title,
    learningObjective: conceptCard.learningObjective,
    status: session.status,
    objectiveAchieved,
    achievementStatus,
    solutionRevealed: session.solutionRevealed,
    turnsUsed: session.turnCount,
    maxTurns: session.maxTurns,
    hintsUsed: session.hintsUsed,
    maxHints: session.maxHints,
    understandingLevel: session.understandingLevel,
    conceptsUnderstood:
      checkpointsDemonstrated.length > 0 ? checkpointsDemonstrated : session.identifiedConcepts,
    checkpointsDemonstrated:
      objectiveAchieved && checkpointsDemonstrated.length === 0
        ? checkpointLabels
        : checkpointsDemonstrated,
    checkpointsRemaining: objectiveAchieved ? [] : checkpointsRemaining,
    misconceptionsIdentified: session.misconceptions,
    reasoningFeedback,
    completeSolution: canRevealSolution ? conceptCard.completeSolution : null,
    codingExtensionReference: canRevealSolution
      ? conceptCard.codingExtension.referenceImplementation
      : null,
    nextLearningRecommendation: conceptCard.nextLearningRecommendation,
  };
}
