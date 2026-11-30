import type { InventoryMovementCreate } from "validation";

const SCALE = 1000;
const MAX_STOCK_MILLI = 999999999999;

export function calculateFinalStock(initial: number, received: number, used: number, backload: number) {
  const result = Math.round(initial * SCALE) + Math.round(received * SCALE) - Math.round(used * SCALE) - Math.round(backload * SCALE);
  if (result < 0 || result > MAX_STOCK_MILLI) return null;
  return result / SCALE;
}

// Quantity (3 decimals) × price (4 decimals) has exactly 7 decimal places.
export function calculateUsedCost(input: Pick<InventoryMovementCreate, "used" | "unit_price">): string | null {
  if (input.used === 0) return "0.0000000";
  if (input.unit_price === null) return null;
  const amount = BigInt(Math.round(input.used * SCALE)) * BigInt(Math.round(input.unit_price * 10000));
  const digits = amount.toString().padStart(8, "0");
  return `${digits.slice(0, -7)}.${digits.slice(-7)}`;
}
