import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBackendApp } from './src/server/app.ts';
import { getServerConfig } from './src/server/config/env.ts';
import { createConfiguredSessionStore } from './src/server/sessions/sessionStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const config = getServerConfig();
  const store = await createConfiguredSessionStore(config);
  const { app } = createBackendApp({ store });

  if (config.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `LearnWise AI server listening on http://0.0.0.0:${config.port} (sessionStore=${store.backendName})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start LearnWise AI server:', err);
  process.exit(1);
});
