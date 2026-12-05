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

function restoreApiPath(req: Request): boolean {
  const requestUrl = new URL(req.url, 'http://localhost');
  const apiPath = requestUrl.searchParams.get('__apiPath');

  if (!apiPath) {
    return requestUrl.pathname.startsWith('/api/v1/');
  }

  if (!apiPath.startsWith('/api/v1/')) {
    return false;
  }

  requestUrl.searchParams.delete('__apiPath');
  req.url = `${apiPath}${requestUrl.search}`;
  return true;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  if (!restoreApiPath(req)) {
    res.status(404).json({
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: 'Requested API endpoint does not exist.',
      },
    });
    return;
  }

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
