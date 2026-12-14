import { z } from "zod";
import { ApiError, databaseError } from "@/lib/api/errors";
import { assertPromoAvailable, calculatePromoDiscount, getPromoCode } from "@/lib/services/promo-codes";
import { calculateCart } from "@/lib/services/cart";
import { fetchActiveProducts } from "@/lib/services/products";
import { formatMinorUnits } from "@/lib/services/money";
import { createSupabaseServiceClient } from "@/lib/supabase/clients";
import type { CartItemInput } from "@/lib/validations/checkout";
import type { Json } from "@/types/database.types";
import type { OrderDetails } from "@/types/order";

const orderRpcResultSchema = z.object({
  id: z.string().uuid(),
  status: z.string(),
  subtotal: z.string(),
  discountAmount: z.string(),
  total: z.string(),
  currency: z.literal("AED"),
  promo: z
    .object({
      code: z.string(),
      discountPercentage: z.number(),
      discountAmount: z.string(),
    })
    .nullable(),
  items: z.array(
    z.object({
      id: z.string().uuid(),
      productId: z.string().uuid(),
      productName: z.string(),
      unitPrice: z.string(),
      quantity: z.number().int(),
      lineTotal: z.string(),
    }),
  ),
  createdAt: z.string(),
});

const rpcErrorCodes = [
  "INVALID_REQUEST",
  "PRODUCT_NOT_FOUND",
  "PROMO_INVALID",
  "PROMO_INACTIVE",
  "PROMO_USAGE_LIMIT_REACHED",
  "PROMO_DISCOUNT_ZERO",
  "CHECKOUT_REQUOTE_REQUIRED",
] as const;

function mapOrderRpcError(message: string): ApiError | null {
  for (const code of rpcErrorCodes) {
    if (!message.includes(code)) {
      continue;
    }
    if (code === "PRODUCT_NOT_FOUND") {
      return new ApiError(code, "One or more products are unavailable.", 404);
    }
    if (code === "PROMO_USAGE_LIMIT_REACHED") {
      return new ApiError(code, "Promo code has reached its usage limit.", 409);
    }
    if (code === "PROMO_DISCOUNT_ZERO") {
      return new ApiError(code, "Promo discount rounds to AED 0.00.", 422);
    }
    if (code === "CHECKOUT_REQUOTE_REQUIRED") {
      return new ApiError(
        code,
        "Prices or promo details changed. Review the updated totals and try again.",
        409,
      );
    }
    if (code === "PROMO_INACTIVE") {
      return new ApiError(code, "Promo code is inactive.", 422);
    }
    if (code === "PROMO_INVALID") {
      return new ApiError(code, "Promo code is not valid.", 422);
    }
    return new ApiError(code, "The order request is invalid.", 400);
  }
  return null;
}

export async function createOrder(
  items: CartItemInput[],
  promoCode: string | undefined,
): Promise<OrderDetails> {
  const products = await fetchActiveProducts(items);
  const cart = calculateCart(items, products);
  let discountMinorUnits = 0n;

  if (promoCode) {
    const promo = assertPromoAvailable(await getPromoCode(promoCode));
    discountMinorUnits = calculatePromoDiscount(
      cart.subtotalMinorUnits,
      promo.discount_percentage,
    );
  }

  const rpcItems: Json[] = items.map((item) => ({
    product_id: item.productId,
    quantity: item.quantity,
  }));

  const { data, error } = await createSupabaseServiceClient().rpc(
    "create_order_with_promo",
    {
      p_items: rpcItems,
      p_promo_code: promoCode ?? null,
      p_expected_subtotal: cart.subtotal,
      p_expected_discount: formatMinorUnits(discountMinorUnits),
    },
  );

  if (error) {
    const mappedError = mapOrderRpcError(error.message);
    if (mappedError) {
      throw mappedError;
    }
    throw databaseError();
  }

  const result = orderRpcResultSchema.safeParse(data);
  if (!result.success) {
    throw databaseError();
  }
  return result.data;
}
