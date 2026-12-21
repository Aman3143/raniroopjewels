/**
 * Safe, non-destructive one-time Admin Provisioning CLI script.
 *
 * Usage:
 *   npm run admin:provision
 *   npm run admin:provision -- --allow-additional-admin
 *
 * Security rules:
 * - Reads credentials strictly from local environment variables (never hardcoded).
 * - NEVER overwrites an existing user's password or silently promotes an existing customer.
 * - Refuses to create a second ADMIN unless `--allow-additional-admin` is explicitly passed.
 * - Enforces strong password complexity (min 12 chars, upper, lower, digit, symbol).
 */

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function validateAdminPassword(password: string): string | null {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (!/[A-Z]/.test(password)) return "Password must contain an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must contain a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must contain a number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password must contain a symbol.";
  return null;
}

async function main() {
  const allowAdditional = process.argv.includes("--allow-additional-admin");

  const name = process.env.INITIAL_ADMIN_NAME?.trim();
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    console.error(
      "ERROR: Missing required environment variables: INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD."
    );
    process.exit(1);
  }

  const pwError = validateAdminPassword(password);
  if (pwError) {
    console.error(`ERROR: INITIAL_ADMIN_PASSWORD is too weak: ${pwError}`);
    process.exit(1);
  }

  const existingByEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true },
  });

  if (existingByEmail) {
    console.log(
      `ABORTED SAFELY: An account already exists for ${existingByEmail.email} (role: ${existingByEmail.role}). No password or role was modified.`
    );
    process.exit(0);
  }

  if (!allowAdditional) {
    const existingAdminCount = await prisma.user.count({
      where: { role: Role.ADMIN },
    });
    if (existingAdminCount > 0) {
      console.log(
        `ABORTED SAFELY: ${existingAdminCount} ADMIN account(s) already exist. Re-run with --allow-additional-admin if you intentionally want another admin.`
      );
      process.exit(0);
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: Role.ADMIN,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  console.log("SUCCESS: Initial ADMIN provisioned safely:", {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
  });
}

main()
  .catch((err) => {
    console.error("Provisioning failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
