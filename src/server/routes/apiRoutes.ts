import { Router } from 'express';
import type { TutoringAiEvaluator } from '../ai/geminiService.ts';
import { createSessionController } from '../controllers/sessionController.ts';
import { type AdminAuthManager, createAdminAuthMiddleware } from '../middleware/adminAuth.ts';
import {
  createAdminAuthRateLimiter,
  createAttemptRateLimiter,
  createSessionAuthMiddleware,
  createSessionRateLimiter,
} from '../middleware/security.ts';
import type { SessionStoreContract } from '../sessions/sessionStore.ts';

export function createApiRouter(
  store: SessionStoreContract,
  evaluator: TutoringAiEvaluator,
  adminAuth: AdminAuthManager,
  enableRateLimit = true,
): Router {
  const router = Router();
  const controller = createSessionController(store, evaluator, adminAuth);
  const requireSessionAuth = createSessionAuthMiddleware(store);
  const requireAdminAuth = createAdminAuthMiddleware(adminAuth);
  const attemptLimiter = createAttemptRateLimiter();
  const sessionLimiter = createSessionRateLimiter();
  const adminLimiter = createAdminAuthRateLimiter();

  router.get('/health', controller.getHealth);
  router.get('/concept-cards', controller.listConceptCards);
  router.get('/concept-cards/:cardId', controller.getConceptCard);
  router.get('/evaluations/scenarios', controller.listEvaluationScenarios);

  // Admin Concept Studio routes
  router.get('/admin/status', controller.getAdminStatus);
  if (enableRateLimit) {
    router.post('/admin/bootstrap', adminLimiter, controller.bootstrapAdmin);
    router.post('/admin/login', adminLimiter, controller.loginAdmin);
  } else {
    router.post('/admin/bootstrap', controller.bootstrapAdmin);
    router.post('/admin/login', controller.loginAdmin);
  }
  router.get('/admin/concept-cards', requireAdminAuth, controller.listAdminConceptCards);
  router.post('/admin/concept-cards', requireAdminAuth, controller.upsertAdminConceptCard);
  router.delete(
    '/admin/concept-cards/:cardId',
    requireAdminAuth,
    controller.deleteAdminConceptCard,
  );

  // Public learner session routes (no student registration)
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
    router.post(
      '/sessions/:sessionId/ask',
      requireSessionAuth,
      attemptLimiter,
      controller.askOpenQuestion,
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
    router.post(
      '/sessions/:sessionId/ask',
      requireSessionAuth,
      controller.askOpenQuestion,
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
