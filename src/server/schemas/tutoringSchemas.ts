import { z } from 'zod';

export const createSessionSchema = z.object({
  conceptCardId: z
    .string()
    .trim()
    .min(1, 'Concept card ID is required.')
    .max(80, 'Concept card ID is too long.')
    .default('binary-search-fundamentals'),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Invalid session identifier format.'),
});

export const attemptBodySchema = z.object({
  response: z
    .string()
    .trim()
    .min(3, 'Please write at least a brief explanation (minimum 3 characters).')
    .max(1500, 'Please keep your response under 1,500 characters.'),
  requestId: z.string().uuid().optional(),
});

export const clarificationBodySchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Please write a brief clarification question (minimum 3 characters).')
    .max(600, 'Please keep your clarification question under 600 characters.'),
  requestId: z.string().uuid().optional(),
});

export const aiEvaluationSchema = z.object({
  classification: z.enum([
    'correct',
    'partially_correct',
    'incorrect',
    'unclear',
    'off_topic',
  ]),
  understanding_level: z.enum(['beginner', 'developing', 'strong']),
  identified_concepts: z.array(z.string().trim().min(1).max(200)).max(10),
  misconceptions: z.array(z.string().trim().min(1).max(240)).max(10),
  feedback: z.string().trim().min(5).max(1200),
  socratic_question: z.string().trim().max(500),
  hint_suggestion: z.string().trim().max(500).nullable(),
  learning_progress: z.string().trim().min(3).max(400),
  recommended_action: z.enum(['respond', 'clarify', 'complete']),
});

export const aiClarificationSchema = z.object({
  answer: z.string().trim().min(5).max(900),
  follow_up_prompt: z.string().trim().max(400),
});

export const openAskBodySchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Please enter a coding problem, logic attempt, or question.')
    .max(4000, 'Please keep your question under 4,000 characters.'),
  action: z
    .enum(['auto', 'new_question', 'next_hint', 'unlock_answer'])
    .optional()
    .default('auto'),
  requestId: z.string().uuid().optional(),
});

export const aiOpenHintSchema = z.object({
  hint: z.string().trim().min(5).max(2000),
  guiding_question: z.string().trim().min(5).max(600),
  focus_concept: z.string().trim().min(2).max(160),
});

export const aiOpenAnswerSchema = z.object({
  answer: z.string().trim().min(2).max(8000),
  code: z.string().max(8000).nullable(),
  language: z.string().trim().max(60),
  complexity: z.string().trim().max(400),
});

export const adminPasscodeSchema = z.object({
  passcode: z
    .string()
    .trim()
    .min(6, 'Admin passcode must be at least 6 characters.')
    .max(120, 'Admin passcode is too long.'),
});

export const conceptCardUpsertSchema = z.object({
  id: z
    .string()
    .trim()
    .min(3)
    .max(64)
    .regex(/^[a-z0-9-]+$/, 'Card ID may only contain lowercase letters, numbers, and hyphens.'),
  title: z.string().trim().min(3).max(120),
  topic: z.string().trim().min(2).max(80),
  difficulty: z.string().trim().min(2).max(40).default('Foundational'),
  estimatedMinutes: z.number().int().min(3).max(60).default(10),
  learningObjective: z.string().trim().min(10).max(600),
  whatItIs: z.string().trim().min(10).max(500),
  whyRequired: z.string().trim().min(10).max(500),
  rangeReduction: z.string().trim().min(10).max(500),
  termination: z.string().trim().min(10).max(500),
  timeComplexity: z.string().trim().min(3).max(300),
  practicePrompt: z.string().trim().min(15).max(800),
  questionFocus: z.string().trim().min(5).max(300),
  checkpoints: z
    .array(
      z.object({
        id: z.string().trim().min(2).max(48),
        label: z.string().trim().min(2).max(80),
        description: z.string().trim().min(5).max(240),
      }),
    )
    .min(2)
    .max(5),
  hint1Guidance: z.string().trim().min(10).max(400),
  hint2Guidance: z.string().trim().min(10).max(400),
  solutionAnswer: z.string().trim().min(3).max(300),
  solutionExplanation: z.string().trim().min(10).max(800),
  nextLearningRecommendation: z.string().trim().min(5).max(400).optional(),
});
