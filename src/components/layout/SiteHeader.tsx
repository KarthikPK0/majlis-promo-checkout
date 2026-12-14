"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function SiteHeader() {
  const pathname = usePathname();
  const { t, toggleLanguage } = useLanguage();

  const isMenuActive = pathname === "/";
  const isAdminActive = pathname.startsWith("/admin");

  return (
    <header className="sticky top-0 z-30 border-b border-espresso/10 bg-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-4 lg:px-8">
        <Link href="/" className="group flex shrink-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-espresso font-serif text-base font-semibold text-gold transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10 sm:text-lg"
          >
            M
          </span>
          <div className="flex flex-col">
            <span className="whitespace-nowrap font-serif text-xl font-semibold tracking-wide text-espresso sm:text-2xl">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] uppercase tracking-[0.18em] text-espresso/60 sm:block">
              {t.brandSubtitle}
            </span>
          </div>
        </Link>

        <nav className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href="/"
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm ${
                isMenuActive
                  ? "bg-espresso text-ivory"
                  : "text-espresso/75 hover:bg-espresso/5 hover:text-espresso"
              }`}
            >
              {t.navMenu}
            </Link>
            <Link
              href="/admin"
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm ${
                isAdminActive
                  ? "bg-espresso text-ivory"
                  : "text-espresso/75 hover:bg-espresso/5 hover:text-espresso"
              }`}
            >
              {t.navAdmin}
            </Link>
          </div>
          <button
            type="button"
            onClick={toggleLanguage}
            className="shrink-0 whitespace-nowrap rounded-full border border-gold/70 bg-ivory px-3 py-1.5 text-xs font-medium text-espresso transition-colors hover:border-gold hover:bg-gold/15 sm:px-3.5 sm:text-sm"
          >
            {t.langSwitchLabel}
          </button>
        </nav>
      </div>
    </header>
  );
}
