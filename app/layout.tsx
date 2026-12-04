import type { Metadata } from "next";
import { headers } from "next/headers";

import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/500-italic.css";
import "@fontsource/playfair-display/600-italic.css";
import "@fontsource/playfair-display/700-italic.css";
import "@fontsource/caveat/500.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";

import "./globals.css";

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
    <html lang="bg">
      <body>{children}</body>
    </html>
  );
}
