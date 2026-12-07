import crypto from 'node:crypto';
import type { ServerConfig } from '../config/env.ts';
import {
  isTerminalStatus,
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
} from '../tutoring/stateMachine.ts';
import type {
  ConceptCard,
  PublicSessionView,
  SessionSummary,
  TutoringSession,
} from '../types/tutoring.ts';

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

export interface MinimalRedisClient {
  isOpen?: boolean;
  connect?: () => Promise<unknown>;
  quit?: () => Promise<unknown>;
  get: (key: string) => Promise<string | null>;
  set: (
    key: string,
    value: string,
    options?: { PX?: number; NX?: boolean },
  ) => Promise<string | null>;
  del: (key: string | string[]) => Promise<number>;
  keys?: (pattern: string) => Promise<string[]>;
  eval?: (script: string, options: { keys: string[]; arguments: string[] }) => Promise<unknown>;
}

export interface SessionStoreContract {
  readonly backendName: 'memory' | 'redis';
  createSession(conceptCard: ConceptCard): Promise<{
    session: TutoringSession;
    ownershipToken: string;
  }>;
  getRawSession(sessionId: string): Promise<{
    session: TutoringSession | null;
    expired: boolean;
  }>;
  verifyOwnership(session: TutoringSession, rawToken: string): boolean;
  saveSession(session: TutoringSession): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  hasProcessedRequest(session: TutoringSession, requestId?: string): boolean;
  appendProcessedRequest(session: TutoringSession, requestId?: string): TutoringSession;
  withSessionLock<T>(sessionId: string, fn: () => Promise<T>): Promise<T>;
  activeCount(): Promise<number>;
  dispose(): Promise<void> | void;
}

function buildInitialSession(conceptCard: ConceptCard, ttlMs: number): {
  session: TutoringSession;
  ownershipToken: string;
} {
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
    openQuestionState: null,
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
    expiresAt: now + ttlMs,
  };

  return { session, ownershipToken };
}

function verifyOwnershipHelper(session: TutoringSession, rawToken: string): boolean {
  if (!rawToken || rawToken.length < 16) return false;
  const candidateHash = sha256Hex(rawToken);
  return timingSafeHexEqual(session.ownershipTokenHash, candidateHash);
}

function hasProcessedRequestHelper(session: TutoringSession, requestId?: string): boolean {
  if (!requestId) return false;
  return session.processedRequestIds.includes(requestId);
}

function appendProcessedRequestHelper(
  session: TutoringSession,
  requestId?: string,
): TutoringSession {
  if (!requestId) return session;
  const nextIds = [...session.processedRequestIds, requestId].slice(-25);
  return { ...session, processedRequestIds: nextIds };
}

export class SessionStore implements SessionStoreContract {
  public readonly backendName = 'memory' as const;
  private readonly sessions = new Map<string, TutoringSession>();
  private readonly knownExpiredIds = new Map<string, number>();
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

  public async createSession(conceptCard: ConceptCard): Promise<{
    session: TutoringSession;
    ownershipToken: string;
  }> {
    this.purgeExpired();
    if (this.sessions.size >= this.maxSessions) {
      throw new SessionCapacityError();
    }

    const created = buildInitialSession(conceptCard, this.ttlMs);
    this.sessions.set(created.session.id, created.session);
    return created;
  }

  public async getRawSession(sessionId: string): Promise<{
    session: TutoringSession | null;
    expired: boolean;
  }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      const expiredAt = this.knownExpiredIds.get(sessionId);
      if (expiredAt !== undefined) {
        return { session: null, expired: true };
      }
      return { session: null, expired: false };
    }
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(sessionId);
      this.locks.delete(sessionId);
      this.knownExpiredIds.set(sessionId, Date.now());
      return { session: null, expired: true };
    }
    return { session, expired: false };
  }

  public verifyOwnership(session: TutoringSession, rawToken: string): boolean {
    return verifyOwnershipHelper(session, rawToken);
  }

  public async saveSession(session: TutoringSession): Promise<void> {
    session.expiresAt = Date.now() + this.ttlMs;
    this.sessions.set(session.id, session);
  }

  public async deleteSession(sessionId: string): Promise<void> {
    this.sessions.delete(sessionId);
    this.locks.delete(sessionId);
    this.knownExpiredIds.delete(sessionId);
  }

  public hasProcessedRequest(session: TutoringSession, requestId?: string): boolean {
    return hasProcessedRequestHelper(session, requestId);
  }

  public appendProcessedRequest(session: TutoringSession, requestId?: string): TutoringSession {
    return appendProcessedRequestHelper(session, requestId);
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
        this.knownExpiredIds.set(id, now);
        removed += 1;
      }
    }
    // Keep tombstone history bounded
    if (this.knownExpiredIds.size > 500) {
      for (const [id, ts] of this.knownExpiredIds.entries()) {
        if (now - ts > Math.max(this.ttlMs, 60_000)) {
          this.knownExpiredIds.delete(id);
        }
      }
    }
    return removed;
  }

  public async activeCount(): Promise<number> {
    this.purgeExpired();
    return this.sessions.size;
  }

  public dispose(): void {
    clearInterval(this.cleanupTimer);
    this.sessions.clear();
    this.knownExpiredIds.clear();
    this.locks.clear();
  }
}

export class RedisSessionStore implements SessionStoreContract {
  public readonly backendName = 'redis' as const;
  private readonly client: MinimalRedisClient;
  private readonly ttlMs: number;
  private readonly keyPrefix: string;
  private readonly localLocks = new Map<string, Promise<void>>();

  constructor(client: MinimalRedisClient, ttlMs = 30 * 60 * 1000, keyPrefix = 'learnwise:') {
    this.client = client;
    this.ttlMs = ttlMs;
    this.keyPrefix = keyPrefix;
  }

  private sessionKey(sessionId: string): string {
    return `${this.keyPrefix}session:${sessionId}`;
  }

  private lockKey(sessionId: string): string {
    return `${this.keyPrefix}lock:${sessionId}`;
  }

  private async ensureConnected(): Promise<void> {
    if (this.client.connect && this.client.isOpen === false) {
      await this.client.connect();
    }
  }

  public async createSession(conceptCard: ConceptCard): Promise<{
    session: TutoringSession;
    ownershipToken: string;
  }> {
    await this.ensureConnected();
    const created = buildInitialSession(conceptCard, this.ttlMs);
    await this.client.set(
      this.sessionKey(created.session.id),
      JSON.stringify(created.session),
      { PX: this.ttlMs },
    );
    return created;
  }

  public async getRawSession(sessionId: string): Promise<{
    session: TutoringSession | null;
    expired: boolean;
  }> {
    await this.ensureConnected();
    const raw = await this.client.get(this.sessionKey(sessionId));
    if (!raw) {
      return { session: null, expired: false };
    }
    let session: TutoringSession;
    try {
      session = JSON.parse(raw) as TutoringSession;
    } catch {
      await this.client.del(this.sessionKey(sessionId));
      return { session: null, expired: false };
    }
    if (Date.now() > session.expiresAt) {
      await this.client.del(this.sessionKey(sessionId));
      return { session: null, expired: true };
    }
    return { session, expired: false };
  }

  public verifyOwnership(session: TutoringSession, rawToken: string): boolean {
    return verifyOwnershipHelper(session, rawToken);
  }

  public async saveSession(session: TutoringSession): Promise<void> {
    await this.ensureConnected();
    session.expiresAt = Date.now() + this.ttlMs;
    await this.client.set(this.sessionKey(session.id), JSON.stringify(session), {
      PX: this.ttlMs,
    });
  }

  public async deleteSession(sessionId: string): Promise<void> {
    await this.ensureConnected();
    await this.client.del(this.sessionKey(sessionId));
  }

  public hasProcessedRequest(session: TutoringSession, requestId?: string): boolean {
    return hasProcessedRequestHelper(session, requestId);
  }

  public appendProcessedRequest(session: TutoringSession, requestId?: string): TutoringSession {
    return appendProcessedRequestHelper(session, requestId);
  }

  public async withSessionLock<T>(sessionId: string, fn: () => Promise<T>): Promise<T> {
    await this.ensureConnected();
    // Serialize in-process callers first
    const previous = this.localLocks.get(sessionId) ?? Promise.resolve();
    let releaseLocal!: () => void;
    const current = new Promise<void>((resolve) => {
      releaseLocal = resolve;
    });
    const queued = previous.then(() => current);
    this.localLocks.set(sessionId, queued);

    await previous;
    const lockToken = crypto.randomUUID();
    const redisLockKey = this.lockKey(sessionId);

    try {
      const deadline = Date.now() + 48_000;
      let acquired = false;
      while (Date.now() < deadline) {
        const res = await this.client.set(redisLockKey, lockToken, {
          PX: 50_000,
          NX: true,
        });
        if (res === 'OK') {
          acquired = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 25));
      }

      if (!acquired) {
        throw new Error('Could not acquire distributed session lock in time.');
      }

      return await fn();
    } finally {
      try {
        if (this.client.eval) {
          await this.client.eval(
            'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end',
            { keys: [redisLockKey], arguments: [lockToken] },
          );
        } else {
          const currentVal = await this.client.get(redisLockKey);
          if (currentVal === lockToken) {
            await this.client.del(redisLockKey);
          }
        }
      } catch {
        // Lock expires via PX TTL if release fails
      }
      releaseLocal();
      if (this.localLocks.get(sessionId) === queued) {
        this.localLocks.delete(sessionId);
      }
    }
  }

  public async activeCount(): Promise<number> {
    await this.ensureConnected();
    if (!this.client.keys) return 0;
    const keys = await this.client.keys(`${this.keyPrefix}session:*`);
    return keys.length;
  }

  public async dispose(): Promise<void> {
    this.localLocks.clear();
    if (this.client.quit && this.client.isOpen) {
      await this.client.quit();
    }
  }
}

export async function createConfiguredSessionStore(
  config: ServerConfig,
): Promise<SessionStoreContract> {
  if (config.redisUrl && (config.redisUrl.startsWith('redis://') || config.redisUrl.startsWith('rediss://'))) {
    const { createClient } = await import('redis');
    const client = createClient({ url: config.redisUrl });
    client.on('error', (err) => {
      console.error('[RedisSessionStore] Client error:', err instanceof Error ? err.message : String(err));
    });
    await client.connect();
    return new RedisSessionStore(client as unknown as MinimalRedisClient, config.sessionTtlMs);
  }
  return new SessionStore(config.sessionTtlMs);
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
    openQuestionState: session.openQuestionState ?? null,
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
    const labelTokens = labelLower.split(/[^a-z0-9]+/).filter((t) => t.length >= 4);

    const matched = normalizedIdentified.some((item) => {
      if (
        item === labelLower ||
        item === idLower ||
        item.includes(labelLower) ||
        labelLower.includes(item)
      ) {
        return true;
      }
      if (
        (cp.id === 'sorted-precondition' && item.includes('sorted')) ||
        (cp.id === 'middle-selection' && (item.includes('middle') || item.includes('mid'))) ||
        (cp.id === 'range-reduction' &&
          (item.includes('halv') ||
            item.includes('range') ||
            item.includes('discard') ||
            item.includes('mid + 1') ||
            item.includes('mid - 1'))) ||
        (cp.id === 'termination-condition' &&
          (item.includes('terminat') ||
            item.includes('stop') ||
            item.includes('low <= high') ||
            item.includes('low > high'))) ||
        (cp.id === 'logarithmic-rationale' &&
          (item.includes('log') || item.includes('o(log n)') || item.includes('why')))
      ) {
        return true;
      }
      if (labelTokens.length > 0) {
        const tokenMatches = labelTokens.filter((tok) => item.includes(tok)).length;
        return tokenMatches >= Math.min(2, labelTokens.length);
      }
      return false;
    });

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
        `You demonstrated a clear understanding of ${conceptCard.title} across its core checkpoints.`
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
