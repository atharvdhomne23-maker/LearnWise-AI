import { createServer, type Server } from 'node:http';
import type { Request, Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import vercelApiHandler from '../api/index.ts';

describe('Vercel API function', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      void vercelApiHandler(req as Request, res as Response);
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });

    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Vercel API test server did not expose a TCP address.');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it('serves health and concept-card API routes through the function handler', async () => {
    const healthResponse = await fetch(
      `${baseUrl}/api/index?__apiPath=%2Fapi%2Fv1%2Fhealth`,
    );
    expect(healthResponse.status).toBe(200);
    expect(healthResponse.headers.get('content-type')).toContain('application/json');
    await expect(healthResponse.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'learnwise-ai',
    });

    const cardsResponse = await fetch(
      `${baseUrl}/api/index?__apiPath=%2Fapi%2Fv1%2Fconcept-cards`,
    );
    expect(cardsResponse.status).toBe(200);
    await expect(cardsResponse.json()).resolves.toHaveProperty(
      'conceptCards',
      expect.arrayContaining([expect.objectContaining({ id: 'binary-search-fundamentals' })]),
    );
  });
});
