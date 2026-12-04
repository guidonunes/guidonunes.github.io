import { ArrowUp } from "lucide-react";
import { translate, type Locale } from "@/lib/portfolio/content";

export function Footer({ lang }: { lang: Locale }) {
  return (
    <footer className="site-footer">
      <small>© {new Date().getFullYear()} Guilherme Nunes</small>
      <a className="footer-top" href="#top">
        {translate(lang, "Back to top")}
        <ArrowUp size={16} aria-hidden="true" />
      </a>
    </footer>
  );
}
