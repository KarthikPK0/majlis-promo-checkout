import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { getBearerToken, requireAdmin } from "@/lib/services/admin-auth";
import { calculateCart } from "@/lib/services/cart";
import {
  calculatePercentageAmount,
  decimalToMinorUnits,
  formatMinorUnits,
  percentageToBasisPoints,
} from "@/lib/services/money";
import { assertPromoAvailable, calculatePromoDiscount } from "@/lib/services/promo-codes";
import {
  createOrderRequestSchema,
  itemsSchema,
  validatePromoRequestSchema,
} from "@/lib/validations/checkout";
import { createPromoCodeSchema } from "@/lib/validations/admin-promo-code";
import type { PromoCodeRow, ProductRow } from "@/types/database.types";

const productIds = {
  americano: "a0000000-0000-4000-8000-000000000002",
  latte: "a0000000-0000-4000-8000-000000000003",
  tea: "a0000000-0000-4000-8000-000000000004",
  croissant: "a0000000-0000-4000-8000-000000000005",
};

const products: Pick<ProductRow, "id" | "name" | "price" | "is_active">[] = [
  { id: productIds.americano, name: "Americano", price: 15, is_active: true },
  { id: productIds.latte, name: "Signature Latte", price: 18, is_active: true },
  { id: productIds.tea, name: "Karak Tea", price: 5, is_active: true },
  { id: productIds.croissant, name: "Butter Croissant", price: 12, is_active: true },
];

const availablePromo: PromoCodeRow = {
  id: "b0000000-0000-4000-8000-000000000001",
  code: "WELCOME10",
  discount_percentage: 10,
  max_uses: 1,
  used_count: 0,
  is_active: true,
  created_at: "2026-12-14T00:00:00.000Z",
  updated_at: "2026-12-14T00:00:00.000Z",
};

function expectApiError(callback: () => unknown, code: string): void {
  try {
    callback();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    if (error instanceof ApiError) {
      expect(error.code).toBe(code);
    }
    return;
  }
  throw new Error(`Expected API error ${code}.`);
}

function requestWithToken(token?: string): Request {
  return new Request("http://localhost/api/admin/promo-codes", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

describe("checkout validation and money", () => {
  it("normalizes promo codes and calculates an exact AED 50 cart from database prices", () => {
    const body = validatePromoRequestSchema.parse({
      code: "  welcome10  ",
      items: [
        { productId: productIds.americano, quantity: 1 },
        { productId: productIds.latte, quantity: 1 },
        { productId: productIds.tea, quantity: 1 },
        { productId: productIds.croissant, quantity: 1 },
      ],
    });
    const cart = calculateCart(body.items, products);

    expect(body.code).toBe("WELCOME10");
    expect(cart.subtotal).toBe("50.00");
    expect(cart.items.map((item) => item.unitPrice)).toEqual(["15.00", "18.00", "5.00", "12.00"]);
    expect(formatMinorUnits(calculatePromoDiscount(cart.subtotalMinorUnits, 10))).toBe("5.00");
  });

  it("ignores client price fields and uses the database product price", () => {
    const clientItem = { productId: productIds.americano, quantity: 2, price: 0.01 };
    const cart = calculateCart([clientItem], products);

    expect(cart.subtotal).toBe("30.00");
  });

  it("rejects empty carts, invalid product IDs, invalid quantities, and duplicate product rows", () => {
    expect(itemsSchema.safeParse([]).success).toBe(false);
    expect(itemsSchema.safeParse([{ productId: "not-a-uuid", quantity: 1 }]).success).toBe(false);
    expect(itemsSchema.safeParse([{ productId: productIds.tea, quantity: 0 }]).success).toBe(false);
    expect(
      itemsSchema.safeParse([
        { productId: productIds.tea, quantity: 1 },
        { productId: productIds.tea, quantity: 2 },
      ]).success,
    ).toBe(false);
  });

  it("rejects client-supplied totals and extra cart fields", () => {
    expect(
      validatePromoRequestSchema.safeParse({
        code: "WELCOME10",
        subtotal: 50,
        items: [{ productId: productIds.tea, quantity: 1, price: 0.01 }],
      }).success,
    ).toBe(false);
  });

  it("rejects product IDs that are missing or inactive in the authoritative catalog", () => {
    const inactiveProducts = products.map((product) =>
      product.id === productIds.tea ? { ...product, is_active: false } : product,
    );
    expectApiError(
      () => calculateCart([{ productId: productIds.tea, quantity: 1 }], inactiveProducts),
      "PRODUCT_NOT_FOUND",
    );
    expectApiError(
      () => calculateCart([{ productId: "ffffffff-ffff-4fff-8fff-ffffffffffff", quantity: 1 }], products),
      "PRODUCT_NOT_FOUND",
    );
  });

  it("treats an empty optional promo code as no promo at order time", () => {
    expect(
      createOrderRequestSchema.parse({
        items: [{ productId: productIds.tea, quantity: 1 }],
        promoCode: "  ",
      }).promoCode,
    ).toBeUndefined();
  });

  it("rounds percentage discounts to two AED decimal places without floating-point math", () => {
    expect(formatMinorUnits(decimalToMinorUnits("50.00"))).toBe("50.00");
    expect(percentageToBasisPoints("10.25")).toBe(1025n);
    expect(calculatePercentageAmount(5n, 1000n)).toBe(1n);
    expect(formatMinorUnits(calculatePromoDiscount(1234n, 12.5))).toBe("1.54");
  });
});

describe("promo validation rules", () => {
  it("returns a meaningful invalid-promo error", () => {
    expectApiError(() => assertPromoAvailable(null), "PROMO_INVALID");
  });

  it("returns a meaningful inactive-promo error", () => {
    expectApiError(
      () => assertPromoAvailable({ ...availablePromo, is_active: false }),
      "PROMO_INACTIVE",
    );
  });

  it("returns a usage-limit error after the maximum use count is reached", () => {
    expectApiError(
      () => assertPromoAvailable({ ...availablePromo, used_count: 1 }),
      "PROMO_USAGE_LIMIT_REACHED",
    );
  });

  it("validates without consuming or mutating promo usage", () => {
    const promo = { ...availablePromo };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(assertPromoAvailable(promo)).toBe(promo);
    }
    expect(promo.used_count).toBe(0);
  });

  it("normalizes admin promo codes and enforces percentage bounds", () => {
    const created = createPromoCodeSchema.parse({
      code: " spring10 ",
      discountPercentage: 10.25,
      maxUses: 25,
    });
    expect(created).toEqual({
      code: "SPRING10",
      discountPercentage: 10.25,
      maxUses: 25,
      isActive: true,
    });
    expect(
      createPromoCodeSchema.safeParse({
        code: "BAD100",
        discountPercentage: 100.01,
        maxUses: 1,
      }).success,
    ).toBe(false);
  });
});

describe("admin bearer-token authorization", () => {
  it("parses bearer tokens without trusting arbitrary authorization headers", () => {
    expect(getBearerToken(requestWithToken("token-value"))).toBe("token-value");
    expect(getBearerToken(new Request("http://localhost"))).toBeNull();
    expect(
      getBearerToken(new Request("http://localhost", { headers: { authorization: "Basic token" } })),
    ).toBeNull();
  });

  it("rejects unauthenticated requests with 401", async () => {
    const verifyAccessToken = vi.fn(async () => null);
    const hasAdminRecord = vi.fn(async () => false);
    await expect(
      requireAdmin(requestWithToken(), { verifyAccessToken, hasAdminRecord }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    expect(verifyAccessToken).not.toHaveBeenCalled();
  });

  it("rejects invalid tokens with 401 and authenticated non-admins with 403", async () => {
    await expect(
      requireAdmin(requestWithToken("invalid"), {
        verifyAccessToken: async () => null,
        hasAdminRecord: async () => false,
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });

    await expect(
      requireAdmin(requestWithToken("valid"), {
        verifyAccessToken: async () => "user-id",
        hasAdminRecord: async () => false,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("authorizes a verified user with a server-controlled admin record", async () => {
    await expect(
      requireAdmin(requestWithToken("valid"), {
        verifyAccessToken: async () => "admin-user-id",
        hasAdminRecord: async (userId) => userId === "admin-user-id",
      }),
    ).resolves.toEqual({ userId: "admin-user-id" });
  });
});
