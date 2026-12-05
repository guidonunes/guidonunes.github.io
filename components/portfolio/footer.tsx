import { ArrowUp } from "lucide-react";
import { translate, type Locale } from "@/lib/portfolio/content";
import type { ReactNode } from "react";

export function Footer({ lang, privacy }: { lang: Locale; privacy: ReactNode }) {
  return (
    <footer className="site-footer">
      <small>© {new Date().getFullYear()} Guilherme Nunes</small>
      <div className="footer-controls">
        {privacy}
        <a className="footer-top" href="#top">
          {translate(lang, "Back to top")}
          <ArrowUp size={16} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
