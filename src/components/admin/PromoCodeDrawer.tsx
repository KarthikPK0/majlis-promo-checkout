"use client";

import { useEffect, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLanguage } from "@/components/providers/LanguageProvider";

export type PromoCodeFormState = {
  code: string;
  discountPercentage: string;
  maxUses: string;
  isActive: boolean;
};

type PromoCodeDrawerProps = {
  open: boolean;
  isEditing: boolean;
  form: PromoCodeFormState;
  loading: boolean;
  error: string | null;
  onChange: (next: PromoCodeFormState) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
};

export function PromoCodeDrawer({
  open,
  isEditing,
  form,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: PromoCodeDrawerProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, loading, onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          {/* Semi-transparent backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={() => {
              if (!loading) onClose();
            }}
            className="fixed inset-0 bg-espresso/45 backdrop-blur-[1px]"
          />

          {/* Right-side slide-over drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 right-0 flex h-full w-full max-w-[480px] flex-col border-l border-gold/50 bg-ivory shadow-2xl"
          >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-white/80 px-6 py-5">
          <h2
            id="promo-drawer-title"
            className="font-serif text-2xl font-semibold text-espresso"
          >
            {isEditing ? t.editPromoTitle : t.createPromoTitle}
          </h2>
          <button
            type="button"
            aria-label={t.cancelButton}
            disabled={loading}
            onClick={onClose}
            className="rounded-full p-2 text-espresso/60 transition-colors hover:bg-espresso/5 hover:text-espresso disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Form body + footer */}
        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="flex-1 space-y-5 px-6 py-6">
            <div>
              <label
                htmlFor="promo-form-code"
                className="block text-xs font-medium uppercase tracking-wider text-espresso/75"
              >
                {t.codeFieldLabel}
              </label>
              <input
                id="promo-form-code"
                type="text"
                required
                dir="ltr"
                maxLength={32}
                value={form.code}
                onChange={(e) =>
                  onChange({ ...form, code: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-espresso/20 bg-white px-3.5 py-2.5 text-sm font-mono uppercase text-espresso focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <p className="mt-1.5 text-[11px] text-espresso/55">
                {t.codeFieldHint}
              </p>
            </div>

            <div>
              <label
                htmlFor="promo-form-discount"
                className="block text-xs font-medium uppercase tracking-wider text-espresso/75"
              >
                {t.discountFieldLabel}
              </label>
              <input
                id="promo-form-discount"
                type="number"
                required
                min="0.01"
                max="100"
                step="0.01"
                dir="ltr"
                value={form.discountPercentage}
                onChange={(e) =>
                  onChange({ ...form, discountPercentage: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-espresso/20 bg-white px-3.5 py-2.5 text-sm tabular-nums text-espresso focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div>
              <label
                htmlFor="promo-form-max-uses"
                className="block text-xs font-medium uppercase tracking-wider text-espresso/75"
              >
                {t.maxUsesFieldLabel}
              </label>
              <input
                id="promo-form-max-uses"
                type="number"
                required
                min="1"
                step="1"
                dir="ltr"
                value={form.maxUses}
                onChange={(e) =>
                  onChange({ ...form, maxUses: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-espresso/20 bg-white px-3.5 py-2.5 text-sm tabular-nums text-espresso focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <input
                id="promo-form-active"
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  onChange({ ...form, isActive: e.target.checked })
                }
                className="h-4 w-4 rounded border-espresso/30 text-espresso focus:ring-gold"
              />
              <label
                htmlFor="promo-form-active"
                className="text-sm font-medium text-espresso"
              >
                {t.activeFieldLabel}
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </p>
            )}
          </div>

          {/* Sticky bottom footer */}
          <div className="border-t border-espresso/10 bg-white/80 px-6 py-4">
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12 }}
              disabled={loading}
              className="w-full rounded-xl bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-espresso/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? t.savingPromoButton : t.savePromoButton}
            </motion.button>
          </div>
        </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
