import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getServerConfig } from '../config/env.ts';
import {
  buildAttemptEvaluationPrompt,
  buildClarificationPrompt,
  SOCRATIC_SYSTEM_PROMPT,
} from '../prompts/socraticPrompt.ts';
import { aiClarificationSchema, aiEvaluationSchema } from '../schemas/tutoringSchemas.ts';
import type { AiEvaluationOutput, ConceptCard, TutoringSession } from '../types/tutoring.ts';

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
}

function getUpstreamErrorDetails(error: unknown): { status: number; message: string } {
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

function buildSafeFallbackEvaluation(session: TutoringSession): AiEvaluationOutput {
  const isFinal = session.turnCount + 1 >= session.maxTurns;
  return {
    classification: 'partially_correct',
    understanding_level: session.identifiedConcepts.length > 0 ? 'developing' : 'beginner',
    identified_concepts: [],
    misconceptions: [],
    feedback:
      'I could not process a full diagnostic evaluation on that step cleanly, so let us focus closely on the core mechanism of binary search: checking the middle element of a sorted interval and discarding half of the candidates.',
    socratic_question: isFinal
      ? ''
      : 'After checking index 3 (value 22) against target 29, which new low and high indices remain?',
    hint_suggestion: null,
    learning_progress: 'Session preserved safely after a formatting fallback.',
    recommended_action: isFinal ? 'complete' : 'respond',
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new AiUpstreamError('AI evaluation timed out. Please try submitting again.', 504, 'AI_TIMEOUT'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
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
        const response = await withTimeout(
          ai.models.generateContent({
            model: config.geminiModel,
            contents: prompt,
            config: {
              systemInstruction: SOCRATIC_SYSTEM_PROMPT,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
                      'Constructive, specific Socratic feedback grounded in the Concept Card without giving away the full solution.',
                  },
                  socratic_question: {
                    type: Type.STRING,
                    description:
                      'One focused Socratic question guiding the next reasoning step, or empty string when complete/final.',
                  },
                  hint_suggestion: {
                    type: Type.STRING,
                    nullable: true,
                    description:
                      'Optional progressive hint grounded in the Concept Card hint plan, or null if not needed or disallowed.',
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
          config.aiTimeoutMs,
        );
        rawText = response.text;
      } catch (error) {
        if (error instanceof AiUpstreamError) throw error;
        const { status, message } = getUpstreamErrorDetails(error);
        console.error('[GeminiService] Upstream API error:', status, message);
        if (status === 400 || status === 403) {
          throw new AiUpstreamError(
            'Gemini API rejected the request credentials. Please verify GEMINI_API_KEY in Settings > Secrets.',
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

      try {
        const parsedJson = JSON.parse((rawText ?? '').trim());
        const validated = aiEvaluationSchema.safeParse(parsedJson);
        if (!validated.success) {
          console.error('[GeminiService] Malformed AI JSON schema:', validated.error.flatten());
          return buildSafeFallbackEvaluation(session);
        }
        return validated.data;
      } catch {
        console.error('[GeminiService] Non-JSON AI output received');
        return buildSafeFallbackEvaluation(session);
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
        const response = await withTimeout(
          ai.models.generateContent({
            model: config.geminiModel,
            contents: prompt,
            config: {
              systemInstruction: SOCRATIC_SYSTEM_PROMPT,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
          config.aiTimeoutMs,
        );
        rawText = response.text;
      } catch (error) {
        if (error instanceof AiUpstreamError) throw error;
        const { status, message } = getUpstreamErrorDetails(error);
        console.error('[GeminiService] Clarification API error:', status, message);
        throw new AiUpstreamError(
          'Unable to fetch clarification from the AI service right now.',
          status === 429 ? 429 : 502,
          'AI_UPSTREAM_ERROR',
        );
      }

      try {
        const parsedJson = JSON.parse((rawText ?? '').trim());
        const validated = aiClarificationSchema.safeParse(parsedJson);
        if (!validated.success) {
          return {
            answer:
              'Binary search repeatedly checks the middle index of the current sorted range [low, high] and narrows the range to either the left or right half without re-checking mid.',
            follow_up_prompt: 'How would you apply that to the first step in the practice array?',
          };
        }
        return validated.data;
      } catch {
        return {
          answer:
            'Binary search repeatedly checks the middle index of the current sorted range [low, high] and narrows the range to either the left or right half without re-checking mid.',
          follow_up_prompt: 'How would you apply that to the first step in the practice array?',
        };
      }
    },
  };
}
