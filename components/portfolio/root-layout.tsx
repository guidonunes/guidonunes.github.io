import type { ReactNode } from "react";
import type { Locale } from "@/lib/portfolio/content";
import "@/app/globals.css";

const initialTheme = `(function(){var r=document.documentElement;try{var t=localStorage.getItem('portfolio-theme');r.dataset.theme=t==='light'?'light':'dark'}catch(e){r.dataset.theme='dark'}})()`;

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
      suppressHydrationWarning
    >
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialTheme }} />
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
      <body>{children}</body>
    </html>
  );
}
