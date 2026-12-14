import { ApiError, databaseError } from "@/lib/api/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/clients";
import type { CartItemInput } from "@/lib/validations/checkout";
import type { ProductRow } from "@/types/database.types";

export async function fetchActiveProducts(
  items: CartItemInput[],
): Promise<Pick<ProductRow, "id" | "name" | "price" | "is_active">[]> {
  const ids = items.map((item) => item.productId);
  const { data, error } = await createSupabaseServiceClient()
    .from("products")
    .select("id, name, price, is_active")
    .in("id", ids)
    .eq("is_active", true);

  if (error) {
    throw databaseError();
  }
  if (!data || data.length !== ids.length) {
    throw new ApiError("PRODUCT_NOT_FOUND", "One or more products are unavailable.", 404);
  }

  return data;
}
