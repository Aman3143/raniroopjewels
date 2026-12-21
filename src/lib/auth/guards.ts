import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  getRawSessionTokenFromCookies,
  hashToken,
} from "@/lib/auth/session";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
}

export interface ActiveSessionContext {
  sessionId: string;
  expiresAt: Date;
  user: AuthenticatedUser;
}

/**
 * Resolves the active session from a raw cookie token against PostgreSQL.
 * Always reads User.role directly from the database — never trusts client claims.
 */
export async function resolveSessionByRawToken(
  rawToken: string | null | undefined
): Promise<ActiveSessionContext | null> {
  if (!rawToken || rawToken.length < 16) return null;

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session || session.revokedAt !== null || session.expiresAt <= now) {
    return null;
  }

  return {
    sessionId: session.id,
    expiresAt: session.expiresAt,
    user: session.user,
  };
}

export async function getCurrentSession(): Promise<ActiveSessionContext | null> {
  const rawToken = await getRawSessionTokenFromCookies();
  return resolveSessionByRawToken(rawToken);
}

export async function requireAuth(
  overrideRawToken?: string | null
): Promise<ActiveSessionContext> {
  const rawToken =
    overrideRawToken !== undefined
      ? overrideRawToken
      : await getRawSessionTokenFromCookies();

  const ctx = await resolveSessionByRawToken(rawToken);
  if (!ctx) {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }
  return ctx;
}

export async function requireAdmin(
  overrideRawToken?: string | null
): Promise<ActiveSessionContext> {
  const ctx = await requireAuth(overrideRawToken);
  if (ctx.user.role !== Role.ADMIN) {
    throw new AppError(
      "Administrator privileges are required for this action.",
      403,
      "FORBIDDEN"
    );
  }
  return ctx;
}
