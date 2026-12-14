export type PromoSummary = {
  code: string;
  discountPercentage: number;
  discountAmount: string;
};

export type PromoValidationData = {
  subtotal: string;
  discountAmount: string;
  total: string;
  currency: "AED";
  promo: {
    code: string;
    discountPercentage: number;
  };
};

export type AdminPromoCode = {
  id: string;
  code: string;
  discountPercentage: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
