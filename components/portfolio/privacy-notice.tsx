import type { Metadata } from "next";
import { contactLinks, homePath, privacyPath, siteOrigin, type Locale } from "@/lib/portfolio/content";
import { siteIcons } from "@/lib/portfolio/metadata";

const copy = {
  en: {
    title: "Analytics privacy notice",
    back: "Back to portfolio",
    purpose: "With your consent, this portfolio uses Google Analytics 4 and optional analytics cookies to understand how visitors use its pages, projects, and links.",
    dataTitle: "Data Google processes",
    data: "After you accept, Google receives analytics data including the portfolio page, interactions, cookie identifiers, and browser and device information. Google Analytics may also derive approximate location. The site configures the tag to disable advertising personalization.",
    google: "How Google uses analytics data",
    preferenceTitle: "Your preference and data retention",
    preference: "Your browser stores your choice for future visits in both languages. To withdraw consent, open Analytics preferences in the portfolio footer and select Decline. This stops recording new activity and removes the analytics cookies this site controls.",
    retention: "The site configures analytics cookies to expire after 180 days. User-level and event-level data in Google Analytics are subject to the property's retention settings. You can contact the site owner with questions about this data.",
    contact: "Contact the site owner",
  },
  pt: {
    title: "Aviso de privacidade sobre análise de uso",
    back: "Voltar ao portfólio",
    purpose: "Com seu consentimento, este portfólio usa o Google Analytics 4 e cookies opcionais de análise para entender como os visitantes interagem com suas páginas, projetos e links.",
    dataTitle: "Dados processados pelo Google",
    data: "Após sua aceitação, o Google recebe dados de análise, como a página do portfólio, interações, identificadores de cookies e informações do navegador e do dispositivo. O Google Analytics também pode estimar a localização aproximada. O site configura a tag para desativar a personalização de anúncios.",
    google: "Como o Google utiliza os dados de análise",
    preferenceTitle: "Sua preferência e a retenção de dados",
    preference: "Seu navegador armazena sua escolha para visitas futuras nos dois idiomas. Para retirar o consentimento, abra Preferências de análise no rodapé do portfólio e selecione Recusar. Isso interrompe o registro de novas atividades e remove os cookies de análise sob controle deste site.",
    retention: "O site configura os cookies de análise para expirar após 180 dias. Os dados de usuários e de eventos no Google Analytics estão sujeitos às configurações de retenção da propriedade. Você pode entrar em contato com o responsável pelo site se tiver dúvidas sobre esses dados.",
    contact: "Entre em contato com o responsável pelo site",
  },
} satisfies Record<Locale, Record<string, string>>;

export function privacyMetadata(lang: Locale): Metadata {
  return {
    metadataBase: new URL(siteOrigin),
    title: `${copy[lang].title} — Guilherme Nunes`,
    description: copy[lang].purpose,
    alternates: {
      canonical: privacyPath(lang),
      languages: { en: privacyPath("en"), "pt-BR": privacyPath("pt") },
    },
    icons: siteIcons,
  };
}

export function PrivacyNotice({ lang }: { lang: Locale }) {
  const text = copy[lang];
  const googleLocale = lang === "pt" ? "pt-BR" : "en";

  return (
    <main className="case-main privacy-notice" id="main">
      <header className="case-heading">
        <a className="case-back" href={`${homePath(lang)}#contact`}>{text.back}</a>
        <h1>{text.title}</h1>
        <p className="case-lead">{text.purpose}</p>
      </header>
      <section className="case-section">
        <header className="case-section-heading"><h2>{text.dataTitle}</h2></header>
        <p>{text.data}</p>
        <a href={`https://policies.google.com/technologies/partner-sites?hl=${googleLocale}`}>{text.google}</a>
      </section>
      <section className="case-section">
        <header className="case-section-heading"><h2>{text.preferenceTitle}</h2></header>
        <p>{text.preference}</p>
        <p>{text.retention}</p>
        <a href={contactLinks.email}>{text.contact}</a>
      </section>
    </main>
  );
}
