import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { QuickViewModal } from "@/components/store/QuickViewModal";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "NutriHarvest — Nature preserved. Goodness delivered.",
    template: "%s | NutriHarvest",
  },
  description:
    "Discover solar-dried and dehydrated fruits, vegetables, powders, flakes, oil-free snacks, and dry fruits for everyday cooking, snacking, and bulk supply.",
  openGraph: {
    title: "NutriHarvest — Nature preserved. Goodness delivered.",
    description:
      "Thoughtfully processed dehydrated fruits, vegetables, powders, flakes, snacks, and dry fruits.",
    type: "website",
    siteName: "NutriHarvest",
    images: ["/images/hero-editorial.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="font-sans bg-cream-50 text-charcoal min-h-screen flex flex-col">
        <AppProviders>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <QuickViewModal />
        </AppProviders>
      </body>
    </html>
  );
}
