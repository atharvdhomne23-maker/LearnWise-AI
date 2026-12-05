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
