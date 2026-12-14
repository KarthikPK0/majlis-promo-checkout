import { z } from "zod";
import { promoCodeSchema } from "@/lib/validations/checkout";

const discountPercentageSchema = z
  .number()
  .finite()
  .gt(0)
  .max(100)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8, {
    message: "Discount percentage may have at most two decimal places.",
  });

const maxUsesSchema = z.number().int().min(1).max(1_000_000);

export const createPromoCodeSchema = z
  .object({
    code: promoCodeSchema,
    discountPercentage: discountPercentageSchema,
    maxUses: maxUsesSchema,
    isActive: z.boolean().default(true),
  })
  .strict();

export const updatePromoCodeSchema = z
  .object({
    code: promoCodeSchema.optional(),
    discountPercentage: discountPercentageSchema.optional(),
    maxUses: maxUsesSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one promo-code field must be provided.",
  });

export type CreatePromoCodeInput = z.infer<typeof createPromoCodeSchema>;
export type UpdatePromoCodeInput = z.infer<typeof updatePromoCodeSchema>;
