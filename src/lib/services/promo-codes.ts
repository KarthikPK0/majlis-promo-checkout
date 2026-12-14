import { ApiError, databaseError } from "@/lib/api/errors";
import {
  calculatePercentageAmount,
  formatMinorUnits,
  percentageToBasisPoints,
} from "@/lib/services/money";
import { calculateCart } from "@/lib/services/cart";
import { fetchActiveProducts } from "@/lib/services/products";
import { createSupabaseServiceClient } from "@/lib/supabase/clients";
import type { CartItemInput } from "@/lib/validations/checkout";
import type { PromoCodeRow } from "@/types/database.types";
import type { PromoValidationData } from "@/types/promo-code";

export function assertPromoAvailable(promo: PromoCodeRow | null): PromoCodeRow {
  if (!promo) {
    throw new ApiError("PROMO_INVALID", "Promo code is not valid.", 422);
  }
  if (!promo.is_active) {
    throw new ApiError("PROMO_INACTIVE", "Promo code is inactive.", 422);
  }
  if (promo.used_count >= promo.max_uses) {
    throw new ApiError(
      "PROMO_USAGE_LIMIT_REACHED",
      "Promo code has reached its usage limit.",
      409,
    );
  }
  return promo;
}

export function calculatePromoDiscount(
  subtotalMinorUnits: bigint,
  discountPercentage: number,
): bigint {
  const percentageBasisPoints = percentageToBasisPoints(discountPercentage);
  return calculatePercentageAmount(subtotalMinorUnits, percentageBasisPoints);
}

export async function getPromoCode(code: string): Promise<PromoCodeRow | null> {
  const { data, error } = await createSupabaseServiceClient()
    .from("promo_codes")
    .select("id, code, discount_percentage, max_uses, used_count, is_active, created_at, updated_at")
    .eq("code", code)
    .maybeSingle();

  if (error) {
    throw databaseError();
  }
  return data;
}

export async function validatePromoForItems(
  code: string,
  items: CartItemInput[],
): Promise<PromoValidationData> {
  const products = await fetchActiveProducts(items);
  const cart = calculateCart(items, products);
  const promo = assertPromoAvailable(await getPromoCode(code));
  const discountMinorUnits = calculatePromoDiscount(
    cart.subtotalMinorUnits,
    promo.discount_percentage,
  );

  return {
    subtotal: cart.subtotal,
    discountAmount: formatMinorUnits(discountMinorUnits),
    total: formatMinorUnits(cart.subtotalMinorUnits - discountMinorUnits),
    currency: "AED",
    promo: {
      code: promo.code,
      discountPercentage: promo.discount_percentage,
    },
  };
}
