import { ApiError } from "@/lib/api/errors";
import { decimalToMinorUnits, formatMinorUnits } from "@/lib/services/money";
import type { CartItemInput } from "@/lib/validations/checkout";
import type { ProductRow } from "@/types/database.types";

export type PricedCartItem = {
  productId: string;
  productName: string;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
};

export type CartCalculation = {
  subtotal: string;
  subtotalMinorUnits: bigint;
  items: PricedCartItem[];
};

export function calculateCart(
  items: CartItemInput[],
  products: Pick<ProductRow, "id" | "name" | "price" | "is_active">[],
): CartCalculation {
  if (items.length === 0) {
    throw new ApiError("INVALID_REQUEST", "Cart must contain at least one item.", 400);
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  let subtotalMinorUnits = 0n;
  const pricedItems = items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product || !product.is_active) {
      throw new ApiError("PRODUCT_NOT_FOUND", "One or more products are unavailable.", 404);
    }

    const unitPriceMinorUnits = decimalToMinorUnits(product.price);
    const lineTotalMinorUnits = unitPriceMinorUnits * BigInt(item.quantity);
    subtotalMinorUnits += lineTotalMinorUnits;

    return {
      productId: product.id,
      productName: product.name,
      unitPrice: formatMinorUnits(unitPriceMinorUnits),
      quantity: item.quantity,
      lineTotal: formatMinorUnits(lineTotalMinorUnits),
    };
  });

  return {
    subtotal: formatMinorUnits(subtotalMinorUnits),
    subtotalMinorUnits,
    items: pricedItems,
  };
}
