"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// Toasts for success and error feedback (GEN-16):
//   import { toast } from "sonner";
//   toast.success("Booking cancelled");
//
// Sonner ships its own system font, greys, black shadow and green/red. Every
// one of them is remapped to Wayfare tokens here, so toasts follow the theme
// in light and dark. A type is a tint of its colour on paper, and its text is
// that colour pulled toward the ink so it reads (4.5:1 or more) on the tint.
// Mixing is in oklab: oklch would swing the hue on the way to the teal ink
// (red turns purple, amber turns green). Sonner's own motion (400ms ease,
// reduced-motion aware) stays as it is.
const tint = (token: string) => ({
  bg: `color-mix(in oklab, var(${token}) 14%, var(--popover))`,
  border: `color-mix(in oklab, var(${token}) 38%, var(--popover))`,
  text: `color-mix(in oklab, var(${token}) 62%, var(--foreground))`,
});

const success = tint("--success");
const info = tint("--primary");
const error = tint("--destructive");
const warning = tint("--warning");
// Light amber is too pale to darken into text without going olive, so in
// light mode a warning is written in the brown warning ink the amber badges use.
const lightWarningText =
  "color-mix(in oklab, var(--warning) 25%, var(--warning-foreground))";

function Toaster(props: ToasterProps) {
  const { theme = "system", resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      richColors
      closeButton
      toastOptions={{
        classNames: { toast: "text-sm! overlay-shadow!" },
      }}
      style={
        {
          fontFamily: "var(--font-sans)",
          "--border-radius": "calc(var(--radius) + 4px)",
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--normal-bg-hover": "var(--muted)",
          "--normal-border-hover": "var(--border)",
          "--gray2": "var(--muted)",
          "--gray5": "var(--border)",
          "--success-bg": success.bg,
          "--success-border": success.border,
          "--success-text": success.text,
          "--info-bg": info.bg,
          "--info-border": info.border,
          "--info-text": info.text,
          "--warning-bg": warning.bg,
          "--warning-border": warning.border,
          "--warning-text":
            resolvedTheme === "dark" ? warning.text : lightWarningText,
          "--error-bg": error.bg,
          "--error-border": error.border,
          "--error-text": error.text,
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
