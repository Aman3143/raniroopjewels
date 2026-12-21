import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

// Valid pre-computed bcrypt hash used to equalize login response timing when email does not exist
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6cY9K2l6t6xJ8qJ8zG8F7x6Y2p9eR6u";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function verifyPasswordDummy(plainPassword: string): Promise<void> {
  await bcrypt.compare(plainPassword, DUMMY_PASSWORD_HASH);
}
