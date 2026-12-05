import type { ReactNode } from "react";
import type { Locale } from "@/lib/portfolio/content";
import { Footer } from "./footer";
import { AnalyticsConsent } from "./analytics-consent";
import "@/app/globals.css";

export function RootDocument({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Locale;
}) {
  return (
    <html lang={lang === "pt" ? "pt-BR" : "en"}>
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body id="top" tabIndex={-1}>
        {children}
        <Footer lang={lang} privacy={<AnalyticsConsent lang={lang} />} />
      </body>
    </html>
  );
}
