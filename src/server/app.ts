import express from 'express';
import { createGeminiTutoringEvaluator, type TutoringAiEvaluator } from './ai/geminiService.ts';
import { getServerConfig } from './config/env.ts';
import { errorHandlerMiddleware } from './controllers/sessionController.ts';
import { AdminAuthManager } from './middleware/adminAuth.ts';
import {
  createCorsMiddleware,
  createGeneralRateLimiter,
  createSecurityHeadersMiddleware,
} from './middleware/security.ts';
import { createApiRouter } from './routes/apiRoutes.ts';
import { SessionStore, type SessionStoreContract } from './sessions/sessionStore.ts';

export interface AppDependencies {
  store?: SessionStoreContract;
  evaluator?: TutoringAiEvaluator;
  adminAuth?: AdminAuthManager;
  enableRateLimit?: boolean;
}

export function createBackendApp(deps: AppDependencies = {}) {
  const config = getServerConfig();
  const app = express();
  const store = deps.store ?? new SessionStore(config.sessionTtlMs);
  const evaluator = deps.evaluator ?? createGeminiTutoringEvaluator();
  const adminAuth = deps.adminAuth ?? new AdminAuthManager();
  const enableRateLimit = deps.enableRateLimit ?? true;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(createSecurityHeadersMiddleware());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '16kb' }));

  if (enableRateLimit) {
    app.use('/api/v1', createGeneralRateLimiter());
  }

  app.use('/api/v1', createApiRouter(store, evaluator, adminAuth, enableRateLimit));
  app.use('/api/v1/*', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: 'Requested API endpoint does not exist.',
      },
    });
  });

  app.use(errorHandlerMiddleware);

  return { app, store, adminAuth };
}
