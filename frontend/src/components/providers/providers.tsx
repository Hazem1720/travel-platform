"use client";

import { ThemeProvider } from "next-themes";

import { MotionProvider } from "@/components/motion";
import { Toaster } from "@/components/ui/sonner";

import { SessionProvider } from "./session-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <MotionProvider>
        <SessionProvider>
          {children}
          <Toaster position="top-center" />
        </SessionProvider>
      </MotionProvider>
    </ThemeProvider>
  );
}
