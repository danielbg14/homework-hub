import type { Metadata } from "next";
import { headers } from "next/headers";
import { Caveat, DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-hand",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Тетрадка — домашни работи",
  description: "Училищен портал за домашни работи и срокове.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Ensures middleware nonce is available to Next.js script bootstrapping.
  await headers();

  return (
    <html
      lang="bg"
      className={`${dmSans.variable} ${playfair.variable} ${caveat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
