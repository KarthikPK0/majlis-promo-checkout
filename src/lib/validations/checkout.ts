import { z } from "zod";

export const promoCodeSchema = z
  .string()
  .trim()
  .min(1, "Promo code is required.")
  .max(32, "Promo code must be at most 32 characters.")
  .transform((code) => code.toUpperCase())
  .pipe(z.string().regex(/^[A-Z0-9][A-Z0-9_-]*$/, "Promo code contains unsupported characters."));

export const cartItemSchema = z
  .object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(99),
  })
  .strict();

export const itemsSchema = z
  .array(cartItemSchema)
  .min(1, "Cart must contain at least one item.")
  .max(50, "Cart may contain at most 50 distinct items.")
  .superRefine((items, context) => {
    const ids = new Set<string>();
    items.forEach((item, index) => {
      if (ids.has(item.productId)) {
        context.addIssue({
          code: "custom",
          path: [index, "productId"],
          message: "A product may appear only once; combine its quantity.",
        });
      }
      ids.add(item.productId);
    });
  });

const optionalPromoCodeSchema = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  promoCodeSchema.optional(),
);

export const validatePromoRequestSchema = z
  .object({ code: promoCodeSchema, items: itemsSchema })
  .strict();

export const createOrderRequestSchema = z
  .object({ items: itemsSchema, promoCode: optionalPromoCodeSchema })
  .strict();

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type ValidatePromoRequest = z.infer<typeof validatePromoRequestSchema>;
export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>;
