import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getServerConfig } from '../config/env.ts';
import {
  buildAttemptEvaluationPrompt,
  buildClarificationPrompt,
  buildOpenHintPrompt,
  buildOpenQuestionPrompt,
  OPEN_CODING_HINT_SYSTEM_PROMPT,
  OPEN_CODING_QA_SYSTEM_PROMPT,
  SOCRATIC_SYSTEM_PROMPT,
} from '../prompts/socraticPrompt.ts';
import {
  aiClarificationSchema,
  aiEvaluationSchema,
  aiOpenAnswerSchema,
  aiOpenHintSchema,
} from '../schemas/tutoringSchemas.ts';
import type {
  AiEvaluationOutput,
  ConceptCard,
  OpenQuestionHintOutput,
  OpenQuestionOutput,
  TutoringSession,
} from '../types/tutoring.ts';

export class AiUpstreamError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'AiUpstreamError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ClarificationOutput {
  answer: string;
  follow_up_prompt: string;
}

export interface TutoringAiEvaluator {
  evaluateAttempt(
    conceptCard: ConceptCard,
    session: TutoringSession,
    learnerResponse: string,
  ): Promise<AiEvaluationOutput>;
  answerClarification(
    conceptCard: ConceptCard,
    question: string,
  ): Promise<ClarificationOutput>;
  answerOpenQuestionHint(
    conceptCard: ConceptCard,
    session: TutoringSession,
    problemPrompt: string,
    hintNumber: 1 | 2,
    learnerNote: string | null,
  ): Promise<OpenQuestionHintOutput>;
  answerOpenQuestion(
    conceptCard: ConceptCard,
    session: TutoringSession,
    problemPrompt: string,
    learnerNote?: string | null,
  ): Promise<OpenQuestionOutput>;
}

function getUpstreamErrorDetails(error: unknown): { status: number; message: string } {
  if (error instanceof AiUpstreamError) {
    return { status: error.statusCode, message: error.message };
  }
  if (typeof error === 'object' && error !== null) {
    const errObj = error as { status?: unknown; code?: unknown; message?: unknown };
    const status =
      typeof errObj.status === 'number'
        ? errObj.status
        : typeof errObj.code === 'number'
          ? errObj.code
          : 502;
    const message = typeof errObj.message === 'string' ? errObj.message : 'Unknown upstream AI error';
    return { status, message };
  }
  return { status: 502, message: 'Unknown upstream AI error' };
}

function isTransientUpstreamError(error: unknown): boolean {
  if (error instanceof AiUpstreamError) {
    return error.code === 'AI_TIMEOUT' || error.statusCode >= 500 || error.statusCode === 429;
  }
  const { status } = getUpstreamErrorDetails(error);
  return status >= 500 || status === 408 || status === 429;
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return trimmed;
}

function buildSafeFallbackEvaluation(
  conceptCard: ConceptCard,
  session: TutoringSession,
): AiEvaluationOutput {
  const isFinal = session.turnCount + 1 >= session.maxTurns;
  return {
    classification: 'partially_correct',
    understanding_level: session.identifiedConcepts.length > 0 ? 'developing' : 'beginner',
    identified_concepts: [],
    misconceptions: [],
    feedback: `Let us focus closely on the core mechanism of ${conceptCard.title.split(':')[0]}: ${conceptCard.learningNotes.whySortedRequired}`,
    socratic_question: isFinal ? '' : conceptCard.practiceProblem.questionFocus,
    hint_suggestion: null,
    learning_progress: 'Session preserved safely after a formatting fallback.',
    recommended_action: isFinal ? 'complete' : 'respond',
  };
}

function buildSafeClarificationFallback(conceptCard: ConceptCard): ClarificationOutput {
  return {
    answer: `${conceptCard.learningNotes.whatItIs} ${conceptCard.learningNotes.rangeReduction}`,
    follow_up_prompt: `How would you apply that rule to ${conceptCard.title.split(':')[0]} in the practice problem?`,
  };
}

function buildSafeOpenHintFallback(
  hintNumber: 1 | 2,
  problemPrompt: string,
): OpenQuestionHintOutput {
  if (hintNumber === 1) {
    return {
      hint: `Hint 1 (Pattern & Intuition): Start by identifying the input structure, constraints, and brute-force baseline for "${problemPrompt.slice(0, 90)}", then ask what repeated work or invariant lets you skip unnecessary checks.`,
      guiding_question:
        'Which data structure or core invariant fits this problem best, and why?',
      focus_concept: 'Problem Pattern & Invariant',
    };
  }
  return {
    hint: `Hint 2 (Algorithm & Edge Cases): Break the problem into initialization, loop/transition update rules, and boundary or termination conditions (such as empty input, duplicates, or off-by-one bounds) before writing code.`,
    guiding_question:
      'What state variables do you update each step, and when does your algorithm stop?',
    focus_concept: 'Step Transition & Boundaries',
  };
}

function buildSafeOpenQuestionFallback(
  conceptCard: ConceptCard,
  question: string,
): OpenQuestionOutput {
  return {
    answer: `Here is a direct reference solution related to ${conceptCard.title.split(':')[0]} for your question ("${question.slice(0, 120)}").`,
    code: conceptCard.codingExtension.referenceImplementation,
    language: 'typescript',
    complexity: conceptCard.learningNotes.timeComplexity,
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new AiUpstreamError(
              'AI evaluation timed out. Please try submitting again.',
              504,
              'AI_TIMEOUT',
            ),
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getThinkingLevelForModel(model: string): ThinkingLevel {
  if (model.includes('flash-lite')) {
    return ThinkingLevel.MINIMAL;
  }
  return ThinkingLevel.LOW;
}

export function createGeminiTutoringEvaluator(): TutoringAiEvaluator {
  const config = getServerConfig();

  function getClient(): GoogleGenAI {
    if (!config.geminiApiKey || config.geminiApiKey === 'MY_GEMINI_API_KEY') {
      throw new AiUpstreamError(
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live Socratic evaluations.',
        503,
        'AI_NOT_CONFIGURED',
      );
    }
    return new GoogleGenAI({
      apiKey: config.geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  async function runWithTransientRetry<T>(
    operation: (model: string, timeoutMs: number) => Promise<T>,
  ): Promise<T> {
    try {
      return await operation(config.geminiModel, config.aiTimeoutMs);
    } catch (primaryErr) {
      if (!isTransientUpstreamError(primaryErr)) {
        throw primaryErr;
      }

      const { status, message } = getUpstreamErrorDetails(primaryErr);
      const retryModel =
        config.aiFallbackModel && config.aiFallbackModel !== config.geminiModel
          ? config.aiFallbackModel
          : config.geminiModel;

      console.warn(
        `[GeminiService] Primary model ${config.geminiModel} failed (${status}: ${message}). Retrying once with ${retryModel}...`,
      );
      await new Promise((r) => setTimeout(r, 350));
      return await operation(retryModel, 10_000);
    }
  }

  function mapAndThrowUpstreamError(error: unknown, contextLabel: string): never {
    if (error instanceof AiUpstreamError) throw error;
    const { status, message } = getUpstreamErrorDetails(error);
    console.error(`[GeminiService] ${contextLabel} error:`, status, message);

    if (status === 400 || status === 403) {
      throw new AiUpstreamError(
        'Gemini API rejected the request credentials or configuration. Please verify GEMINI_API_KEY in Settings > Secrets.',
        502,
        'AI_AUTH_ERROR',
      );
    }
    if (status === 429) {
      throw new AiUpstreamError(
        'Gemini API rate limit or quota reached. Please wait a moment and try again.',
        429,
        'AI_RATE_LIMIT',
      );
    }
    if (status === 404) {
      throw new AiUpstreamError(
        `Configured Gemini model "${config.geminiModel}" was not found or is unsupported.`,
        502,
        'AI_MODEL_NOT_FOUND',
      );
    }
    throw new AiUpstreamError(
      'Unable to reach the AI evaluation service right now. Please try again shortly.',
      502,
      'AI_UPSTREAM_ERROR',
    );
  }

  return {
    async evaluateAttempt(
      conceptCard: ConceptCard,
      session: TutoringSession,
      learnerResponse: string,
    ): Promise<AiEvaluationOutput> {
      const ai = getClient();
      const prompt = buildAttemptEvaluationPrompt(conceptCard, session, learnerResponse);

      let rawText: string | undefined;
      try {
        const response = await runWithTransientRetry((model, timeoutMs) =>
          withTimeout(
            ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction: SOCRATIC_SYSTEM_PROMPT,
                thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    classification: {
                      type: Type.STRING,
                      description:
                        'One of: correct, partially_correct, incorrect, unclear, off_topic',
                    },
                    understanding_level: {
                      type: Type.STRING,
                      description: 'One of: beginner, developing, strong',
                    },
                    identified_concepts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: 'Checkpoint concepts clearly evidenced in learner response.',
                    },
                    misconceptions: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: 'Specific misconceptions spotted in learner reasoning.',
                    },
                    feedback: {
                      type: Type.STRING,
                      description:
                        'Constructive, concise Socratic feedback grounded in the Concept Card without giving away the full solution.',
                    },
                    socratic_question: {
                      type: Type.STRING,
                      description:
                        'One focused Socratic question guiding the next reasoning step, or empty string when complete/final.',
                    },
                    hint_suggestion: {
                      type: Type.STRING,
                      description:
                        'Progressive hint grounded in the Concept Card hint plan, or empty string if not needed or disallowed.',
                    },
                    learning_progress: {
                      type: Type.STRING,
                      description: 'Short plain-language summary of current understanding progress.',
                    },
                    recommended_action: {
                      type: Type.STRING,
                      description: 'One of: respond, clarify, complete',
                    },
                  },
                  required: [
                    'classification',
                    'understanding_level',
                    'identified_concepts',
                    'misconceptions',
                    'feedback',
                    'socratic_question',
                    'hint_suggestion',
                    'learning_progress',
                    'recommended_action',
                  ],
                },
              },
            }),
            timeoutMs,
          ),
        );
        rawText = response.text;
      } catch (error) {
        mapAndThrowUpstreamError(error, 'Evaluation');
      }

      try {
        const parsedJson = JSON.parse(stripJsonCodeFences(rawText ?? '')) as Record<string, unknown>;
        if (typeof parsedJson.hint_suggestion === 'string' && !parsedJson.hint_suggestion.trim()) {
          parsedJson.hint_suggestion = null;
        }
        const validated = aiEvaluationSchema.safeParse(parsedJson);
        if (!validated.success) {
          console.error('[GeminiService] Malformed AI JSON schema:', validated.error.flatten());
          return buildSafeFallbackEvaluation(conceptCard, session);
        }
        return validated.data;
      } catch {
        console.error('[GeminiService] Non-JSON AI output received');
        return buildSafeFallbackEvaluation(conceptCard, session);
      }
    },

    async answerClarification(
      conceptCard: ConceptCard,
      question: string,
    ): Promise<ClarificationOutput> {
      const ai = getClient();
      const prompt = buildClarificationPrompt(conceptCard, question);

      let rawText: string | undefined;
      try {
        const response = await runWithTransientRetry((model, timeoutMs) =>
          withTimeout(
            ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction: SOCRATIC_SYSTEM_PROMPT,
                thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    answer: {
                      type: Type.STRING,
                      description:
                        'Concise, neutral explanation of the asked concept without revealing the complete practice problem solution.',
                    },
                    follow_up_prompt: {
                      type: Type.STRING,
                      description:
                        'Short prompt encouraging the learner to apply this clarification to the practice problem.',
                    },
                  },
                  required: ['answer', 'follow_up_prompt'],
                },
              },
            }),
            timeoutMs,
          ),
        );
        rawText = response.text;
      } catch (error) {
        mapAndThrowUpstreamError(error, 'Clarification');
      }

      try {
        const parsedJson = JSON.parse(stripJsonCodeFences(rawText ?? ''));
        const validated = aiClarificationSchema.safeParse(parsedJson);
        if (!validated.success) {
          return buildSafeClarificationFallback(conceptCard);
        }
        return validated.data;
      } catch {
        return buildSafeClarificationFallback(conceptCard);
      }
    },

    async answerOpenQuestionHint(
      conceptCard: ConceptCard,
      session: TutoringSession,
      problemPrompt: string,
      hintNumber: 1 | 2,
      learnerNote: string | null,
    ): Promise<OpenQuestionHintOutput> {
      const ai = getClient();
      const prompt = buildOpenHintPrompt(
        conceptCard,
        session,
        problemPrompt,
        hintNumber,
        learnerNote,
      );

      let rawText: string | undefined;
      try {
        const response = await runWithTransientRetry((model, timeoutMs) =>
          withTimeout(
            ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction: OPEN_CODING_HINT_SYSTEM_PROMPT,
                thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    hint: {
                      type: Type.STRING,
                      description:
                        'Necessary logic-building hint without revealing the final answer or working code.',
                    },
                    guiding_question: {
                      type: Type.STRING,
                      description:
                        'One focused question prompting the learner to reason through the next logic step.',
                    },
                    focus_concept: {
                      type: Type.STRING,
                      description: 'Short 2-5 word logic concept label.',
                    },
                  },
                  required: ['hint', 'guiding_question', 'focus_concept'],
                },
              },
            }),
            timeoutMs,
          ),
        );
        rawText = response.text;
      } catch (error) {
        mapAndThrowUpstreamError(error, 'OpenHint');
      }

      try {
        const parsedJson = JSON.parse(stripJsonCodeFences(rawText ?? ''));
        const validated = aiOpenHintSchema.safeParse(parsedJson);
        if (!validated.success) {
          return buildSafeOpenHintFallback(hintNumber, problemPrompt);
        }
        return validated.data;
      } catch {
        return buildSafeOpenHintFallback(hintNumber, problemPrompt);
      }
    },

    async answerOpenQuestion(
      conceptCard: ConceptCard,
      session: TutoringSession,
      problemPrompt: string,
      learnerNote?: string | null,
    ): Promise<OpenQuestionOutput> {
      const ai = getClient();
      const prompt = buildOpenQuestionPrompt(conceptCard, session, problemPrompt, learnerNote);

      let rawText: string | undefined;
      try {
        const response = await runWithTransientRetry((model, timeoutMs) =>
          withTimeout(
            ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction: OPEN_CODING_QA_SYSTEM_PROMPT,
                thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    answer: {
                      type: Type.STRING,
                      description:
                        'Direct, thorough answer explaining the solution to the user coding problem or question.',
                    },
                    code: {
                      type: Type.STRING,
                      description:
                        'Complete working code solution in the requested or appropriate programming language, or empty string if no code is applicable.',
                    },
                    language: {
                      type: Type.STRING,
                      description:
                        'Programming language name (e.g., python, cpp, java, typescript, javascript, sql, text).',
                    },
                    complexity: {
                      type: Type.STRING,
                      description:
                        'Time and space complexity summary if algorithmic, or short takeaway note.',
                    },
                  },
                  required: ['answer', 'code', 'language', 'complexity'],
                },
              },
            }),
            timeoutMs,
          ),
        );
        rawText = response.text;
      } catch (error) {
        mapAndThrowUpstreamError(error, 'OpenQuestion');
      }

      try {
        const parsedJson = JSON.parse(stripJsonCodeFences(rawText ?? '')) as Record<string, unknown>;
        if (typeof parsedJson.code === 'string' && !parsedJson.code.trim()) {
          parsedJson.code = null;
        }
        const validated = aiOpenAnswerSchema.safeParse(parsedJson);
        if (!validated.success) {
          if (rawText && rawText.trim().length > 10) {
            return {
              answer: rawText.trim().slice(0, 7500),
              code: null,
              language: 'text',
              complexity: '',
            };
          }
          return buildSafeOpenQuestionFallback(conceptCard, problemPrompt);
        }
        return validated.data;
      } catch {
        if (rawText && rawText.trim().length > 10) {
          return {
            answer: rawText.trim().slice(0, 7500),
            code: null,
            language: 'text',
            complexity: '',
          };
        }
        return buildSafeOpenQuestionFallback(conceptCard, problemPrompt);
      }
    },
  };
}
