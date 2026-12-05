import type { Request, Response } from 'express';
import { createBackendApp } from '../src/server/app.ts';
import { getServerConfig } from '../src/server/config/env.ts';
import { createConfiguredSessionStore } from '../src/server/sessions/sessionStore.ts';

type BackendHandler = ReturnType<typeof createBackendApp>['app'];

let backendHandlerPromise: Promise<BackendHandler> | undefined;

function getBackendHandler(): Promise<BackendHandler> {
  backendHandlerPromise ??= createConfiguredSessionStore(getServerConfig()).then((store) =>
    createBackendApp({ store }).app,
  );
  return backendHandlerPromise;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const backendHandler = await getBackendHandler();
    backendHandler(req, res);
  } catch (error) {
    backendHandlerPromise = undefined;
    console.error(
      '[Vercel API] Failed to initialize:',
      error instanceof Error ? error.name : 'Unexpected error',
    );
    res.status(503).json({
      error: {
        code: 'API_UNAVAILABLE',
        message: 'The API is temporarily unavailable. Please try again shortly.',
      },
    });
  }
}
