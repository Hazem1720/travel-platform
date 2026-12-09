import type { Metadata } from "next";
import { Azeret_Mono } from "next/font/google";
import localFont from "next/font/local";

import { Providers } from "@/components/providers/providers";
import { SITE } from "@/lib/site";

import "./globals.css";

// Jet Set type: Panchang (wide, 1970s display) for headlines, Switzer for
// everything read and operated, Azeret Mono for codes, times and labels.
// Panchang and Switzer are self-hosted (src/app/fonts, ITF Free Font License).
const heading = localFont({
  variable: "--font-heading",
  display: "swap",
  src: [
    { path: "./fonts/Panchang-Semibold.woff2", weight: "600" },
    { path: "./fonts/Panchang-Bold.woff2", weight: "700" },
    { path: "./fonts/Panchang-Extrabold.woff2", weight: "800" },
  ],
});
const sans = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [
    { path: "./fonts/Switzer-Regular.woff2", weight: "400" },
    { path: "./fonts/Switzer-Medium.woff2", weight: "500" },
    { path: "./fonts/Switzer-Semibold.woff2", weight: "600" },
    { path: "./fonts/Switzer-Bold.woff2", weight: "700" },
  ],
});
const mono = Azeret_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

// The root layout reads no cookies, so each page picks its own rendering
// strategy (static, ISR or dynamic SSR; see frontend/README.md).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sans.variable} ${heading.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
