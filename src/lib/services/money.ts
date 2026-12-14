import { ApiError } from "@/lib/api/errors";

export function decimalToMinorUnits(value: number | string): bigint {
  if (typeof value === "number" && (!Number.isFinite(value) || value < 0 || value > 100_000_000)) {
    throw new ApiError("DATABASE_ERROR", "A stored monetary value is invalid.", 500);
  }

  const decimal = typeof value === "number" ? value.toFixed(2) : value;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(decimal);
  if (!match) {
    throw new ApiError("DATABASE_ERROR", "A stored monetary value is invalid.", 500);
  }

  const whole = BigInt(match[1]);
  const fraction = BigInt((match[2] ?? "").padEnd(2, "0"));
  return whole * 100n + fraction;
}

export function formatMinorUnits(value: bigint): string {
  if (value < 0n) {
    throw new ApiError("DATABASE_ERROR", "A calculated monetary value is invalid.", 500);
  }
  const whole = value / 100n;
  const fraction = (value % 100n).toString().padStart(2, "0");
  return `${whole.toString()}.${fraction}`;
}

export function percentageToBasisPoints(value: number | string): bigint {
  return decimalToMinorUnits(value);
}

export function calculatePercentageAmount(
  subtotalMinorUnits: bigint,
  percentageBasisPoints: bigint,
): bigint {
  const numerator = subtotalMinorUnits * percentageBasisPoints;
  const denominator = 10_000n;
  return (numerator + denominator / 2n) / denominator;
}
