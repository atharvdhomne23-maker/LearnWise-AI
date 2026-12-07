import type {
  AiEvaluationOutput,
  ConceptCard,
  ConversationEntry,
  OpenQuestionHintOutput,
  OpenQuestionOutput,
  SessionStatus,
  TutoringSession,
} from '../types/tutoring.ts';
import crypto from 'node:crypto';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 2;

export class TutoringRuleError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'TutoringRuleError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isTerminalStatus(status: SessionStatus): boolean {
  return status === 'COMPLETED' || status === 'SOLUTION_REVEALED' || status === 'EXHAUSTED';
}

export function assertCanSubmitAttempt(session: TutoringSession): void {
  if (session.solutionRevealed || session.status === 'SOLUTION_REVEALED') {
    throw new TutoringRuleError(
      'This tutoring run has ended because the solution was revealed. Restart the activity to begin a new run.',
      409,
      'SESSION_SOLUTION_REVEALED',
    );
  }
  if (session.status === 'COMPLETED') {
    throw new TutoringRuleError(
      'This tutoring run is already completed. View your understanding summary or restart for a fresh attempt.',
      409,
      'SESSION_COMPLETED',
    );
  }
  if (session.status === 'EXHAUSTED' || session.turnCount >= session.maxTurns) {
    throw new TutoringRuleError(
      'Maximum of 3 learner turns reached for this run. View your summary or restart the activity.',
      409,
      'TURN_LIMIT_REACHED',
    );
  }
}

export function assertCanRequestClarification(session: TutoringSession): void {
  if (isTerminalStatus(session.status)) {
    throw new TutoringRuleError(
      'Clarification is unavailable after a tutoring run has ended. Restart the activity to start a new run.',
      409,
      'SESSION_TERMINATED',
    );
  }
  if (session.clarificationsUsed >= session.maxClarifications) {
    throw new TutoringRuleError(
      'Clarification limit reached for this run. Please submit your reasoning attempt directly.',
      409,
      'CLARIFICATION_LIMIT_REACHED',
    );
  }
}

export function assertCanShowSolution(session: TutoringSession): void {
  if (session.status === 'SOLUTION_REVEALED' && session.solutionRevealed) {
    throw new TutoringRuleError(
      'The solution has already been revealed for this run.',
      409,
      'SOLUTION_ALREADY_REVEALED',
    );
  }
  if (session.status === 'COMPLETED' || session.status === 'EXHAUSTED') {
    throw new TutoringRuleError(
      'This tutoring run has already ended. Open the summary to review the complete explanation.',
      409,
      'SESSION_ALREADY_ENDED',
    );
  }
}

function mergeUnique(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map((s) => s.trim().toLowerCase()));
  const result = [...existing];
  for (const item of incoming) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function applyAttemptTransition(
  session: TutoringSession,
  conceptCard: ConceptCard,
  learnerResponse: string,
  aiEval: AiEvaluationOutput,
): TutoringSession {
  assertCanSubmitAttempt(session);

  const now = new Date().toISOString();
  const isClarificationBranch =
    aiEval.classification === 'unclear' &&
    session.clarificationsUsed < session.maxClarifications &&
    session.status !== 'WAITING_FOR_CLARIFICATION';

  const nextTurnCount = isClarificationBranch ? session.turnCount : session.turnCount + 1;
  const nextClarificationsUsed = isClarificationBranch
    ? session.clarificationsUsed + 1
    : session.clarificationsUsed;

  const learnerEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'learner',
    kind: isClarificationBranch ? 'clarification_request' : 'attempt',
    content: learnerResponse,
    turnNumber: nextTurnCount,
    timestamp: now,
  };

  let nextStatus: SessionStatus;
  let hintDelivered: string | null = null;
  let hintNumber: 1 | 2 | null = null;
  let nextHintsUsed = session.hintsUsed;

  if (isClarificationBranch) {
    nextStatus = 'WAITING_FOR_CLARIFICATION';
  } else if (aiEval.classification === 'correct') {
    nextStatus = 'COMPLETED';
  } else if (nextTurnCount >= session.maxTurns) {
    nextStatus = 'EXHAUSTED';
  } else {
    nextStatus = 'ACTIVE';
  }

  // Strictly enforce max 2 hints on the server, never allowing hints on off-topic, correct, clarification, or final exhausted turn
  const shouldDeliverHint =
    !isClarificationBranch &&
    nextStatus === 'ACTIVE' &&
    (aiEval.classification === 'partially_correct' || aiEval.classification === 'incorrect') &&
    nextHintsUsed < session.maxHints &&
    (aiEval.hint_suggestion !== null || aiEval.classification === 'incorrect' || nextTurnCount === 2);

  if (shouldDeliverHint) {
    if (nextHintsUsed === 0) {
      hintNumber = 1;
      hintDelivered =
        aiEval.hint_suggestion && aiEval.hint_suggestion.trim().length > 10
          ? aiEval.hint_suggestion.trim()
          : conceptCard.hintPlan.hint1.guidance;
      nextHintsUsed = 1;
    } else if (nextHintsUsed === 1) {
      hintNumber = 2;
      hintDelivered =
        aiEval.hint_suggestion && aiEval.hint_suggestion.trim().length > 10
          ? aiEval.hint_suggestion.trim()
          : conceptCard.hintPlan.hint2.guidance;
      nextHintsUsed = 2;
    }
  }

  const sanitizedSocraticQuestion =
    nextStatus === 'COMPLETED' || nextStatus === 'EXHAUSTED'
      ? ''
      : aiEval.socratic_question.trim() ||
        `What precondition or update rule explains the next step for ${conceptCard.title}?`;

  const tutorFeedbackParts = [aiEval.feedback.trim()];
  if (sanitizedSocraticQuestion) {
    tutorFeedbackParts.push(sanitizedSocraticQuestion);
  }

  const tutorEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'tutor',
    kind: isClarificationBranch ? 'clarification' : 'feedback',
    content: tutorFeedbackParts.filter(Boolean).join('\n\n'),
    turnNumber: nextTurnCount,
    timestamp: now,
    evaluation: {
      classification: aiEval.classification,
      understandingLevel: aiEval.understanding_level,
      identifiedConcepts: aiEval.identified_concepts,
      misconceptions: aiEval.misconceptions,
      socraticQuestion: sanitizedSocraticQuestion,
      hintDelivered,
      hintNumber,
      learningProgress: aiEval.learning_progress,
    },
  };

  // Only credit identified concepts if response is not off-topic
  const updatedIdentified =
    aiEval.classification === 'off_topic'
      ? session.identifiedConcepts
      : mergeUnique(session.identifiedConcepts, aiEval.identified_concepts);

  const updatedMisconceptions = mergeUnique(session.misconceptions, aiEval.misconceptions);

  return {
    ...session,
    status: nextStatus,
    turnCount: nextTurnCount,
    hintsUsed: nextHintsUsed,
    clarificationsUsed: nextClarificationsUsed,
    understandingLevel:
      aiEval.classification === 'off_topic' ? session.understandingLevel : aiEval.understanding_level,
    identifiedConcepts: updatedIdentified,
    misconceptions: updatedMisconceptions,
    lastProgressNote: aiEval.learning_progress,
    messages: [...session.messages, learnerEntry, tutorEntry],
    updatedAt: Date.now(),
  };
}

export function applyClarificationTransition(
  session: TutoringSession,
  question: string,
  clarificationAnswer: string,
): TutoringSession {
  assertCanRequestClarification(session);

  const now = new Date().toISOString();
  const learnerEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'learner',
    kind: 'clarification_request',
    content: question,
    turnNumber: session.turnCount,
    timestamp: now,
  };

  const tutorEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'tutor',
    kind: 'clarification',
    content: clarificationAnswer,
    turnNumber: session.turnCount,
    timestamp: now,
  };

  return {
    ...session,
    status: session.turnCount === 0 ? 'READY' : 'ACTIVE',
    clarificationsUsed: session.clarificationsUsed + 1,
    messages: [...session.messages, learnerEntry, tutorEntry],
    updatedAt: Date.now(),
  };
}

export function applyShowSolutionTransition(
  session: TutoringSession,
  conceptCard: ConceptCard,
): TutoringSession {
  assertCanShowSolution(session);

  const now = new Date().toISOString();
  const solutionEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'tutor',
    kind: 'solution',
    content: `${conceptCard.completeSolution.answer}\n\n${conceptCard.completeSolution.reasoningExplanation}`,
    turnNumber: session.turnCount,
    timestamp: now,
  };

  return {
    ...session,
    status: 'SOLUTION_REVEALED',
    solutionRevealed: true,
    lastProgressNote: 'Complete solution revealed by learner request; tutoring run ended.',
    messages: [...session.messages, solutionEntry],
    updatedAt: Date.now(),
  };
}

export type OpenAskAction = 'auto' | 'new_question' | 'next_hint' | 'unlock_answer';

export function resolveOpenQuestionStage(
  session: TutoringSession,
  question: string,
  action: OpenAskAction = 'auto',
):
  | { stage: 'hint'; hintNumber: 1 | 2; problemPrompt: string; learnerNote: string | null }
  | { stage: 'answer'; problemPrompt: string; learnerNote: string | null } {
  const current = session.openQuestionState ?? null;

  if (!current || action === 'new_question' || (action === 'auto' && current.answerUnlocked)) {
    return {
      stage: 'hint',
      hintNumber: 1,
      problemPrompt: question,
      learnerNote: null,
    };
  }

  if (current.hintsDelivered < 2) {
    const nextHintNum: 1 | 2 = current.hintsDelivered === 0 ? 1 : 2;
    return {
      stage: 'hint',
      hintNumber: nextHintNum,
      problemPrompt: current.problemPrompt,
      learnerNote: question,
    };
  }

  return {
    stage: 'answer',
    problemPrompt: current.problemPrompt,
    learnerNote: question,
  };
}

function sanitizeHintNoFullCode(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, '[Build the code step-by-step using this logic hint!]')
    .trim();
}

export function applyOpenHintTransition(
  session: TutoringSession,
  problemPrompt: string,
  hintNumber: 1 | 2,
  userDisplayInput: string,
  output: OpenQuestionHintOutput,
): TutoringSession {
  const now = new Date().toISOString();
  const learnerEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'learner',
    kind: 'open_question',
    content: userDisplayInput,
    turnNumber: session.turnCount,
    timestamp: now,
  };

  const cleanHint = sanitizeHintNoFullCode(output.hint);
  const cleanGuiding = sanitizeHintNoFullCode(output.guiding_question);

  const tutorEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'tutor',
    kind: 'open_hint',
    content: cleanHint,
    turnNumber: session.turnCount,
    timestamp: now,
    openHintMeta: {
      hintNumber,
      totalHints: 2,
      guidingQuestion: cleanGuiding,
      focusConcept: output.focus_concept.trim() || 'Logic Building',
    },
    codeAnswer: null,
  };

  return {
    ...session,
    openQuestionState: {
      problemPrompt,
      hintsDelivered: hintNumber,
      maxHints: 2,
      answerUnlocked: false,
    },
    messages: [...session.messages, learnerEntry, tutorEntry],
    updatedAt: Date.now(),
  };
}

export function applyOpenQuestionTransition(
  session: TutoringSession,
  problemPrompt: string,
  userDisplayInput: string,
  output: OpenQuestionOutput,
): TutoringSession {
  if (!session.openQuestionState || session.openQuestionState.hintsDelivered < 2) {
    throw new TutoringRuleError(
      'You must receive both logic-building hints (Hint 1 and Hint 2) before unlocking the final answer.',
      409,
      'HINTS_REQUIRED_BEFORE_ANSWER',
    );
  }

  const now = new Date().toISOString();
  const learnerEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'learner',
    kind: 'open_question',
    content: userDisplayInput,
    turnNumber: session.turnCount,
    timestamp: now,
  };

  const cleanCode = output.code && output.code.trim() ? output.code.trim() : null;
  const tutorEntry: ConversationEntry = {
    id: crypto.randomUUID(),
    role: 'tutor',
    kind: 'direct_answer',
    content: output.answer.trim(),
    turnNumber: session.turnCount,
    timestamp: now,
    codeAnswer: cleanCode
      ? {
          language: output.language || 'code',
          code: cleanCode,
          complexity: output.complexity || '',
        }
      : output.complexity
        ? {
            language: output.language || 'text',
            code: '',
            complexity: output.complexity,
          }
        : null,
  };

  return {
    ...session,
    openQuestionState: {
      problemPrompt,
      hintsDelivered: 2,
      maxHints: 2,
      answerUnlocked: true,
    },
    messages: [...session.messages, learnerEntry, tutorEntry],
    updatedAt: Date.now(),
  };
}
