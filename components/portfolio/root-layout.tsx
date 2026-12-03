import type { ReactNode } from "react";
import type { Locale } from "@/lib/portfolio/content";
import "@/app/globals.css";

const initialPreferences = `(function(){var r=document.documentElement;r.dataset.theme='dark';try{r.dataset.motion=localStorage.getItem('portfolio-motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'}catch(e){r.dataset.motion=matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'}})()`;

export function RootDocument({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Locale;
}) {
  return (
    <html
      lang={lang === "pt" ? "pt-BR" : "en"}
      data-theme="dark"
      data-motion="on"
      suppressHydrationWarning
    >
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialPreferences }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
