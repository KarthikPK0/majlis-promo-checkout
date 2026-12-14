"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { motion } from "framer-motion";
import {
  AdminAuthSkeleton,
  PromoCodeCardSkeleton,
} from "@/components/admin/AdminSkeletons";
import {
  PromoCodeDrawer,
  type PromoCodeFormState,
} from "@/components/admin/PromoCodeDrawer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { translateApiError } from "@/lib/i18n/translations";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { AdminPromoCode } from "@/types/promo-code";

type ApiErrorEnvelope = {
  success: false;
  error?: {
    code?: string;
    message?: string;
  };
};

type AdminPromoListResponse =
  | { success: true; data: { promoCodes: AdminPromoCode[] } }
  | ApiErrorEnvelope;

type AdminPromoMutationResponse =
  | { success: true; data: { promoCode: AdminPromoCode } }
  | ApiErrorEnvelope;

const PROMO_CODE_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

const emptyForm: PromoCodeFormState = {
  code: "",
  discountPercentage: "10",
  maxUses: "25",
  isActive: true,
};

export function AdminDashboard() {
  const { lang, t } = useLanguage();

  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [promoCodes, setPromoCodes] = useState<AdminPromoCode[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PromoCodeFormState>(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchPromoCodes = useCallback(
    async (accessToken: string) => {
      setListLoading(true);
      setListError(null);
      setUnauthorized(false);

      try {
        const res = await fetch("/api/admin/promo-codes", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        const payload = (await res.json()) as AdminPromoListResponse;

        if (!res.ok || !payload.success) {
          const err = !payload.success ? payload.error : undefined;
          if (res.status === 401 || res.status === 403) {
            setUnauthorized(true);
            setPromoCodes([]);
            return;
          }
          setListError(translateApiError(err?.code, lang));
          return;
        }

        setPromoCodes(payload.data.promoCodes);
      } catch {
        setListError(t.genericError);
      } finally {
        setListLoading(false);
      }
    },
    [lang, t.genericError],
  );

  useEffect(() => {
    if (session?.access_token) {
      void fetchPromoCodes(session.access_token);
    } else {
      setPromoCodes([]);
      setUnauthorized(false);
      setListError(null);
    }
  }, [session?.access_token, fetchPromoCodes]);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (authLoading) return;

    setAuthLoading(true);
    setAuthError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        setAuthError(
          msg.includes("invalid login credentials") ||
            msg.includes("invalid credentials")
            ? t.authInvalidCredentials
            : t.authSignInFailed,
        );
      } else {
        setPassword("");
      }
    } catch {
      setAuthError(t.genericError);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setFormOpen(false);
    setEditingId(null);
    setFeedback(null);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setFeedback(null);
    setFormOpen(true);
  };

  const openEditForm = (promo: AdminPromoCode) => {
    setEditingId(promo.id);
    setForm({
      code: promo.code,
      discountPercentage: String(promo.discountPercentage),
      maxUses: String(promo.maxUses),
      isActive: promo.isActive,
    });
    setFormError(null);
    setFeedback(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session?.access_token || formLoading) return;

    const normalizedCode = form.code.trim().toUpperCase();
    const discount = Number(form.discountPercentage);
    const maxUses = Number(form.maxUses);

    if (
      !PROMO_CODE_PATTERN.test(normalizedCode) ||
      !Number.isFinite(discount) ||
      discount <= 0 ||
      discount > 100 ||
      Math.round(discount * 100) !== discount * 100 ||
      !Number.isInteger(maxUses) ||
      maxUses < 1
    ) {
      setFormError(t.invalidAdminForm);
      return;
    }

    setFormLoading(true);
    setFormError(null);
    setFeedback(null);

    try {
      const url = editingId
        ? `/api/admin/promo-codes/${editingId}`
        : "/api/admin/promo-codes";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          code: normalizedCode,
          discountPercentage: discount,
          maxUses,
          isActive: form.isActive,
        }),
      });

      const payload = (await res.json()) as AdminPromoMutationResponse;
      if (!res.ok || !payload.success) {
        const err = !payload.success ? payload.error : undefined;
        setFormError(translateApiError(err?.code, lang));
        return;
      }

      if (editingId) {
        setFeedback(t.promoUpdatedSuccess);
      } else {
        setFeedback(t.promoCreatedSuccess);
      }
      setFormOpen(false);
      setEditingId(null);
      await fetchPromoCodes(session.access_token);
    } catch {
      setFormError(t.genericError);
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleActive = async (promo: AdminPromoCode) => {
    if (!session?.access_token || togglingId) return;
    setTogglingId(promo.id);
    setListError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/promo-codes/${promo.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          isActive: !promo.isActive,
        }),
      });

      const payload = (await res.json()) as AdminPromoMutationResponse;
      if (!res.ok || !payload.success) {
        const err = !payload.success ? payload.error : undefined;
        setListError(translateApiError(err?.code, lang));
        return;
      }

      const updated = payload.data.promoCode;
      setPromoCodes((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setFeedback(t.promoUpdatedSuccess);
    } catch {
      setListError(t.genericError);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <section className="mb-10 border-b border-espresso/10 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-gold">
          {t.adminEyebrow}
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-espresso sm:text-5xl">
              {t.adminTitle}
            </h1>
            <p className="mt-2 text-base text-espresso/75">{t.adminSubtitle}</p>
          </div>
          {session && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-espresso/65">
                {t.adminSignedInAs}{" "}
                <strong className="font-medium text-espresso">
                  {session.user.email}
                </strong>
              </span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.12 }}
                onClick={() => void handleSignOut()}
                className="rounded-full border border-espresso/20 bg-white px-4 py-1.5 text-xs font-medium text-espresso transition-colors hover:border-espresso hover:bg-espresso hover:text-ivory"
              >
                {t.signOutButton}
              </motion.button>
            </div>
          )}
        </div>
      </section>

      {!authReady ? (
        <div aria-busy="true">
          <AdminAuthSkeleton />
          <p className="sr-only">{t.adminLoading}</p>
        </div>
      ) : !session ? (
        <section className="mx-auto max-w-md rounded-2xl border border-espresso/15 bg-white/90 p-6 shadow-sm sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            {t.adminSignInTitle}
          </h2>
          <p className="mt-1 text-sm text-espresso/70">
            {t.adminSignInSubtitle}
          </p>

          <form
            onSubmit={(e) => void handleSignIn(e)}
            className="mt-6 space-y-4"
          >
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium uppercase tracking-wider text-espresso/75"
              >
                {t.emailLabel}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-espresso/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium uppercase tracking-wider text-espresso/75"
              >
                {t.passwordLabel}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-espresso/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            {authError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800"
              >
                {authError}
              </p>
            )}

            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              disabled={authLoading}
              className="w-full rounded-xl bg-espresso px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-espresso/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {authLoading ? t.signingInButton : t.signInButton}
            </motion.button>
          </form>
        </section>
      ) : unauthorized ? (
        <section className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50/80 p-6 text-center sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-red-950">
            {t.adminUnauthorizedTitle}
          </h2>
          <p className="mt-2 text-sm text-red-900/80">
            {t.adminUnauthorizedBody}
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-6 rounded-xl bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-espresso/90"
          >
            {t.signOutButton}
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {feedback && (
                <p className="rounded-full border border-gold/60 bg-gold/15 px-4 py-1.5 text-xs font-medium text-espresso">
                  {feedback}
                </p>
              )}
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={openCreateForm}
              className="rounded-xl bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-espresso/90"
            >
              {t.newPromoButton}
            </motion.button>
          </div>

          <PromoCodeDrawer
            open={formOpen}
            isEditing={Boolean(editingId)}
            form={form}
            loading={formLoading}
            error={formError}
            onChange={setForm}
            onClose={closeForm}
            onSubmit={(e) => void handleFormSubmit(e)}
          />

          {listError && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {listError}
            </div>
          )}

          {listLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <PromoCodeCardSkeleton key={idx} />
              ))}
              <p className="sr-only">{t.adminLoading}</p>
            </div>
          ) : promoCodes.length === 0 ? (
            <div className="rounded-2xl border border-espresso/10 bg-white/70 p-10 text-center text-sm text-espresso/70">
              {t.adminEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {promoCodes.map((promo, idx) => {
                const usageRatio =
                  promo.maxUses > 0
                    ? Math.min(100, (promo.usedCount / promo.maxUses) * 100)
                    : 0;

                return (
                  <motion.article
                    key={promo.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.03, 0.15),
                      ease: "easeOut",
                    }}
                    whileHover={{ y: -2 }}
                    className="flex flex-col justify-between rounded-2xl border border-espresso/15 bg-white/90 p-5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-lg font-semibold tracking-wide text-espresso">
                            {promo.code}
                          </span>
                          <p className="mt-0.5 text-sm font-medium text-gold">
                            {promo.discountPercentage}% {t.discountLabel}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            promo.isActive
                              ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                              : "bg-espresso/5 text-espresso/60 ring-1 ring-espresso/15"
                          }`}
                        >
                          {promo.isActive ? t.statusActive : t.statusInactive}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs text-espresso/75">
                          <span>{t.usageLabel}</span>
                          <span className="font-semibold tabular-nums text-espresso">
                            {promo.usedCount} / {promo.maxUses}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-espresso/10">
                          <div
                            className="h-full rounded-full bg-gold transition-all"
                            style={{ width: `${usageRatio}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-end gap-2 border-t border-espresso/10 pt-4">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ duration: 0.12 }}
                        onClick={() => openEditForm(promo)}
                        className="rounded-lg border border-espresso/20 px-3.5 py-1.5 text-xs font-medium text-espresso transition-colors hover:bg-espresso/5"
                      >
                        {t.editButton}
                      </motion.button>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ duration: 0.12 }}
                        disabled={togglingId === promo.id}
                        onClick={() => void handleToggleActive(promo)}
                        className="rounded-lg border border-gold/70 bg-gold/10 px-3.5 py-1.5 text-xs font-medium text-espresso transition-colors hover:bg-gold/25 disabled:opacity-50"
                      >
                        {promo.isActive
                          ? t.deactivateButton
                          : t.activateButton}
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
