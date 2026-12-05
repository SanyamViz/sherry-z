import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-provider";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: "Sherry'z",
  description: "Order from your table at Sherry'z",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[var(--bg)] font-sans text-[var(--ink)]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
