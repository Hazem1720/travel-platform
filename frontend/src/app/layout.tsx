import type { Metadata } from "next";
import { Azeret_Mono, Fraunces } from "next/font/google";
import localFont from "next/font/local";

import { Providers } from "@/components/providers/providers";
import { SITE } from "@/lib/site";

import "./globals.css";

// Type: Fraunces (a soft 1970s serif, set with its SOFT axis at full) for
// headlines and codes, Switzer for everything read and operated, Azeret
// Mono for times, money and labels. Switzer is self-hosted (src/app/fonts,
// ITF Free Font License); Fraunces and Azeret Mono come from Google Fonts
// through next/font, which self-hosts them at build time (OFL).
const heading = Fraunces({
  variable: "--font-heading",
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  display: "swap",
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
