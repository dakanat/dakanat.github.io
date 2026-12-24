import { IBM_Plex_Mono, IBM_Plex_Sans_JP } from "next/font/google";
import type { Locale } from "@/i18n/locales";
import "@/app/globals.css";

const plexSans = IBM_Plex_Sans_JP({
  weight: ["400", "600"],
  subsets: ["latin"],
  variable: "--font-plex-sans",
  preload: false,
});

const plexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-plex-mono",
});

/**
 * The document around every page. There is no app/layout.tsx: each root layout renders this
 * with its own language, so <html lang> is already right in the static HTML.
 */
export default function RootDocument({
  lang,
  colors = "bg-ink text-fg",
  children,
}: {
  lang: Locale;
  /** classes for the page background and text */
  colors?: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className={`${colors} font-sans min-h-screen overflow-x-hidden leading-[1.9] text-[16px] selection:bg-accent selection:text-ink`}>
        {children}
      </body>
    </html>
  );
}
