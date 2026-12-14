import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { POST as createOrder } from "@/app/api/orders/route";
import { POST as validatePromo } from "@/app/api/promo-codes/validate/route";
import type { Database, Json } from "@/types/database.types";

loadEnvConfig(process.cwd());

const integrationEnabled = process.env.SUPABASE_INTEGRATION_TESTS === "1";
const supabaseUrl = process.env.SUPABASE_TEST_URL;
const publishableKey = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const secretKey =
  process.env.SUPABASE_TEST_SECRET_KEY ?? process.env.SUPABASE_TEST_SERVICE_ROLE_KEY;
const integrationReady = Boolean(integrationEnabled && supabaseUrl && publishableKey && secretKey);
const seededEspressoId = "a0000000-0000-4000-8000-000000000001";

let client: SupabaseClient<Database> | undefined;
let publicClient: SupabaseClient<Database> | undefined;
if (integrationReady && supabaseUrl && publishableKey && secretKey) {
  process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = publishableKey;
  process.env.SUPABASE_SECRET_KEY = secretKey;
  client = createClient<Database>(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
  publicClient = createClient<Database>(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
}

async function createOneUsePromo(isActive = true, discountPercentage = 10) {
  if (!client) {
    throw new Error("Supabase integration test configuration is missing.");
  }
  const code = `INT_${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const { data, error } = await client
    .from("promo_codes")
    .insert({ code, discount_percentage: discountPercentage, max_uses: 1, is_active: isActive })
    .select("id, code")
    .single();

  if (error || !data) {
    throw new Error("Unable to create an integration-test promo code.");
  }
  return data;
}

async function placeOrder(promoCode: string, productId = seededEspressoId) {
  if (!client) {
    throw new Error("Supabase integration test configuration is missing.");
  }
  return client.rpc("create_order_with_promo", {
    p_items: [{ product_id: productId, quantity: 1 }] satisfies Json[],
    p_promo_code: promoCode,
    p_expected_subtotal: "10.00",
    p_expected_discount: "1.00",
  });
}

async function getPromoUsage(promoId: string): Promise<number> {
  if (!client) {
    throw new Error("Supabase integration test configuration is missing.");
  }
  const { data, error } = await client
    .from("promo_codes")
    .select("used_count")
    .eq("id", promoId)
    .single();

  if (error || !data) {
    throw new Error("Unable to read an integration-test promo code.");
  }
  return data.used_count;
}

describe.skipIf(!integrationReady)("Supabase order and redemption integration", () => {
  it("denies anonymous RPC execution", async () => {
    if (!publicClient) {
      throw new Error("Supabase integration test configuration is missing.");
    }

    const result = await publicClient.rpc("create_order_with_promo", {
      p_items: [{ product_id: seededEspressoId, quantity: 1 }] satisfies Json[],
      p_promo_code: null,
      p_expected_subtotal: "10.00",
      p_expected_discount: "0.00",
    });

    expect(result.error?.code).toBe("42501");
  });

  it("creates an order and consumes a promo only after the order succeeds", async () => {
    const promo = await createOneUsePromo();
    const result = await placeOrder(promo.code);

    expect(result.error).toBeNull();
    expect(result.data).toMatchObject({
      subtotal: "10.00",
      discountAmount: "1.00",
      total: "9.00",
      promo: { code: promo.code },
    });
    expect(await getPromoUsage(promo.id)).toBe(1);
  });

  it("validates a promo without consuming its usage", async () => {
    const promo = await createOneUsePromo();
    const response = await validatePromo(
      new Request("http://localhost/api/promo-codes/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          code: promo.code.toLowerCase(),
          items: [{ productId: seededEspressoId, quantity: 1 }],
        }),
      }),
    );
    const body: unknown = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { subtotal: "10.00", discountAmount: "1.00", total: "9.00" },
    });
    expect(await getPromoUsage(promo.id)).toBe(0);
  });

  it("rejects invalid, inactive, and exhausted promo codes", async () => {
    const missing = await placeOrder("NO_SUCH_INTEGRATION_PROMO");
    expect(missing.error?.message).toContain("PROMO_INVALID");

    const inactive = await createOneUsePromo(false);
    const inactiveResult = await placeOrder(inactive.code);
    expect(inactiveResult.error?.message).toContain("PROMO_INACTIVE");
    expect(await getPromoUsage(inactive.id)).toBe(0);

    const exhausted = await createOneUsePromo();
    const successfulRedemption = await placeOrder(exhausted.code);
    expect(successfulRedemption.error).toBeNull();
    const secondRedemption = await placeOrder(exhausted.code);
    expect(secondRedemption.error?.message).toContain("PROMO_USAGE_LIMIT_REACHED");
    expect(await getPromoUsage(exhausted.id)).toBe(1);
  });

  it("does not consume usage when the RPC rejects an unavailable product", async () => {
    const promo = await createOneUsePromo();
    const result = await placeOrder(promo.code, "ffffffff-ffff-4fff-8fff-ffffffffffff");

    expect(result.error?.message).toContain("PRODUCT_NOT_FOUND");
    expect(await getPromoUsage(promo.id)).toBe(0);
  });

  it("returns a structured error and preserves usage when a promo rounds to zero", async () => {
    const promo = await createOneUsePromo(true, 0.01);
    const response = await createOrder(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: [{ productId: seededEspressoId, quantity: 1 }],
          promoCode: promo.code,
        }),
      }),
    );
    const body: unknown = await response.json();

    expect(response.status).toBe(422);
    expect(body).toMatchObject({
      success: false,
      error: { code: "PROMO_DISCOUNT_ZERO" },
    });
    expect(await getPromoUsage(promo.id)).toBe(0);
  });

  it("does not allow concurrent requests to exceed max_uses", async () => {
    const promo = await createOneUsePromo();
    const results = await Promise.all([placeOrder(promo.code), placeOrder(promo.code)]);
    const successes = results.filter((result) => result.error === null);
    const failures = results.filter((result) => result.error !== null);

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0]?.error?.message).toContain("PROMO_USAGE_LIMIT_REACHED");
    expect(await getPromoUsage(promo.id)).toBe(1);
  });

  it("rejects duplicate promo codes at the database constraint", async () => {
    if (!client) {
      throw new Error("Supabase integration test configuration is missing.");
    }
    const promo = await createOneUsePromo();
    const duplicate = await client.from("promo_codes").insert({
      code: promo.code,
      discount_percentage: 20,
      max_uses: 2,
    });

    expect(duplicate.error?.code).toBe("23505");
  });
});
