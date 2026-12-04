import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { Providers } from "@/components/providers/providers";
import { SITE } from "@/lib/site";

import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const heading = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
});
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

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
