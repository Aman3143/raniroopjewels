import type { Metadata } from "next";
import { Cormorant_Garamond, Dancing_Script, Inter } from "next/font/google";
import "./globals.css";
import { buildGlobalMetadata } from "@/lib/seo";
import { StoreProvider } from "@/context/StoreContext";
import { StorefrontProvider } from "@/context/StorefrontContext";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/modals/CartDrawer";
import { WishlistDrawer } from "@/components/modals/WishlistDrawer";
import { ProductQuickViewModal } from "@/components/modals/ProductQuickViewModal";
import { HamperQuoteModal } from "@/components/modals/HamperQuoteModal";
import { CheckoutPreviewModal } from "@/components/modals/CheckoutPreviewModal";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { BackToTopButton } from "@/components/ui/BackToTopButton";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-dancing",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = buildGlobalMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${dancingScript.variable} ${inter.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-ivory font-sans text-slate-900 antialiased selection:bg-champagne/30">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-obsidian focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <StoreProvider>
          <StorefrontProvider>
            <AnnouncementBar />
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />

            {/* Separated Global Modals, Drawers & Notifications */}
            <CartDrawer />
            <WishlistDrawer />
            <ProductQuickViewModal />
            <HamperQuoteModal />
            <CheckoutPreviewModal />
            <ToastContainer />
            <BackToTopButton />
          </StorefrontProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
