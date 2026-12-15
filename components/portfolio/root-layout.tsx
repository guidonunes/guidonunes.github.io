import type { ReactNode } from "react";
import localFont from "next/font/local";
import type { Locale } from "@/lib/portfolio/content";
import { Footer } from "./footer";
import { AnalyticsConsent } from "./analytics-consent";
import "@/app/globals.css";
import "@/app/mobile-navigation.css";

const jakarta = localFont({
  src: "../../app/fonts/plusjakartasans-latin.woff2",
  weight: "600 800",
  display: "swap",
  variable: "--font-jakarta",
});

const inter = localFont({
  src: "../../app/fonts/inter-latin.woff2",
  weight: "400 600",
  display: "swap",
  variable: "--font-inter",
});

const jetBrains = localFont({
  src: "../../app/fonts/jetbrainsmono-latin.woff2",
  weight: "400 600",
  display: "swap",
  variable: "--font-jetbrains",
  preload: false,
  adjustFontFallback: false,
});

export function RootDocument({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Locale;
}) {
  return (
    <html lang={lang === "pt" ? "pt-BR" : "en"} className={`${jakarta.variable} ${inter.variable} ${jetBrains.variable}`}>
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body id="top" tabIndex={-1}>
        {children}
        <Footer lang={lang} privacy={<AnalyticsConsent lang={lang} />} />
      </body>
    </html>
  );
}
