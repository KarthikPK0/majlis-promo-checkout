import { ApiError, databaseError } from "@/lib/api/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/clients";
import type { CreatePromoCodeInput, UpdatePromoCodeInput } from "@/lib/validations/admin-promo-code";
import type { AdminPromoCode } from "@/types/promo-code";
import type { PromoCodeRow } from "@/types/database.types";

const promoCodeColumns =
  "id, code, discount_percentage, max_uses, used_count, is_active, created_at, updated_at" as const;

function toAdminPromoCode(row: PromoCodeRow): AdminPromoCode {
  return {
    id: row.id,
    code: row.code,
    discountPercentage: row.discount_percentage,
    maxUses: row.max_uses,
    usedCount: row.used_count,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isUniqueViolation(error: { code?: string }): boolean {
  return error.code === "23505";
}

export async function listPromoCodes(): Promise<{ promoCodes: AdminPromoCode[] }> {
  const { data, error } = await createSupabaseServiceClient()
    .from("promo_codes")
    .select(promoCodeColumns)
    .order("created_at", { ascending: false });

  if (error) {
    throw databaseError();
  }
  return { promoCodes: (data ?? []).map(toAdminPromoCode) };
}

export async function createPromoCode(
  input: CreatePromoCodeInput,
): Promise<{ promoCode: AdminPromoCode }> {
  const { data, error } = await createSupabaseServiceClient()
    .from("promo_codes")
    .insert({
      code: input.code,
      discount_percentage: input.discountPercentage,
      max_uses: input.maxUses,
      is_active: input.isActive,
    })
    .select(promoCodeColumns)
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError("PROMO_CODE_EXISTS", "A promo code with this code already exists.", 409);
    }
    throw databaseError();
  }
  return { promoCode: toAdminPromoCode(data) };
}

export async function updatePromoCode(
  id: string,
  input: UpdatePromoCodeInput,
): Promise<{ promoCode: AdminPromoCode }> {
  const client = createSupabaseServiceClient();
  const { data: existing, error: selectError } = await client
    .from("promo_codes")
    .select("id, used_count")
    .eq("id", id)
    .maybeSingle();

  if (selectError) {
    throw databaseError();
  }
  if (!existing) {
    throw new ApiError("PROMO_NOT_FOUND", "Promo code was not found.", 404);
  }
  if (input.maxUses !== undefined && input.maxUses < existing.used_count) {
    throw new ApiError(
      "PROMO_MAX_USES_BELOW_USED_COUNT",
      "Maximum uses cannot be lower than the current used count.",
      409,
    );
  }

  const update: {
    code?: string;
    discount_percentage?: number;
    max_uses?: number;
    is_active?: boolean;
  } = {};
  if (input.code !== undefined) update.code = input.code;
  if (input.discountPercentage !== undefined) {
    update.discount_percentage = input.discountPercentage;
  }
  if (input.maxUses !== undefined) update.max_uses = input.maxUses;
  if (input.isActive !== undefined) update.is_active = input.isActive;

  const { data, error } = await client
    .from("promo_codes")
    .update(update)
    .eq("id", id)
    .select(promoCodeColumns)
    .maybeSingle();

  if (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError("PROMO_CODE_EXISTS", "A promo code with this code already exists.", 409);
    }
    if (error.code === "23514") {
      throw new ApiError(
        "PROMO_MAX_USES_BELOW_USED_COUNT",
        "Maximum uses cannot be lower than the current used count.",
        409,
      );
    }
    throw databaseError();
  }
  if (!data) {
    throw new ApiError("PROMO_NOT_FOUND", "Promo code was not found.", 404);
  }
  return { promoCode: toAdminPromoCode(data) };
}
