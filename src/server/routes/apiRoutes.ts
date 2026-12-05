import { Router } from 'express';
import type { TutoringAiEvaluator } from '../ai/geminiService.ts';
import { createSessionController } from '../controllers/sessionController.ts';
import {
  createAttemptRateLimiter,
  createSessionAuthMiddleware,
  createSessionRateLimiter,
} from '../middleware/security.ts';
import type { SessionStore } from '../sessions/sessionStore.ts';

export function createApiRouter(
  store: SessionStore,
  evaluator: TutoringAiEvaluator,
  enableRateLimit = true,
): Router {
  const router = Router();
  const controller = createSessionController(store, evaluator);
  const requireSessionAuth = createSessionAuthMiddleware(store);
  const attemptLimiter = createAttemptRateLimiter();
  const sessionLimiter = createSessionRateLimiter();

  router.get('/health', controller.getHealth);
  router.get('/concept-cards', controller.listConceptCards);
  router.get('/concept-cards/:cardId', controller.getConceptCard);
  router.get('/evaluations/scenarios', controller.listEvaluationScenarios);

  if (enableRateLimit) {
    router.post('/sessions', sessionLimiter, controller.createSession);
  } else {
    router.post('/sessions', controller.createSession);
  }
  router.get('/sessions/:sessionId', requireSessionAuth, controller.getSession);

  if (enableRateLimit) {
    router.post(
      '/sessions/:sessionId/attempts',
      requireSessionAuth,
      attemptLimiter,
      controller.submitAttempt,
    );
    router.post(
      '/sessions/:sessionId/clarification',
      requireSessionAuth,
      attemptLimiter,
      controller.submitClarification,
    );
  } else {
    router.post(
      '/sessions/:sessionId/attempts',
      requireSessionAuth,
      controller.submitAttempt,
    );
    router.post(
      '/sessions/:sessionId/clarification',
      requireSessionAuth,
      controller.submitClarification,
    );
  }

  router.post(
    '/sessions/:sessionId/show-solution',
    requireSessionAuth,
    controller.showSolution,
  );
  router.post(
    '/sessions/:sessionId/restart',
    requireSessionAuth,
    controller.restartSession,
  );
  router.get('/sessions/:sessionId/summary', requireSessionAuth, controller.getSummary);

  return router;
}
