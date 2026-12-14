"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckoutPanelSkeleton,
  ProductCardSkeleton,
} from "@/components/checkout/CheckoutSkeletons";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  getLocalizedProduct,
  translateApiError,
} from "@/lib/i18n/translations";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { OrderDetails } from "@/types/order";
import type { PromoValidationData } from "@/types/promo-code";

type MenuProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
};

type CartItem = {
  productId: string;
  quantity: number;
};

type ApiErrorEnvelope = {
  success: false;
  error?: {
    code?: string;
    message?: string;
  };
};

type PromoValidateResponse =
  | { success: true; data: PromoValidationData }
  | ApiErrorEnvelope;

type OrderCreateResponse =
  | { success: true; data: OrderDetails }
  | ApiErrorEnvelope;

const CART_STORAGE_KEY = "majlis_cart_v1";
const PROMO_CODE_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatAedFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function priceToCents(price: number): number {
  return Math.round(Number(price) * 100);
}

function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: CartItem[] = [];
    for (const entry of parsed) {
      if (
        typeof entry === "object" &&
        entry !== null &&
        "productId" in entry &&
        "quantity" in entry &&
        typeof entry.productId === "string" &&
        UUID_PATTERN.test(entry.productId) &&
        typeof entry.quantity === "number" &&
        Number.isInteger(entry.quantity) &&
        entry.quantity >= 1 &&
        entry.quantity <= 99 &&
        !seen.has(entry.productId)
      ) {
        seen.add(entry.productId);
        valid.push({ productId: entry.productId, quantity: entry.quantity });
        if (valid.length >= 50) break;
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function CheckoutExperience() {
  const { lang, t } = useLanguage();

  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationData | null>(
    null,
  );
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDetails | null>(
    null,
  );

  const loadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, is_active")
        .eq("is_active", true)
        .order("id", { ascending: true });

      if (error) {
        throw error;
      }

      const activeProducts: MenuProduct[] = (data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        is_active: row.is_active,
      }));
      setProducts(activeProducts);
    } catch {
      setMenuError(t.menuError);
    } finally {
      setMenuLoading(false);
    }
  }, [t.menuError]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      setCart(parseStoredCart(saved));
    } catch {
      // Ignore storage errors
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, cartHydrated]);

  const productMap = useMemo(() => {
    const map = new Map<string, MenuProduct>();
    for (const p of products) {
      map.set(p.id, p);
    }
    return map;
  }, [products]);

  // Remove any cart items whose products are no longer active once menu loads
  useEffect(() => {
    if (menuLoading || menuError || products.length === 0) return;
    setCart((prev) => {
      const filtered = prev.filter((item) => productMap.has(item.productId));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [menuLoading, menuError, products.length, productMap]);

  const cartQuantityByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [cart]);

  const subtotalCents = useMemo(() => {
    let sum = 0;
    for (const item of cart) {
      const product = productMap.get(item.productId);
      if (product) {
        sum += priceToCents(product.price) * item.quantity;
      }
    }
    return sum;
  }, [cart, productMap]);

  const validatePromoWithServer = useCallback(
    async (code: string, items: CartItem[]) => {
      if (items.length === 0) {
        setAppliedPromo(null);
        return;
      }

      setPromoLoading(true);
      setPromoError(null);
      try {
        const res = await fetch("/api/promo-codes/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, items }),
        });

        const payload = (await res.json()) as PromoValidateResponse;
        if (!res.ok || !payload.success) {
          const err = !payload.success ? payload.error : undefined;
          setAppliedPromo(null);
          setPromoError(translateApiError(err?.code, lang));
          return;
        }

        if (Number(payload.data.discountAmount) <= 0) {
          setAppliedPromo(null);
          setPromoError(t.zeroDiscountError);
          return;
        }

        setAppliedPromo(payload.data);
        setPromoInput(payload.data.promo.code);
      } catch {
        setAppliedPromo(null);
        setPromoError(t.genericError);
      } finally {
        setPromoLoading(false);
      }
    },
    [lang, t.genericError, t.zeroDiscountError],
  );

  // Keep applied promo quote synchronized if cart quantities change
  useEffect(() => {
    if (!appliedPromo) return;
    if (cart.length === 0) {
      setAppliedPromo(null);
      setPromoError(null);
      return;
    }
    const localSubtotal = formatAedFromCents(subtotalCents);
    if (appliedPromo.subtotal !== localSubtotal) {
      void validatePromoWithServer(appliedPromo.promo.code, cart);
    }
  }, [appliedPromo, cart, subtotalCents, validatePromoWithServer]);

  const handleAddProduct = (productId: string) => {
    setOrderError(null);
    setConfirmedOrder(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        if (existing.quantity >= 99) return prev;
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      if (prev.length >= 50) return prev;
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setOrderError(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = Math.min(99, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string) => {
    setOrderError(null);
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
    setAppliedPromo(null);
    setPromoError(null);
    setOrderError(null);
  };

  const handleApplyPromoSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setOrderError(null);
    const normalized = promoInput.trim().toUpperCase();
    if (!PROMO_CODE_PATTERN.test(normalized)) {
      setPromoError(t.invalidPromoInput);
      return;
    }
    await validatePromoWithServer(normalized, cart);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoError(null);
    setPromoInput("");
    setOrderError(null);
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0 || orderLoading) return;
    setOrderLoading(true);
    setOrderError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          ...(appliedPromo ? { promoCode: appliedPromo.promo.code } : {}),
        }),
      });

      const payload = (await res.json()) as OrderCreateResponse;
      if (!res.ok || !payload.success) {
        const err = !payload.success ? payload.error : undefined;
        const message = translateApiError(err?.code, lang);
        setOrderError(message);

        if (err?.code?.startsWith("PROMO_")) {
          setAppliedPromo(null);
        }
        if (err?.code === "CHECKOUT_REQUOTE_REQUIRED") {
          void loadMenu();
          if (appliedPromo) {
            void validatePromoWithServer(appliedPromo.promo.code, cart);
          }
        }
        return;
      }

      setConfirmedOrder(payload.data);
      setCart([]);
      setAppliedPromo(null);
      setPromoInput("");
      setPromoError(null);
    } catch {
      setOrderError(t.genericError);
    } finally {
      setOrderLoading(false);
    }
  };

  const handleStartNewOrder = () => {
    setConfirmedOrder(null);
    setOrderError(null);
    setPromoError(null);
  };

  const displaySubtotal = appliedPromo
    ? appliedPromo.subtotal
    : formatAedFromCents(subtotalCents);
  const displayDiscount = appliedPromo ? appliedPromo.discountAmount : "0.00";
  const displayTotal = appliedPromo
    ? appliedPromo.total
    : formatAedFromCents(subtotalCents);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Hero Banner */}
      <section className="mb-10 border-b border-espresso/10 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-gold">
          {t.heroEyebrow}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-espresso sm:text-5xl">
          {t.heroTitle}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-espresso/75">
          {t.heroSubtitle}
        </p>
      </section>

      {confirmedOrder ? (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="mx-auto max-w-2xl rounded-2xl border border-gold/50 bg-white/80 p-6 shadow-sm sm:p-10"
        >
          <div className="border-b border-espresso/10 pb-6">
            <span className="inline-flex items-center rounded-full border border-gold/60 bg-gold/15 px-3 py-1 text-xs font-medium uppercase tracking-wider text-espresso">
              {t.orderSuccessEyebrow}
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-espresso">
              {t.orderSuccessTitle}
            </h2>
            <p className="mt-1 text-sm text-espresso/70">
              {t.orderSuccessSubtitle}
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.05, ease: "easeOut" }}
          >
            <dl className="mt-6 grid grid-cols-1 gap-4 border-b border-espresso/10 pb-6 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-espresso/60">{t.orderIdLabel}</dt>
              <dd className="mt-1 font-mono text-xs font-medium text-espresso break-all">
                {confirmedOrder.id}
              </dd>
            </div>
            <div>
              <dt className="text-espresso/60">{t.orderStatusLabel}</dt>
              <dd className="mt-1 font-medium capitalize text-espresso">
                {confirmedOrder.status === "placed"
                  ? t.orderStatusPlaced
                  : confirmedOrder.status}
              </dd>
            </div>
            <div>
              <dt className="text-espresso/60">{t.orderDateLabel}</dt>
              <dd className="mt-1 font-medium text-espresso">
                {new Date(confirmedOrder.createdAt).toLocaleString(
                  lang === "ar" ? "ar-AE" : "en-AE",
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <h3 className="font-serif text-xl font-semibold text-espresso">
              {t.orderItemsHeading}
            </h3>
            <ul className="mt-4 divide-y divide-espresso/10">
              {confirmedOrder.items.map((item) => {
                const localized = getLocalizedProduct(
                  { name: item.productName, description: null },
                  lang,
                );
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-espresso">
                        {localized.name}
                      </p>
                      <p className="text-xs text-espresso/60">
                        {item.quantity} × {t.currency} {item.unitPrice}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums text-espresso">
                      {t.currency} {item.lineTotal}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 space-y-2 border-t border-espresso/10 pt-5 text-sm">
            <div className="flex justify-between text-espresso/80">
              <span>{t.subtotalLabel}</span>
              <span className="tabular-nums">
                {t.currency} {confirmedOrder.subtotal}
              </span>
            </div>
            {confirmedOrder.promo && (
              <div className="flex justify-between text-emerald-800">
                <span>
                  {t.discountLabel} ({confirmedOrder.promo.code} ·{" "}
                  {confirmedOrder.promo.discountPercentage}%)
                </span>
                <span className="tabular-nums">
                  -{t.currency} {confirmedOrder.discountAmount}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-espresso/10 pt-3 text-base font-semibold text-espresso">
              <span>{t.totalLabel}</span>
              <span className="tabular-nums">
                {t.currency} {confirmedOrder.total}
              </span>
            </div>
          </div>
          </motion.div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.12 }}
            onClick={handleStartNewOrder}
            className="mt-8 w-full rounded-xl bg-espresso px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-espresso/90"
          >
            {t.startNewOrder}
          </motion.button>
        </motion.section>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Menu Column */}
          <section className="lg:col-span-7">
            <div className="mb-6">
              <h2 className="font-serif text-3xl font-semibold text-espresso">
                {t.menuHeading}
              </h2>
              <p className="mt-1 text-sm text-espresso/70">
                {t.menuSubheading}
              </p>
            </div>

            {menuLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-busy="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
                <p className="sr-only">{t.menuLoading}</p>
              </div>
            ) : menuError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50/80 p-6 text-sm text-red-900">
                <p>{menuError}</p>
                <button
                  type="button"
                  onClick={() => void loadMenu()}
                  className="mt-4 rounded-lg bg-espresso px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-espresso/90"
                >
                  {t.menuRetry}
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-espresso/10 bg-white/60 p-8 text-center text-sm text-espresso/70">
                {t.menuEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {products.map((product, idx) => {
                  const localized = getLocalizedProduct(product, lang);
                  const qtyInCart = cartQuantityByProduct.get(product.id) ?? 0;

                  return (
                    <motion.article
                      key={product.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(idx * 0.03, 0.18),
                        ease: "easeOut",
                      }}
                      whileHover={{ y: -2 }}
                      className="flex flex-col justify-between rounded-2xl border border-espresso/10 bg-white/80 p-5 shadow-sm transition-colors transition-shadow hover:border-gold/70 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-serif text-2xl font-semibold leading-snug text-espresso">
                            {localized.name}
                          </h3>
                          <span className="shrink-0 rounded-full bg-ivory px-2.5 py-1 text-xs font-semibold tabular-nums text-espresso ring-1 ring-espresso/10">
                            {t.currency} {product.price.toFixed(2)}
                          </span>
                        </div>
                        {localized.description && (
                          <p className="mt-2 text-sm leading-relaxed text-espresso/70">
                            {localized.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 pt-3 border-t border-espresso/5">
                        {qtyInCart > 0 ? (
                          <span className="text-xs font-medium text-gold">
                            {qtyInCart} {t.inCartLabel}
                          </span>
                        ) : (
                          <span />
                        )}
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          transition={{ duration: 0.12 }}
                          onClick={() => handleAddProduct(product.id)}
                          disabled={qtyInCart >= 99}
                          className="rounded-xl bg-espresso px-4 py-2 text-xs font-medium tracking-wide text-ivory transition-colors hover:bg-espresso/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {t.addToOrder}
                        </motion.button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Checkout / Cart Column */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-2xl border border-espresso/15 bg-white/90 p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-espresso/10 pb-4">
                <h2 className="font-serif text-2xl font-semibold text-espresso">
                  {t.cartHeading}
                </h2>
                {!menuLoading && cartHydrated && cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="text-xs font-medium text-espresso/60 underline-offset-4 hover:text-espresso hover:underline"
                  >
                    {t.clearCart}
                  </button>
                )}
              </div>

              {menuLoading || !cartHydrated ? (
                <div className="pt-2" aria-busy="true">
                  <CheckoutPanelSkeleton />
                  <p className="sr-only">{t.menuLoading}</p>
                </div>
              ) : menuError ? (
                <div className="py-10 text-center text-sm text-espresso/70">
                  {t.menuError}
                </div>
              ) : cart.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-serif text-xl font-medium text-espresso">
                    {t.cartEmptyTitle}
                  </p>
                  <p className="mt-2 text-sm text-espresso/65">
                    {t.cartEmptyBody}
                  </p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-espresso/10">
                    <AnimatePresence initial={false}>
                      {cart.map((item) => {
                        const product = productMap.get(item.productId);
                        if (!product) return null;
                        const localized = getLocalizedProduct(product, lang);
                        const lineCents =
                          priceToCents(product.price) * item.quantity;

                        return (
                          <motion.li
                            key={item.productId}
                            layout="position"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className="flex items-center justify-between gap-3 py-4"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-espresso">
                                {localized.name}
                              </p>
                              <p className="mt-0.5 text-xs tabular-nums text-espresso/60">
                                {t.currency} {product.price.toFixed(2)}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center rounded-lg border border-espresso/15 bg-ivory">
                                <button
                                  type="button"
                                  aria-label={t.decreaseQty}
                                  onClick={() =>
                                    handleUpdateQuantity(item.productId, -1)
                                  }
                                  className="px-2.5 py-1 text-sm font-medium text-espresso hover:bg-espresso/5"
                                >
                                  −
                                </button>
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.span
                                    key={item.quantity}
                                    initial={{ opacity: 0.5, scale: 0.88 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.15 }}
                                    className="min-w-[2rem] text-center text-xs font-semibold tabular-nums text-espresso"
                                  >
                                    {item.quantity}
                                  </motion.span>
                                </AnimatePresence>
                                <button
                                  type="button"
                                  aria-label={t.increaseQty}
                                  onClick={() =>
                                    handleUpdateQuantity(item.productId, 1)
                                  }
                                  disabled={item.quantity >= 99}
                                  className="px-2.5 py-1 text-sm font-medium text-espresso hover:bg-espresso/5 disabled:opacity-40"
                                >
                                  +
                                </button>
                              </div>

                              <span className="w-20 text-end text-sm font-medium tabular-nums text-espresso">
                                {t.currency} {formatAedFromCents(lineCents)}
                              </span>

                              <button
                                type="button"
                                aria-label={t.removeItem}
                                onClick={() => handleRemoveItem(item.productId)}
                                className="rounded p-1 text-xs text-espresso/45 transition-colors hover:bg-red-50 hover:text-red-700"
                              >
                                ✕
                              </button>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>

                  {/* Promo Code Section */}
                  <div className="mt-4 border-t border-espresso/10 pt-5">
                    <label
                      htmlFor="promo-code-input"
                      className="block text-xs font-medium uppercase tracking-wider text-espresso/70"
                    >
                      {t.promoLabel}
                    </label>

                    <AnimatePresence mode="wait" initial={false}>
                      {appliedPromo ? (
                        <motion.div
                          key="promo-applied"
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          className="mt-2 flex items-center justify-between rounded-xl border border-gold/70 bg-gold/10 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-espresso px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
                              {t.promoAppliedBadge}
                            </span>
                            <span className="font-mono text-sm font-semibold text-espresso">
                              {appliedPromo.promo.code}
                            </span>
                            <span className="text-xs text-espresso/75">
                              (-{appliedPromo.promo.discountPercentage}%)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemovePromo}
                            className="text-xs font-medium text-espresso/75 underline-offset-4 hover:text-espresso hover:underline"
                          >
                            {t.removePromo}
                          </button>
                        </motion.div>
                      ) : (
                        <motion.form
                          key="promo-form"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          onSubmit={(e) => void handleApplyPromoSubmit(e)}
                          className="mt-2 flex gap-2"
                        >
                          <input
                            id="promo-code-input"
                            type="text"
                            value={promoInput}
                            onChange={(e) => {
                              setPromoInput(e.target.value);
                              if (promoError) setPromoError(null);
                            }}
                            placeholder={t.promoPlaceholder}
                            autoComplete="off"
                            dir="ltr"
                            className="min-w-0 flex-1 rounded-xl border border-espresso/20 bg-ivory px-3.5 py-2 text-sm uppercase text-espresso placeholder:normal-case placeholder:text-espresso/40 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                          />
                          <motion.button
                            type="submit"
                            whileTap={{ scale: 0.97 }}
                            transition={{ duration: 0.12 }}
                            disabled={promoLoading || !promoInput.trim()}
                            className="shrink-0 rounded-xl border border-espresso bg-ivory px-4 py-2 text-sm font-medium text-espresso transition-colors hover:bg-espresso hover:text-ivory disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {promoLoading ? t.applyingPromo : t.applyPromo}
                          </motion.button>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <AnimatePresence>
                      {promoError && (
                        <motion.p
                          key={promoError}
                          role="alert"
                          initial={{ opacity: 0, x: 0 }}
                          animate={{ opacity: 1, x: [0, -4, 4, -2, 2, 0] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.28 }}
                          className="mt-2 text-xs font-medium text-red-700"
                        >
                          {promoError}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Totals */}
                  <div className="mt-5 space-y-2.5 border-t border-espresso/10 pt-5 text-sm">
                    <div className="flex justify-between text-espresso/80">
                      <span>{t.subtotalLabel}</span>
                      <motion.span
                        key={displaySubtotal}
                        initial={{ opacity: 0.65 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.18 }}
                        className="tabular-nums"
                      >
                        {t.currency} {displaySubtotal}
                      </motion.span>
                    </div>

                    <AnimatePresence initial={false}>
                      {appliedPromo && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="flex justify-between overflow-hidden text-emerald-800"
                        >
                          <span>
                            {t.discountLabel} ({appliedPromo.promo.code})
                          </span>
                          <motion.span
                            key={displayDiscount}
                            initial={{ opacity: 0.65 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.18 }}
                            className="tabular-nums"
                          >
                            -{t.currency} {displayDiscount}
                          </motion.span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex justify-between border-t border-espresso/10 pt-3 text-base font-semibold text-espresso">
                      <span>{t.totalLabel}</span>
                      <motion.span
                        key={displayTotal}
                        initial={{ opacity: 0.65 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.18 }}
                        className="tabular-nums"
                      >
                        {t.currency} {displayTotal}
                      </motion.span>
                    </div>
                  </div>

                  {orderError && (
                    <div
                      role="alert"
                      className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                    >
                      {orderError}
                    </div>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    onClick={() => void handlePlaceOrder()}
                    disabled={orderLoading || promoLoading}
                    className="mt-6 w-full rounded-xl bg-espresso px-5 py-3.5 text-sm font-medium tracking-wide text-ivory transition-colors hover:bg-espresso/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {orderLoading ? t.placingOrder : t.placeOrder}
                  </motion.button>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
