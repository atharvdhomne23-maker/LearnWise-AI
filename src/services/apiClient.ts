import type {
  EvaluationScenario,
  OpenAskAction,
  PublicConceptCard,
  PublicSessionView,
  SessionSummary,
} from '../types/client';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface CustomConceptCardPayload {
  id: string;
  title: string;
  topic: string;
  difficulty: string;
  estimatedMinutes: number;
  learningObjective: string;
  whatItIs: string;
  whyRequired: string;
  rangeReduction: string;
  termination: string;
  timeComplexity: string;
  practicePrompt: string;
  questionFocus: string;
  checkpoints: Array<{ id: string; label: string; description: string }>;
  hint1Guidance: string;
  hint2Guidance: string;
  solutionAnswer: string;
  solutionExplanation: string;
  nextLearningRecommendation?: string;
}

export interface AdminStatusResponse {
  envConfigured: boolean;
  bootstrapRequired: boolean;
  authenticated: boolean;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError(
      res.status >= 500
        ? `AI request timed out or upstream gateway failed (HTTP ${res.status}). Please retry.`
        : `Server returned an unexpected response format (HTTP ${res.status}).`,
      res.status || 502,
      res.status >= 500 ? 'GATEWAY_ERROR' : 'PARSE_ERROR',
    );
  }

  if (!res.ok) {
    const errObj =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? (parsed as { error?: { message?: string; code?: string } }).error
        : undefined;
    throw new ApiError(
      errObj?.message || `Request failed with status ${res.status}`,
      res.status,
      errObj?.code || 'REQUEST_FAILED',
    );
  }

  return parsed as T;
}

export async function fetchHealth(): Promise<{
  status: string;
  aiConfigured: boolean;
  sessionStoreBackend?: 'memory' | 'redis';
}> {
  const res = await fetch('/api/v1/health');
  return parseJsonResponse(res);
}

export async function fetchConceptCards(): Promise<{ conceptCards: PublicConceptCard[] }> {
  const res = await fetch('/api/v1/concept-cards');
  return parseJsonResponse(res);
}

export async function fetchEvaluationScenarios(
  conceptCardId = 'binary-search-fundamentals',
): Promise<{ conceptCardId?: string; scenarios: EvaluationScenario[] }> {
  const res = await fetch(
    `/api/v1/evaluations/scenarios?conceptCardId=${encodeURIComponent(conceptCardId)}`,
  );
  return parseJsonResponse(res);
}

export async function createTutoringSession(conceptCardId = 'binary-search-fundamentals'): Promise<{
  session: PublicSessionView;
  sessionToken: string;
  conceptCard: PublicConceptCard;
}> {
  const res = await fetch('/api/v1/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conceptCardId }),
  });
  return parseJsonResponse(res);
}

export async function submitTutoringAttempt(
  sessionId: string,
  sessionToken: string,
  responseText: string,
): Promise<{ session: PublicSessionView; replayed: boolean }> {
  const requestId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : undefined;

  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/attempts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ response: responseText, requestId }),
  });
  return parseJsonResponse(res);
}

export async function submitClarificationQuestion(
  sessionId: string,
  sessionToken: string,
  question: string,
): Promise<{ session: PublicSessionView; replayed: boolean }> {
  const requestId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : undefined;

  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/clarification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ question, requestId }),
  });
  return parseJsonResponse(res);
}

export async function askOpenQuestion(
  sessionId: string,
  sessionToken: string,
  question: string,
  action: OpenAskAction = 'auto',
): Promise<{ session: PublicSessionView; replayed: boolean }> {
  const requestId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : undefined;

  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ question, action, requestId }),
  });
  return parseJsonResponse(res);
}

export async function revealSolution(
  sessionId: string,
  sessionToken: string,
): Promise<{ session: PublicSessionView; summary: SessionSummary }> {
  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/show-solution`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
  });
  return parseJsonResponse(res);
}

export async function restartTutoringSession(
  sessionId: string,
  sessionToken: string,
): Promise<{
  session: PublicSessionView;
  sessionToken: string;
  conceptCard: PublicConceptCard;
}> {
  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/restart`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
  });
  return parseJsonResponse(res);
}

export async function fetchSessionSummary(
  sessionId: string,
  sessionToken: string,
): Promise<{ summary: SessionSummary }> {
  const res = await fetch(`/api/v1/sessions/${encodeURIComponent(sessionId)}/summary`, {
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
  });
  return parseJsonResponse(res);
}

export async function fetchAdminStatus(adminToken?: string): Promise<AdminStatusResponse> {
  const res = await fetch('/api/v1/admin/status', {
    headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
  });
  return parseJsonResponse(res);
}

export async function bootstrapAdminPasscode(passcode: string): Promise<{ adminToken: string }> {
  const res = await fetch('/api/v1/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonResponse(res);
}

export async function loginAdminPasscode(passcode: string): Promise<{ adminToken: string }> {
  const res = await fetch('/api/v1/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonResponse(res);
}

export async function fetchAdminConceptCards(
  adminToken: string,
): Promise<{ conceptCards: Array<PublicConceptCard & { nextLearningRecommendation?: string }> }> {
  const res = await fetch('/api/v1/admin/concept-cards', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return parseJsonResponse(res);
}

export async function upsertAdminConceptCard(
  adminToken: string,
  payload: CustomConceptCardPayload,
): Promise<{ conceptCard: PublicConceptCard }> {
  const res = await fetch('/api/v1/admin/concept-cards', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function deleteAdminConceptCard(
  adminToken: string,
  cardId: string,
): Promise<{ deletedId: string }> {
  const res = await fetch(`/api/v1/admin/concept-cards/${encodeURIComponent(cardId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return parseJsonResponse(res);
}
