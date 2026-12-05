import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-provider";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: "Sherry'z",
  description: "Order from your table at Sherry'z",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#EDF1F5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-[var(--ink)]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
