import localFont from "next/font/local";

/**
 * Self-hosted faces (no build-time fetch from a font CDN). Archivo for text and display; IBM Plex
 * Mono for every amount, address and hash so columns of figures line up. Both are SIL OFL fonts,
 * packed from @fontsource; latin subset only.
 */
export const archivo = localFont({
  src: [{ path: "./archivo-variable-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-display",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "sans-serif"],
});

export const plexMono = localFont({
  src: [
    { path: "./ibm-plex-mono-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./ibm-plex-mono-500-latin.woff2", weight: "500", style: "normal" },
    { path: "./ibm-plex-mono-600-latin.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});
