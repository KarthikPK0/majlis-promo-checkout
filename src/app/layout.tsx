import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Al-Majlis | Specialty Coffee & Checkout",
  description:
    "Curated cafe menu and promo checkout experience for Al-Majlis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body
        className={`${cormorant.variable} ${inter.variable} min-h-screen bg-ivory font-sans text-espresso antialiased`}
      >
        <LanguageProvider>
          <SiteHeader />
          <main>{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}
