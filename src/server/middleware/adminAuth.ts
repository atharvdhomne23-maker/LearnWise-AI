import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getServerConfig } from '../config/env.ts';
import { extractBearerToken } from './security.ts';

interface AdminTokenPayload {
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

function hashScrypt(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScrypt(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeSha256Match(candidate: string, expected: string): boolean {
  const h1 = crypto.createHash('sha256').update(candidate).digest();
  const h2 = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(h1, h2);
}

export class AdminAuthManager {
  private claimedHash: string | null = null;
  private readonly signingKey: Buffer;
  private readonly envPasscodeOverride?: string;

  constructor(options?: { signingSecret?: string; envPasscode?: string }) {
    const config = getServerConfig();
    const secret = options?.signingSecret || config.adminSigningSecret;
    this.signingKey = secret
      ? crypto.createHash('sha256').update(secret).digest()
      : crypto.randomBytes(32);
    this.envPasscodeOverride = options?.envPasscode;
  }

  private getConfiguredEnvPasscode(): string {
    if (this.envPasscodeOverride !== undefined) {
      return this.envPasscodeOverride.trim();
    }
    return getServerConfig().adminAccessCode;
  }

  public getStatus(req?: Request): {
    envConfigured: boolean;
    bootstrapRequired: boolean;
    authenticated: boolean;
  } {
    const envCode = this.getConfiguredEnvPasscode();
    const envConfigured = Boolean(envCode);
    const bootstrapRequired = !envConfigured && this.claimedHash === null;
    const token = req ? extractBearerToken(req) : '';
    const authenticated = Boolean(token && this.verifyToken(token));
    return { envConfigured, bootstrapRequired, authenticated };
  }

  public bootstrapPasscode(passcode: string): { ok: true; token: string } | { ok: false; code: string; status: number; message: string } {
    const envCode = this.getConfiguredEnvPasscode();
    if (envCode) {
      return {
        ok: false,
        status: 409,
        code: 'ADMIN_ENV_CONFIGURED',
        message: 'Instructor passcode is already configured via server environment variables.',
      };
    }
    if (this.claimedHash !== null) {
      return {
        ok: false,
        status: 409,
        code: 'ADMIN_ALREADY_CLAIMED',
        message: 'Instructor passcode has already been initialized on this server.',
      };
    }
    this.claimedHash = hashScrypt(passcode);
    return { ok: true, token: this.issueToken() };
  }

  public loginPasscode(passcode: string): { ok: true; token: string } | { ok: false; code: string; status: number; message: string } {
    const envCode = this.getConfiguredEnvPasscode();
    if (envCode) {
      if (!timingSafeSha256Match(passcode, envCode)) {
        return {
          ok: false,
          status: 403,
          code: 'INVALID_ADMIN_CREDENTIALS',
          message: 'Incorrect instructor passcode.',
        };
      }
      return { ok: true, token: this.issueToken() };
    }

    if (this.claimedHash === null) {
      return {
        ok: false,
        status: 409,
        code: 'ADMIN_BOOTSTRAP_REQUIRED',
        message: 'Instructor passcode has not been initialized yet. Complete first-run setup first.',
      };
    }

    if (!verifyScrypt(passcode, this.claimedHash)) {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_ADMIN_CREDENTIALS',
        message: 'Incorrect instructor passcode.',
      };
    }

    return { ok: true, token: this.issueToken() };
  }

  public issueToken(ttlMs = 2 * 60 * 60 * 1000): string {
    const now = Date.now();
    const payload: AdminTokenPayload = {
      role: 'admin',
      iat: now,
      exp: now + ttlMs,
      jti: crypto.randomUUID(),
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.signingKey)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  public verifyToken(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return false;

    const expectedSig = crypto
      .createHmac('sha256', this.signingKey)
      .update(encoded)
      .digest('base64url');

    const bufA = Buffer.from(sig, 'utf8');
    const bufB = Buffer.from(expectedSig, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return false;
    }

    try {
      const decoded = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as AdminTokenPayload;
      if (decoded.role !== 'admin') return false;
      if (typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return false;
      return true;
    } catch {
      return false;
    }
  }
}

export function createAdminAuthMiddleware(manager: AdminAuthManager) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req);
    if (!token || !manager.verifyToken(token)) {
      res.status(403).json({
        error: {
          code: 'ADMIN_AUTH_REQUIRED',
          message: 'Valid instructor authorization is required for Concept Studio management.',
        },
      });
      return;
    }
    next();
  };
}
