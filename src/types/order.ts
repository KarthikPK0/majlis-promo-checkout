import type { PromoSummary } from "@/types/promo-code";

export type OrderItemDetails = {
  id: string;
  productId: string;
  productName: string;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
};

export type OrderDetails = {
  id: string;
  status: string;
  subtotal: string;
  discountAmount: string;
  total: string;
  currency: "AED";
  promo: PromoSummary | null;
  items: OrderItemDetails[];
  createdAt: string;
};
