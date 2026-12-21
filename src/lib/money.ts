/**
 * Overflow-safe monetary utilities for PostgreSQL BIGINT paise (INR * 100).
 * Never relies on unsafe Number() casting or floating-point arithmetic.
 */

export function serializePaise(paise: bigint): string {
  return paise.toString(10);
}

export function serializeOptionalPaise(
  paise: bigint | null | undefined
): string | null {
  return paise === null || paise === undefined ? null : paise.toString(10);
}

export function parsePaise(input: string | number | bigint): bigint {
  if (typeof input === "bigint") {
    if (input < 0n) throw new RangeError("Monetary amount cannot be negative");
    return input;
  }
  if (typeof input === "number") {
    if (!Number.isSafeInteger(input) || input < 0) {
      throw new RangeError("Monetary amount must be a non-negative safe integer");
    }
    return BigInt(input);
  }
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new RangeError("Monetary string must be a non-negative integer in paise");
  }
  return BigInt(trimmed);
}

/**
 * Formats integer paise (BigInt) into Indian Rupee grouping (e.g., 12500000n -> "₹1,25,000").
 * Handles arbitrary BigInt magnitudes without Number precision loss.
 */
export function formatPaiseToINR(
  paise: bigint,
  options: { showZeroPaise?: boolean } = {}
): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const rupees = abs / 100n;
  const remPaise = abs % 100n;

  const rupeeStr = rupees.toString(10);
  let grouped = rupeeStr;
  if (rupeeStr.length > 3) {
    const lastThree = rupeeStr.slice(-3);
    const rest = rupeeStr.slice(0, -3);
    grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
  }

  const decimalPart =
    remPaise > 0n || options.showZeroPaise
      ? "." + remPaise.toString(10).padStart(2, "0")
      : "";

  return `${negative ? "-" : ""}₹${grouped}${decimalPart}`;
}

/**
 * Recursively converts any BigInt values in an object/array to decimal strings
 * so NextResponse.json() never throws on BigInt serialization.
 */
export function toJsonSafe<T>(value: T): unknown {
  if (typeof value === "bigint") {
    return value.toString(10);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => toJsonSafe(item));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = toJsonSafe(v);
    }
    return out;
  }
  return value;
}
