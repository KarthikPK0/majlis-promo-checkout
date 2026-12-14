export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PromoCodeRow = {
  id: string;
  code: string;
  discount_percentage: number;
  max_uses: number;
  used_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type OrderRow = {
  id: string;
  subtotal: number;
  discount_amount: number;
  total: number;
  promo_code_id: string | null;
  status: string;
  created_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type PromoRedemptionRow = {
  id: string;
  promo_code_id: string;
  order_id: string;
  discount_amount: number;
  redeemed_at: string;
};

export type AdminUserRow = {
  id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      products: TableDefinition<
        ProductRow,
        Pick<ProductRow, "name" | "price"> & Partial<Omit<ProductRow, "name" | "price">>,
        Partial<ProductRow>
      >;
      promo_codes: TableDefinition<
        PromoCodeRow,
        Pick<PromoCodeRow, "code" | "discount_percentage" | "max_uses"> &
          Partial<Omit<PromoCodeRow, "code" | "discount_percentage" | "max_uses">>,
        Partial<PromoCodeRow>
      >;
      orders: TableDefinition<
        OrderRow,
        Pick<OrderRow, "subtotal" | "discount_amount" | "total"> &
          Partial<Omit<OrderRow, "subtotal" | "discount_amount" | "total">>,
        Partial<OrderRow>
      >;
      order_items: TableDefinition<
        OrderItemRow,
        Pick<OrderItemRow, "order_id" | "product_id" | "product_name" | "unit_price" | "quantity" | "line_total"> &
          Partial<Pick<OrderItemRow, "id">>,
        Partial<OrderItemRow>
      >;
      promo_redemptions: TableDefinition<
        PromoRedemptionRow,
        Pick<PromoRedemptionRow, "promo_code_id" | "order_id" | "discount_amount"> &
          Partial<Pick<PromoRedemptionRow, "id" | "redeemed_at">>,
        Partial<PromoRedemptionRow>
      >;
      admin_users: TableDefinition<
        AdminUserRow,
        Pick<AdminUserRow, "id"> & Partial<Pick<AdminUserRow, "created_at">>,
        Partial<AdminUserRow>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      create_order_with_promo: {
        Args: {
          p_items: Json;
          p_promo_code: string | null;
          p_expected_subtotal: string;
          p_expected_discount: string;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
