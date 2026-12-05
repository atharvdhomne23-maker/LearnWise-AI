export interface ServerConfig {
  port: number;
  nodeEnv: string;
  geminiApiKey: string;
  geminiModel: string;
  sessionTtlMs: number;
  allowedOrigins: string[];
  aiTimeoutMs: number;
}

export function getServerConfig(): ServerConfig {
  const rawOrigins = process.env.ALLOWED_ORIGINS ?? '';
  const allowedOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.APP_URL) {
    allowedOrigins.push(process.env.APP_URL.trim());
  }

  const parsedPort = Number.parseInt(process.env.PORT ?? '3000', 10);
  const parsedTtl = Number.parseInt(process.env.SESSION_TTL_MS ?? '1800000', 10);

  return {
    port: Number.isFinite(parsedPort) ? parsedPort : 3000,
    nodeEnv: process.env.NODE_ENV ?? 'development',
    geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
    geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen').trim() || 'gemini-4-hydrogen',
    sessionTtlMs: Number.isFinite(parsedTtl) && parsedTtl >= 60_000 ? parsedTtl : 1_800_000,
    allowedOrigins,
    aiTimeoutMs: 45_000,
  };
}
