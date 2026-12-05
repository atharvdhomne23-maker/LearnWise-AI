export interface ServerConfig {
  port: number;
  nodeEnv: string;
  geminiApiKey: string;
  geminiModel: string;
  aiFallbackModel: string;
  sessionTtlMs: number;
  allowedOrigins: string[];
  aiTimeoutMs: number;
  redisUrl: string;
  adminAccessCode: string;
  adminSigningSecret: string;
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
    aiFallbackModel:
      (process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.1-flash-lite').trim() ||
      'gemini-3.1-flash-lite',
    sessionTtlMs: Number.isFinite(parsedTtl) && parsedTtl >= 60_000 ? parsedTtl : 1_800_000,
    allowedOrigins,
    aiTimeoutMs: 16_000,
    redisUrl: (process.env.REDIS_URL ?? '').trim(),
    adminAccessCode: (process.env.ADMIN_ACCESS_CODE ?? '').trim(),
    adminSigningSecret: (process.env.ADMIN_SIGNING_SECRET ?? '').trim(),
  };
}
