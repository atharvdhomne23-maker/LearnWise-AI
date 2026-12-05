import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { getServerConfig } from '../config/env.ts';
import { sessionIdParamSchema } from '../schemas/tutoringSchemas.ts';
import type { SessionStoreContract } from '../sessions/sessionStore.ts';
import type { TutoringSession } from '../types/tutoring.ts';

export interface AuthenticatedSessionRequest extends Request {
  tutoringSession?: TutoringSession;
}

export function createSecurityHeadersMiddleware() {
  const config = getServerConfig();
  return helmet({
    contentSecurityPolicy:
      config.nodeEnv === 'production'
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              workerSrc: ["'self'", 'blob:'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com'],
              imgSrc: ["'self'", 'data:'],
              connectSrc: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
            },
          }
        : false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  });
}

export function createCorsMiddleware() {
  const config = getServerConfig();
  return cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (config.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      if (
        config.nodeEnv !== 'production' &&
        (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))
      ) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  });
}

export function createGeneralRateLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down and try again shortly.',
      },
    },
  });
}

export function createSessionRateLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'SESSION_RATE_LIMIT_EXCEEDED',
        message: 'Too many tutoring sessions created in a short window. Please wait a moment.',
      },
    },
  });
}

export function createAttemptRateLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'ATTEMPT_RATE_LIMIT_EXCEEDED',
        message: 'Too many tutoring submissions in a short window. Please pause briefly.',
      },
    },
  });
}

export function createAdminAuthRateLimiter() {
  return rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'ADMIN_RATE_LIMIT_EXCEEDED',
        message: 'Too many instructor authentication attempts. Please wait a few minutes.',
      },
    },
  });
}

export function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return '';
  }
  return authHeader.slice('Bearer '.length).trim();
}

export function createSessionAuthMiddleware(store: SessionStoreContract) {
  return async (
    req: AuthenticatedSessionRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const paramResult = sessionIdParamSchema.safeParse(req.params);
      if (!paramResult.success) {
        res.status(400).json({
          error: {
            code: 'INVALID_SESSION_ID',
            message: 'Invalid session identifier.',
          },
        });
        return;
      }

      const { sessionId } = paramResult.data;
      const { session, expired } = await store.getRawSession(sessionId);

      if (expired) {
        res.status(410).json({
          error: {
            code: 'SESSION_EXPIRED',
            message:
              'This tutoring session has expired. Please start a fresh learning activity.',
          },
        });
        return;
      }

      if (!session) {
        res.status(404).json({
          error: {
            code: 'SESSION_NOT_FOUND',
            message: 'Tutoring session not found.',
          },
        });
        return;
      }

      const token = extractBearerToken(req);
      if (!store.verifyOwnership(session, token)) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN_SESSION_ACCESS',
            message: 'You are not authorized to access this tutoring session.',
          },
        });
        return;
      }

      req.tutoringSession = session;
      next();
    } catch (err) {
      next(err);
    }
  };
}
