import type {
  EvaluationScenario,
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

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError('Server returned an unexpected response format.', res.status, 'PARSE_ERROR');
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
}> {
  const res = await fetch('/api/v1/health');
  return parseJsonResponse(res);
}

export async function fetchConceptCards(): Promise<{ conceptCards: PublicConceptCard[] }> {
  const res = await fetch('/api/v1/concept-cards');
  return parseJsonResponse(res);
}

export async function fetchEvaluationScenarios(): Promise<{ scenarios: EvaluationScenario[] }> {
  const res = await fetch('/api/v1/evaluations/scenarios');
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
