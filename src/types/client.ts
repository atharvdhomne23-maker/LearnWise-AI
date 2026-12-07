export type SessionStatus =
  | 'READY'
  | 'ACTIVE'
  | 'WAITING_FOR_CLARIFICATION'
  | 'COMPLETED'
  | 'SOLUTION_REVEALED'
  | 'EXHAUSTED';

export type ResponseClassification =
  | 'correct'
  | 'partially_correct'
  | 'incorrect'
  | 'unclear'
  | 'off_topic';

export type UnderstandingLevel = 'beginner' | 'developing' | 'strong';

export interface EvaluationCheckpoint {
  id: string;
  label: string;
  description: string;
}

export interface ConceptCardNotes {
  whatItIs: string;
  howItWorks: string[];
  whySortedRequired: string;
  middleSelection: string;
  rangeReduction: string;
  termination: string;
  importantPoints: string[];
  commonMisconceptions: string[];
  timeComplexity: string;
}

export interface PracticeProblem {
  prompt: string;
  arraySample: number[];
  targetValue: number;
  questionFocus: string;
}

export interface PublicConceptCard {
  id: string;
  title: string;
  topic: string;
  difficulty: string;
  estimatedMinutes: number;
  learningObjective: string;
  learningNotes: ConceptCardNotes;
  practiceProblem: PracticeProblem;
  evaluationCheckpoints: EvaluationCheckpoint[];
  codingExtension: {
    title: string;
    prompt: string;
    starterSnippet: string;
    keyInvariantNotes: string[];
  };
  isBuiltIn?: boolean;
}

export interface CompleteSolution {
  answer: string;
  stepByStepTrace: string[];
  reasoningExplanation: string;
  complexityNote: string;
}

export type OpenAskAction = 'auto' | 'new_question' | 'next_hint' | 'unlock_answer';

export interface OpenQuestionState {
  problemPrompt: string;
  hintsDelivered: 0 | 1 | 2;
  maxHints: 2;
  answerUnlocked: boolean;
}

export interface ConversationEntry {
  id: string;
  role: 'learner' | 'tutor' | 'system';
  kind:
    | 'attempt'
    | 'clarification_request'
    | 'feedback'
    | 'clarification'
    | 'solution'
    | 'summary'
    | 'open_question'
    | 'open_hint'
    | 'direct_answer';
  content: string;
  turnNumber: number;
  timestamp: string;
  openHintMeta?: {
    hintNumber: 1 | 2;
    totalHints: 2;
    guidingQuestion: string;
    focusConcept: string;
  } | null;
  codeAnswer?: {
    language: string;
    code: string;
    complexity: string;
  } | null;
  evaluation?: {
    classification: ResponseClassification;
    understandingLevel: UnderstandingLevel;
    identifiedConcepts: string[];
    misconceptions: string[];
    socraticQuestion: string;
    hintDelivered: string | null;
    hintNumber: 1 | 2 | null;
    learningProgress: string;
  };
}

export interface PublicSessionView {
  id: string;
  conceptCardId: string;
  status: SessionStatus;
  turnCount: number;
  maxTurns: number;
  turnsRemaining: number;
  hintsUsed: number;
  maxHints: number;
  hintsRemaining: number;
  clarificationsUsed: number;
  maxClarifications: number;
  understandingLevel: UnderstandingLevel;
  identifiedConcepts: string[];
  misconceptions: string[];
  lastProgressNote: string;
  solutionRevealed: boolean;
  openQuestionState?: OpenQuestionState | null;
  completeSolution: CompleteSolution | null;
  messages: ConversationEntry[];
  expiresAt: string;
}

export interface SessionSummary {
  sessionId: string;
  conceptCardId: string;
  conceptTitle: string;
  learningObjective: string;
  status: SessionStatus;
  objectiveAchieved: boolean;
  achievementStatus: 'achieved' | 'partial' | 'not_yet_achieved';
  solutionRevealed: boolean;
  turnsUsed: number;
  maxTurns: number;
  hintsUsed: number;
  maxHints: number;
  understandingLevel: UnderstandingLevel;
  conceptsUnderstood: string[];
  checkpointsDemonstrated: string[];
  checkpointsRemaining: string[];
  misconceptionsIdentified: string[];
  reasoningFeedback: string;
  completeSolution: CompleteSolution | null;
  codingExtensionReference: string | null;
  nextLearningRecommendation: string;
}

export interface EvaluationScenario {
  id: string;
  title: string;
  description: string;
  expectedOutcome: string;
  actionType: 'attempts' | 'show-solution';
  turns: string[];
}

export interface SessionHistoryEntry {
  sessionId: string;
  conceptCardId: string;
  conceptTitle: string;
  topic: string;
  source: 'study-hub' | 'learning-os' | 'scenario-lab';
  status: SessionStatus;
  turnsUsed: number;
  maxTurns: number;
  hintsUsed: number;
  maxHints: number;
  clarificationsUsed: number;
  understandingLevel: UnderstandingLevel;
  checkpointsDemonstrated: string[];
  totalCheckpoints: number;
  solutionRevealed: boolean;
  updatedAt: string;
  summarySnapshot?: SessionSummary;
}
