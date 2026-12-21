import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  hashPassword,
  verifyPassword,
  verifyPasswordDummy,
} from "@/lib/auth/password";
import {
  createDatabaseSession,
  revokeSessionByRawToken,
} from "@/lib/auth/session";
import { loginSchema, registerSchema } from "@/lib/validation/auth";

export async function registerCustomer(
  input: unknown,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
) {
  const data = registerSchema.parse(input);
  const passwordHash = await hashPassword(data.password);

  try {
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        passwordHash,
        // Always enforce CUSTOMER role on public registration — never trust client input
        role: Role.CUSTOMER,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    const { rawToken, expiresAt, session } = await createDatabaseSession(
      user.id,
      meta
    );

    return { user, rawToken, expiresAt, sessionId: session.id };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        "An account with this email address already exists.",
        409,
        "EMAIL_ALREADY_EXISTS"
      );
    }
    throw err;
  }
}

export async function loginUser(
  input: unknown,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
) {
  const data = loginSchema.parse(input);

  const user = await prisma.user.findUnique({
    where: { email: data.email },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  if (!user) {
    // Equalize timing to mitigate user-enumeration side channels
    await verifyPasswordDummy(data.password);
    throw new AppError(
      "Invalid email address or password.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const valid = await verifyPassword(data.password, user.passwordHash);
  if (!valid) {
    throw new AppError(
      "Invalid email address or password.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const { rawToken, expiresAt, session } = await createDatabaseSession(
    user.id,
    meta
  );

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    },
    rawToken,
    expiresAt,
    sessionId: session.id,
  };
}

export async function logoutByRawToken(
  rawToken: string | null | undefined
): Promise<void> {
  if (!rawToken) return;
  await revokeSessionByRawToken(rawToken);
}

/**
 * Password reset remains strictly disabled until a verified transactional
 * email provider (e.g. Resend / Brevo) is configured in environment variables.
 */
export function assertPasswordResetConfigured(): never {
  throw new AppError(
    "Password reset is currently disabled until a verified email delivery provider is configured.",
    503,
    "EMAIL_PROVIDER_NOT_CONFIGURED"
  );
}
